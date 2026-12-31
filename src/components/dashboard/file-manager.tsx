"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DownloadIcon, LoaderCircleIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { files as limits } from "@/config/site";
import { cleanFileName, formatSize } from "@/lib/file-names";
import { createClient } from "@/lib/supabase/client";
import { LocalDate } from "./local-date";

const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,video/*,audio/*,application/pdf";

type StoredFile = { name: string; size: number; addedAt: string };

/**
 * Uploads go straight from the browser to Supabase, into a folder named after
 * the person's id. The database rules keep everyone in their own folder.
 */
export function FileManager({ userId, stored }: { userId: string; stored: StoredFile[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState<string>();
  const isFull = stored.length >= limits.maxCount;

  async function upload(chosen: File[]) {
    if (chosen.length === 0) return;
    setUploading(true);
    let added = 0;
    for (const file of chosen) {
      const problem = await uploadOne(userId, file);
      if (problem) toast.error(problem);
      else added += 1;
    }
    if (added > 0) toast.success(added === 1 ? "File added." : `${added} files added.`);
    setUploading(false);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  async function download(name: string) {
    setBusy(name);
    const { data, error } = await createClient()
      .storage.from("files")
      .createSignedUrl(`${userId}/${name}`, 60, { download: true });
    setBusy(undefined);
    if (error) toast.error("We couldn't open that file. Please try again.");
    else location.assign(data.signedUrl);
  }

  async function remove(name: string) {
    if (!confirm(`Delete ${name}? You can't undo this.`)) return;
    setBusy(name);
    const { error } = await createClient()
      .storage.from("files")
      .remove([`${userId}/${name}`]);
    setBusy(undefined);
    if (error) toast.error("We couldn't delete that file. Please try again.");
    else router.refresh();
  }

  return (
    <div className="space-y-6">
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (!isFull && !uploading) void upload([...event.dataTransfer.files]);
        }}
        className="flex flex-col items-start gap-4 rounded-2xl bg-muted p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
      >
        <p className="leading-relaxed">
          {isFull
            ? `You've used all ${limits.maxCount} spots. Delete a file to add another.`
            : "Drop files here, or pick them from your device."}
        </p>
        <input
          ref={input}
          id="file-input"
          type="file"
          multiple
          accept={ACCEPT}
          aria-label="Choose files"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void upload([...(event.target.files ?? [])])}
        />
        <Button size="lg" onClick={() => input.current?.click()} disabled={uploading || isFull}>
          {uploading ? <LoaderCircleIcon className="animate-spin" /> : <UploadIcon />}
          {uploading ? "Uploading" : "Add files"}
        </Button>
      </div>

      {stored.length === 0 ? (
        <p className="text-muted-foreground">No files yet.</p>
      ) : (
        <ul className="divide-y border-y">
          {stored.map((file) => (
            <li key={file.name} className="flex items-center gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatSize(file.size)}, added <LocalDate value={file.addedAt} />
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Download ${file.name}`}
                disabled={busy === file.name}
                onClick={() => download(file.name)}
              >
                <DownloadIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${file.name}`}
                disabled={busy === file.name}
                onClick={() => remove(file.name)}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Uploads one file. Returns what went wrong, or null if it worked. */
async function uploadOne(userId: string, file: File): Promise<string | null> {
  if (file.size > limits.maxSizeMb * 1024 * 1024) {
    return `${file.name} is too big. The limit is ${limits.maxSizeMb} MB.`;
  }
  const { error } = await createClient()
    .storage.from("files")
    .upload(`${userId}/${cleanFileName(file.name)}`, file, { contentType: file.type });
  if (!error) return null;

  const reason = error.message.toLowerCase();
  if (reason.includes("already exists")) {
    return `You already have a file called ${cleanFileName(file.name)}. Rename this one and try again.`;
  }
  if (reason.includes("mime type")) {
    return `${file.name} isn't a file type we accept. Use an image, video, audio file or PDF.`;
  }
  if (reason.includes("row-level security")) {
    return `You've used all ${limits.maxCount} spots. Delete a file to add another.`;
  }
  console.error("[files]", error.message);
  return `We couldn't upload ${file.name}. Please try again.`;
}
