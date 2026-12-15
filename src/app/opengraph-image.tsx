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
          backgroundColor: "#FAF7EF",
          color: "#261B13",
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
            alignItems: "center",
            gap: 20,
          }}
        >
          <svg viewBox="0 0 270 105" width="142" height="55">
            <path d="M0 0 H123 L89 105 L61.5 61.5 L34 105 Z" fill="#261B13" />
            <path d="M135 0 H170 V101 H135 Z" fill="#261B13" />
            <path
              d="M190 0 H232 C256 0 269 14 269 36 C269 56 254 70 224 71 V101 H190 Z"
              fill="#261B13"
            />
          </svg>
          <span
            style={{
              fontSize: 22,
              fontFamily: "system-ui, sans-serif",
              color: "#75685C",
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
              color: "#75685C",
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
            borderTop: "1px solid #E9E2D3",
            paddingTop: 26,
            fontFamily: "system-ui, sans-serif",
            fontSize: 20,
            color: "#75685C",
          }}
        >
          <span>WIP Profile · WIP Projects · WIP Credits · WIP Network · WIP Opportunities</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
