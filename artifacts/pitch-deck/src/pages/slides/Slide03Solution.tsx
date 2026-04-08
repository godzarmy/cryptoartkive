export default function Slide03Solution() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ background: "#0E0C08" }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 60% 50% at 75% 50%, rgba(212,175,55,0.07) 0%, transparent 70%)",
        }}
      />

      <div
        className="absolute"
        style={{ top: "7vh", left: "7vw" }}
      >
        <div
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "1.4vw",
            fontWeight: 500,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: "#D4AF37",
            marginBottom: "1.5vh",
          }}
        >
          Our Answer
        </div>
        <h2
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "4.2vw",
            fontWeight: 700,
            lineHeight: 1.1,
            color: "#F0EAE0",
          }}
        >
          One platform. Every artifact.
          <span style={{ color: "#D4AF37" }}> On-chain.</span>
        </h2>
      </div>

      <div
        className="absolute"
        style={{ top: "34vh", left: "7vw", right: "7vw", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4vw" }}
      >
        <div
          style={{
            background: "#1C1812",
            border: "1px solid #2E2818",
            borderRadius: "1vw",
            padding: "3vh 2.5vw",
          }}
        >
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.3vw",
              fontWeight: 600,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "#5C5040",
              marginBottom: "2vh",
            }}
          >
            Before
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.6vw",
              color: "#7A6E60",
              lineHeight: 2.0,
            }}
          >
            <div style={{ display: "flex", gap: "1vw", alignItems: "baseline" }}>
              <span style={{ color: "#4A3A28", fontSize: "1.8vw" }}>&#215;</span>
              <span>Paper provenance binders</span>
            </div>
            <div style={{ display: "flex", gap: "1vw", alignItems: "baseline" }}>
              <span style={{ color: "#4A3A28", fontSize: "1.8vw" }}>&#215;</span>
              <span>Manual loan coordination</span>
            </div>
            <div style={{ display: "flex", gap: "1vw", alignItems: "baseline" }}>
              <span style={{ color: "#4A3A28", fontSize: "1.8vw" }}>&#215;</span>
              <span>Unverifiable ownership claims</span>
            </div>
            <div style={{ display: "flex", gap: "1vw", alignItems: "baseline" }}>
              <span style={{ color: "#4A3A28", fontSize: "1.8vw" }}>&#215;</span>
              <span>No public transparency</span>
            </div>
          </div>
        </div>

        <div
          style={{
            background: "#1A1810",
            border: "1px solid #D4AF37",
            borderRadius: "1vw",
            padding: "3vh 2.5vw",
            boxShadow: "0 0 4vw rgba(212,175,55,0.08)",
          }}
        >
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.3vw",
              fontWeight: 600,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "#D4AF37",
              marginBottom: "2vh",
            }}
          >
            CryptoArtkive
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.6vw",
              color: "#C8BEA8",
              lineHeight: 2.0,
            }}
          >
            <div style={{ display: "flex", gap: "1vw", alignItems: "baseline" }}>
              <span style={{ color: "#D4AF37", fontSize: "1.6vw" }}>&#10003;</span>
              <span>Immutable on-chain provenance</span>
            </div>
            <div style={{ display: "flex", gap: "1vw", alignItems: "baseline" }}>
              <span style={{ color: "#D4AF37", fontSize: "1.6vw" }}>&#10003;</span>
              <span>Blockchain loan management</span>
            </div>
            <div style={{ display: "flex", gap: "1vw", alignItems: "baseline" }}>
              <span style={{ color: "#D4AF37", fontSize: "1.6vw" }}>&#10003;</span>
              <span>ERC-721 artifact tokenization</span>
            </div>
            <div style={{ display: "flex", gap: "1vw", alignItems: "baseline" }}>
              <span style={{ color: "#D4AF37", fontSize: "1.6vw" }}>&#10003;</span>
              <span>Public provenance certificates</span>
            </div>
          </div>
        </div>
      </div>

      <div
        className="absolute"
        style={{
          bottom: "5vh",
          left: "7vw",
          fontFamily: "Inter, sans-serif",
          fontSize: "1.4vw",
          color: "#5C5040",
          letterSpacing: "0.08em",
        }}
      >
        03 / 08
      </div>
    </div>
  );
}
