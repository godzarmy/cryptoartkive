export default function Slide08SalesSheet() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative flex"
      style={{ background: "#07060A", fontFamily: "Inter, sans-serif" }}
    >
      {/* Left accent column */}
      <div
        style={{
          width: "0.55vw",
          background: "linear-gradient(180deg, #D4AF37 0%, #8B6914 60%, transparent 100%)",
          flexShrink: 0,
        }}
      />

      {/* Main content */}
      <div className="flex flex-col h-full" style={{ flex: 1, padding: "4vh 5vw 3vh 4vw" }}>

        {/* Header row */}
        <div className="flex items-start justify-between" style={{ marginBottom: "2.8vh" }}>
          <div>
            <div
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: "2.6vw",
                fontWeight: 900,
                color: "#F0EAE0",
                letterSpacing: "-0.02em",
                lineHeight: 1.1,
              }}
            >
              CryptoArtkive
            </div>
            <div
              style={{
                fontSize: "1vw",
                color: "#D4AF37",
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                marginTop: "0.4vh",
                fontWeight: 600,
              }}
            >
              Investor Briefing · Confidential
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div
              style={{
                fontSize: "0.9vw",
                color: "#5A4E3A",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              Erie Art Company · 2026
            </div>
            <div
              style={{
                fontSize: "0.85vw",
                color: "#3A3020",
                marginTop: "0.3vh",
              }}
            >
              Polygon Amoy · IPFS · ERC-721
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: "0.15vh", background: "linear-gradient(90deg, #D4AF37 0%, #3A3020 100%)", marginBottom: "2.8vh" }} />

        {/* Core pitch — full-width headline */}
        <div
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "1.85vw",
            fontWeight: 700,
            color: "#F0EAE0",
            lineHeight: 1.45,
            marginBottom: "2.8vh",
            maxWidth: "72vw",
          }}
        >
          The global museum sector holds{" "}
          <span style={{ color: "#D4AF37" }}>$4.6 trillion</span> in cultural assets
          with <span style={{ color: "#D4AF37" }}>no verifiable provenance infrastructure.</span>
          <br />
          CryptoArtkive is the operating system that fixes this — permanently.
        </div>

        {/* Three-column body */}
        <div className="flex gap-0" style={{ flex: 1, marginBottom: "2.5vh" }}>

          {/* Col 1: The Problem */}
          <div style={{ flex: 1, paddingRight: "3vw", borderRight: "0.08vw solid #1E1A14" }}>
            <div
              style={{
                fontSize: "0.72vw",
                color: "#D4AF37",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                fontWeight: 700,
                marginBottom: "1.2vh",
              }}
            >
              The Problem
            </div>
            {[
              ["$6B+", "lost annually to art fraud and misattribution"],
              ["72%", "of GLAM institutions still use paper-based loan records"],
              ["0%", "blockchain provenance adoption across 95K+ museums worldwide"],
            ].map(([stat, desc]) => (
              <div key={stat} style={{ marginBottom: "1.4vh" }}>
                <div
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: "1.9vw",
                    fontWeight: 900,
                    color: "#D4AF37",
                    lineHeight: 1,
                  }}
                >
                  {stat}
                </div>
                <div
                  style={{
                    fontSize: "0.78vw",
                    color: "#8A7E6A",
                    lineHeight: 1.4,
                    marginTop: "0.3vh",
                  }}
                >
                  {desc}
                </div>
              </div>
            ))}
          </div>

          {/* Col 2: The Opportunity */}
          <div style={{ flex: 1, padding: "0 3vw", borderRight: "0.08vw solid #1E1A14" }}>
            <div
              style={{
                fontSize: "0.72vw",
                color: "#D4AF37",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                fontWeight: 700,
                marginBottom: "1.2vh",
              }}
            >
              Why Now
            </div>
            {[
              ["$65B", "Global art market, growing 8% YoY post-pandemic"],
              ["2028", "EU Cultural Heritage Digital Act mandates provenance trails"],
              ["95K+", "Museums, galleries, archives — all underserved, all paying"],
            ].map(([stat, desc]) => (
              <div key={stat} style={{ marginBottom: "1.4vh" }}>
                <div
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: "1.9vw",
                    fontWeight: 900,
                    color: "#F0EAE0",
                    lineHeight: 1,
                  }}
                >
                  {stat}
                </div>
                <div
                  style={{
                    fontSize: "0.78vw",
                    color: "#8A7E6A",
                    lineHeight: 1.4,
                    marginTop: "0.3vh",
                  }}
                >
                  {desc}
                </div>
              </div>
            ))}
          </div>

          {/* Col 3: The Return */}
          <div style={{ flex: 1, paddingLeft: "3vw" }}>
            <div
              style={{
                fontSize: "0.72vw",
                color: "#D4AF37",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                fontWeight: 700,
                marginBottom: "1.2vh",
              }}
            >
              The Return Model
            </div>
            <div
              style={{
                background: "linear-gradient(135deg, #1A1508 0%, #0F0E0A 100%)",
                border: "0.08vw solid #2E2410",
                borderRadius: "0.8vw",
                padding: "1.4vh 1.2vw",
                marginBottom: "1.2vh",
              }}
            >
              {[
                ["$500K", "Seed round", "#D4AF37"],
                ["1,000", "Institutions × $299/mo", "#F0EAE0"],
                ["$3.6M", "ARR at 1% market capture", "#D4AF37"],
                ["7–10×", "Conservative 5-year multiple", "#FFFFFF"],
              ].map(([val, label, color]) => (
                <div key={val} className="flex items-center justify-between" style={{ marginBottom: "0.8vh" }}>
                  <span style={{ fontSize: "0.78vw", color: "#6A5E4A" }}>{label}</span>
                  <span style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "1.15vw", fontWeight: 700, color }}>{val}</span>
                </div>
              ))}
            </div>
            <div
              style={{
                fontSize: "0.73vw",
                color: "#5A4E3A",
                lineHeight: 1.5,
                fontStyle: "italic",
              }}
            >
              At full 10% market capture, ARR reaches{" "}
              <span style={{ color: "#D4AF37" }}>$360M</span> — with a SaaS
              multiple of 8–12×, that is a{" "}
              <span style={{ color: "#D4AF37" }}>$2.9B–$4.3B</span> exit.
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: "0.15vh", background: "#1E1A14", marginBottom: "2vh" }} />

        {/* Bottom row: what we've built + CTA */}
        <div className="flex items-end justify-between">
          <div>
            <div
              style={{
                fontSize: "0.7vw",
                color: "#D4AF37",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                fontWeight: 700,
                marginBottom: "0.8vh",
              }}
            >
              Already Built & Deployed
            </div>
            <div className="flex gap-0" style={{ gap: "1.6vw" }}>
              {[
                "Multi-tenant SaaS platform",
                "ERC-721/1155 on Polygon Amoy",
                "IPFS document registry",
                "Loan management workflow",
                "NFT storefront & MUSE token",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-0"
                  style={{ gap: "0.4vw" }}
                >
                  <div
                    style={{
                      width: "0.4vw",
                      height: "0.4vw",
                      borderRadius: "50%",
                      background: "#D4AF37",
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: "0.72vw", color: "#8A7E6A" }}>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CTA box */}
          <div
            style={{
              background: "linear-gradient(135deg, #D4AF37 0%, #8B6914 100%)",
              borderRadius: "0.6vw",
              padding: "1.2vh 2vw",
              textAlign: "center",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontSize: "0.65vw",
                color: "#0A0806",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                fontWeight: 700,
                marginBottom: "0.3vh",
              }}
            >
              Seed Round Open
            </div>
            <div
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: "1.6vw",
                fontWeight: 900,
                color: "#0A0806",
                lineHeight: 1,
              }}
            >
              $500K
            </div>
            <div
              style={{
                fontSize: "0.65vw",
                color: "#3A2E0A",
                marginTop: "0.3vh",
              }}
            >
              brad@erieartcompany.com
            </div>
          </div>
        </div>
      </div>

      {/* Slide counter */}
      <div
        className="absolute"
        style={{
          bottom: "3vh",
          left: "2.5vw",
          fontFamily: "Inter, sans-serif",
          fontSize: "1.1vw",
          color: "#2E2410",
          letterSpacing: "0.08em",
        }}
      >
        08 / 08
      </div>
    </div>
  );
}
