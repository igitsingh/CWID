import { ImageResponse } from "next/og";

export const alt = "WIP — Work In Progress. Your work. Your people. Your story.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#F7F6F2",
          color: "#171717",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          borderTop: "10px solid #B64A35",
          fontFamily: "Georgia, Times New Roman, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 18,
          }}
        >
          <span
            style={{
              fontSize: 64,
              fontWeight: 600,
              letterSpacing: "-0.045em",
            }}
          >
            wip<span style={{ color: "#B64A35" }}>.</span>
          </span>
          <span
            style={{
              fontSize: 22,
              fontFamily: "system-ui, sans-serif",
              color: "#6B6B67",
            }}
          >
            Work In Progress.
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 960 }}>
          <div
            style={{
              fontSize: 68,
              lineHeight: 1.08,
              letterSpacing: "-0.025em",
              fontWeight: 500,
            }}
          >
            Your work. Your people. Your story.
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.45,
              fontFamily: "system-ui, sans-serif",
              color: "#6B6B67",
            }}
          >
            A professional network built around work, not popularity.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #E5E3DD",
            paddingTop: 26,
            fontFamily: "system-ui, sans-serif",
            fontSize: 20,
            color: "#6B6B67",
          }}
        >
          <span>WIP Profile · WIP Projects · WIP Credits · WIP Network · WIP Opportunities</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
