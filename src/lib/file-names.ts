/**
 * Makes a file name safe to store: "Été clip (1).MP4" becomes "Ete-clip-1.mp4".
 * Storage only accepts plain letters, numbers and a few symbols.
 */
export function cleanFileName(name: string): string {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot + 1) : "";
  const tidy = (text: string) =>
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const cleanBase = tidy(base).slice(0, 100) || "file";
  const cleanExtension = tidy(extension).toLowerCase().slice(0, 10);
  return cleanExtension ? `${cleanBase}.${cleanExtension}` : cleanBase;
}

/** 1536000 becomes "1.5 MB". */
export function formatSize(bytes: number): string {
  if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1000))} KB`;
  return `${(bytes / 1_000_000).toFixed(1).replace(/\.0$/, "")} MB`;
}
