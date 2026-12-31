"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { cancelSubscriptions } from "@/lib/billing/customer";
import { sendEmail } from "@/lib/email/send";
import { welcomeEmail } from "@/lib/email/templates";
import { serverServices } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Runs on someone's first visit to the dashboard, however they signed up.
 * Returns true exactly once per person, so the welcome email and the "sign_up"
 * event can't happen twice.
 */
export async function welcome(): Promise<boolean> {
  const user = await requireUser();
  if (!serverServices.database) return false;

  const { data } = await createAdminClient()
    .from("profiles")
    .update({ welcomed_at: new Date().toISOString() })
    .eq("id", user.id)
    .is("welcomed_at", null)
    .select("id")
    .maybeSingle();
  if (!data) return false;

  after(() => sendEmail({ to: user.email, email: welcomeEmail(), key: `welcome_${user.id}` }));
  return true;
}

export type FormResult = { ok: true } | { ok: false; message: string } | null;

const Name = z.string().trim().min(1, "Enter your name.").max(120, "That name is too long.");

export async function updateName(_: FormResult, form: FormData): Promise<FormResult> {
  const user = await requireUser();
  const name = Name.safeParse(form.get("name"));
  if (!name.success) return { ok: false, message: name.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: name.data })
    .eq("id", user.id);
  if (error) {
    console.error("[account] Could not save the name:", error.message);
    return { ok: false, message: "We couldn't save that. Please try again." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/**
 * Deletes someone's account: cancels their subscription, then removes their
 * files, then removes them. Billing goes first. If that fails we stop, so nobody
 * loses their account while still being charged.
 */
export async function deleteAccount(_: FormResult, form: FormData): Promise<FormResult> {
  const user = await requireUser();
  if (String(form.get("confirm")).trim().toLowerCase() !== "delete") {
    return { ok: false, message: 'Type "delete" to confirm.' };
  }
  if (!serverServices.database) {
    return { ok: false, message: "Accounts can't be deleted yet. Please contact support." };
  }

  const db = createAdminClient();
  try {
    if (serverServices.stripe) await cancelSubscriptions(user.id);

    const bucket = db.storage.from("files");
    const stored = await bucket.list(user.id, { limit: 1000 });
    if (stored.error) throw stored.error;
    if (stored.data.length > 0) {
      const removed = await bucket.remove(stored.data.map((file) => `${user.id}/${file.name}`));
      if (removed.error) throw removed.error;
    }

    // Everything else they own goes with them ("on delete cascade" in the database).
    const deleted = await db.auth.admin.deleteUser(user.id);
    if (deleted.error) throw deleted.error;
  } catch (error) {
    console.error("[account] Could not delete an account:", error);
    return {
      ok: false,
      message: "We couldn't delete your account. Please try again, or contact support.",
    };
  }
  return { ok: true };
}
