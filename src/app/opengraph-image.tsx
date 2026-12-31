import { ImageResponse } from "next/og";
import { site, siteName } from "@/config/site";
import { plain } from "@/lib/placeholders";

export const alt = siteName;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The picture people see when your link is shared. It uses your app's name and
 * description. To use your own, delete this file and save a 1200 by 630 picture
 * as src/app/opengraph-image.png.
 */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#16181d",
        color: "#ffffff",
      }}
    >
      <div style={{ display: "flex", fontSize: 40 }}>{siteName}</div>
      <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1, letterSpacing: -2 }}>
        {plain(site.description)}
      </div>
    </div>,
    size,
  );
}
