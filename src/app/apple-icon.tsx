import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#171717",
          color: "#F7F6F2",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 34,
          fontFamily: "Georgia, Times New Roman, serif",
          fontSize: 78,
          fontWeight: 600,
          letterSpacing: "-0.045em",
        }}
      >
        <span>wip</span>
        <span style={{ color: "#B64A35" }}>.</span>
      </div>
    ),
    { ...size },
  );
}
