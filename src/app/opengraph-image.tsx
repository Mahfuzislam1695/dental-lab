import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name}: ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Link preview card in the brand colours. */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0b3b3c 0%, #0e6b68 100%)",
        color: "#ffffff",
      }}
    >
      <div style={{ fontSize: 120, fontWeight: 700 }}>{siteConfig.name}</div>
      <div style={{ marginTop: 24, fontSize: 44 }}>{siteConfig.tagline}</div>
    </div>,
    size
  );
}
