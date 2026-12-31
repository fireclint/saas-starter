import { ImageResponse } from "next/og";
import { siteName } from "@/config/site";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/**
 * The little picture in the browser tab: the first letter of your app's name.
 * To use your own logo, delete this file and save it as src/app/icon.png.
 */
export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#16181d",
        color: "#ffffff",
        borderRadius: 14,
        fontSize: 42,
      }}
    >
      {siteName.charAt(0).toUpperCase()}
    </div>,
    size,
  );
}
