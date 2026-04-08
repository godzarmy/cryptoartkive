export default function Slide02Problem() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ background: "linear-gradient(160deg, #0E0C08 60%, #1A1510 100%)" }}
    >
      <div
        className="absolute"
        style={{
          top: 0,
          right: 0,
          width: "35vw",
          height: "100vh",
          background: "linear-gradient(180deg, #1C1812 0%, #16130E 100%)",
          borderLeft: "1px solid #2E2818",
        }}
      />

      <div
        className="absolute"
        style={{ top: "7vh", left: "7vw", right: "7vw" }}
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
          The Challenge
        </div>
        <h2
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "4.5vw",
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacing: "-0.01em",
            color: "#F0EAE0",
            marginBottom: "6vh",
          }}
        >
          Cultural heritage is priceless.
          <br />
          <span style={{ color: "#9A8E7A", fontStyle: "italic" }}>Its records are not.</span>
        </h2>
      </div>

      <div
        className="absolute"
        style={{ top: "36vh", left: "7vw", width: "55vw" }}
      >
        <div style={{ marginBottom: "4vh" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "2vw" }}>
            <div
              style={{
                width: "0.35vw",
                minHeight: "7vh",
                background: "#D4AF37",
                flexShrink: 0,
                marginTop: "0.4vh",
              }}
            />
            <div>
              <div
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: "2vw",
                  fontWeight: 700,
                  color: "#F0EAE0",
                  marginBottom: "0.8vh",
                }}
              >
                Provenance lost in paper trails
              </div>
              <div
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "1.6vw",
                  fontWeight: 400,
                  color: "#9A8E7A",
                  lineHeight: 1.5,
                }}
              >
                Ownership history is fragmented across binders, PDFs, and institutional siloes with no single source of truth.
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginBottom: "4vh" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "2vw" }}>
            <div
              style={{
                width: "0.35vw",
                minHeight: "7vh",
                background: "#8B6B3D",
                flexShrink: 0,
                marginTop: "0.4vh",
              }}
            />
            <div>
              <div
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: "2vw",
                  fontWeight: 700,
                  color: "#F0EAE0",
                  marginBottom: "0.8vh",
                }}
              >
                Loan agreements are high-friction
              </div>
              <div
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "1.6vw",
                  fontWeight: 400,
                  color: "#9A8E7A",
                  lineHeight: 1.5,
                }}
              >
                Inter-institutional loans require months of manual coordination, courier contracts, and unverifiable condition reports.
              </div>
            </div>
          </div>
        </div>

        <div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "2vw" }}>
            <div
              style={{
                width: "0.35vw",
                minHeight: "7vh",
                background: "#5C4A2A",
                flexShrink: 0,
                marginTop: "0.4vh",
              }}
            />
            <div>
              <div
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: "2vw",
                  fontWeight: 700,
                  color: "#F0EAE0",
                  marginBottom: "0.8vh",
                }}
              >
                Forgery and fraud persist
              </div>
              <div
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "1.6vw",
                  fontWeight: 400,
                  color: "#9A8E7A",
                  lineHeight: 1.5,
                }}
              >
                Without cryptographic verification, provenance claims are only as trustworthy as the institution asserting them.
              </div>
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
        02 / 08
      </div>
    </div>
  );
}
