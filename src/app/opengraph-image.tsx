import { ImageResponse } from "next/og";

export const alt = "Lintas Dingin: Platform Logistik Rantai Dingin B2B";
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
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0a2239",
          color: "#ffffff",
          padding: "72px 80px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          backgroundImage:
            "radial-gradient(circle at 92% 14%, rgba(56, 189, 248, 0.22) 0%, transparent 45%)",
        }}
      >
        {/* Top Brand Mark */}
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "12px",
              backgroundColor: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M7.5 15.5L12 7.5L16.5 15.5"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="15.5" r="1.8" fill="#38bdf8" />
            </svg>
          </div>
          <span
            style={{
              fontSize: "30px",
              fontWeight: 600,
              letterSpacing: "-0.02em",
            }}
          >
            Lintas Dingin
          </span>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: "940px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 600,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            Platform distribusi dan armada berpendingin B2B
          </div>
          <div
            style={{
              marginTop: "24px",
              fontSize: "24px",
              lineHeight: 1.45,
              color: "#bae6fd",
            }}
          >
            Company profile, portal pantau privat, dashboard admin multi-armada,
            aplikasi supir 2 kru, chat koordinasi, dan laporan audit PDF.
          </div>
        </div>

        {/* Bottom Module Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: "26px",
            fontSize: "20px",
            color: "#cbd5e1",
          }}
        >
          <div style={{ display: "flex", gap: "28px" }}>
            <span>/beranda</span>
            <span>/pantau</span>
            <span>/admin</span>
            <span>/supir</span>
          </div>
          <span style={{ color: "#38bdf8", fontWeight: 500 }}>
            lintas-dingin.vercel.app
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
