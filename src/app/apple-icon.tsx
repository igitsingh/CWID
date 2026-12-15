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
          backgroundColor: "#261912",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 36,
        }}
      >
        <svg viewBox="0 0 270 105" width="132" height="52">
          <path d="M0 0 H123 L89 105 L61.5 61.5 L34 105 Z" fill="#FAF7EF" />
          <path d="M135 0 H170 V101 H135 Z" fill="#FAF7EF" />
          <path
            d="M190 0 H232 C256 0 269 14 269 36 C269 56 254 70 224 71 V101 H190 Z"
            fill="#FAF7EF"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
