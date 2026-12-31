import type { Metadata } from "next";
import { FileManager } from "@/components/dashboard/file-manager";
import { files } from "@/config/site";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Files" };

export default async function FilesPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("files")
    .list(user.id, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  if (error) throw new Error(`Could not load files: ${error.message}`);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">Files</h1>
        <p className="mt-2 text-muted-foreground">
          Images, video, audio and PDFs, up to {files.maxSizeMb} MB each. Only you can see them.
        </p>
      </div>
      <FileManager
        userId={user.id}
        stored={data.map((file) => ({
          name: file.name,
          size: Number(file.metadata?.size ?? 0),
          addedAt: file.created_at ?? new Date(0).toISOString(),
        }))}
      />
    </div>
  );
}
