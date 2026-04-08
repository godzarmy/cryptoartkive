export default function Slide04HowItWorks() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ background: "linear-gradient(170deg, #111008 0%, #0E0C08 100%)" }}
    >
      <div
        className="absolute"
        style={{
          top: "7vh",
          left: "50%",
          transform: "translateX(-50%)",
          textAlign: "center",
        }}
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
          Platform Workflow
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
          From acquisition to
          <span style={{ color: "#D4AF37" }}> exhibition.</span>
        </h2>
      </div>

      <div
        className="absolute"
        style={{
          top: "37vh",
          left: "7vw",
          right: "7vw",
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr auto 1fr",
          alignItems: "start",
          gap: "0",
        }}
      >
        <div
          style={{
            background: "#1C1812",
            border: "1px solid #2E2818",
            borderRadius: "0.8vw",
            padding: "3vh 2vw 2.5vh",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "4vw",
              fontWeight: 900,
              color: "#D4AF37",
              lineHeight: 1,
              marginBottom: "1.5vh",
            }}
          >
            01
          </div>
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "1.9vw",
              fontWeight: 700,
              color: "#F0EAE0",
              marginBottom: "1vh",
            }}
          >
            Register
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              color: "#9A8E7A",
              lineHeight: 1.5,
            }}
          >
            Catalog the artifact with full metadata, SHA-256 hash, and condition record
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 1.5vw",
            marginTop: "6vh",
          }}
        >
          <div
            style={{
              width: "3vw",
              height: "1px",
              background: "#D4AF37",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                right: "-0.3vw",
                top: "-0.4vh",
                width: 0,
                height: 0,
                borderTop: "0.5vh solid transparent",
                borderBottom: "0.5vh solid transparent",
                borderLeft: "0.8vw solid #D4AF37",
              }}
            />
          </div>
        </div>

        <div
          style={{
            background: "#1C1812",
            border: "1px solid #D4AF37",
            borderRadius: "0.8vw",
            padding: "3vh 2vw 2.5vh",
            textAlign: "center",
            boxShadow: "0 0 3vw rgba(212,175,55,0.1)",
          }}
        >
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "4vw",
              fontWeight: 900,
              color: "#D4AF37",
              lineHeight: 1,
              marginBottom: "1.5vh",
            }}
          >
            02
          </div>
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "1.9vw",
              fontWeight: 700,
              color: "#F0EAE0",
              marginBottom: "1vh",
            }}
          >
            Mint
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              color: "#9A8E7A",
              lineHeight: 1.5,
            }}
          >
            Issue an ERC-721 token on Polygon with IPFS-pinned metadata as the permanent anchor
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 1.5vw",
            marginTop: "6vh",
          }}
        >
          <div
            style={{
              width: "3vw",
              height: "1px",
              background: "#D4AF37",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                right: "-0.3vw",
                top: "-0.4vh",
                width: 0,
                height: 0,
                borderTop: "0.5vh solid transparent",
                borderBottom: "0.5vh solid transparent",
                borderLeft: "0.8vw solid #D4AF37",
              }}
            />
          </div>
        </div>

        <div
          style={{
            background: "#1C1812",
            border: "1px solid #2E2818",
            borderRadius: "0.8vw",
            padding: "3vh 2vw 2.5vh",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "4vw",
              fontWeight: 900,
              color: "#D4AF37",
              lineHeight: 1,
              marginBottom: "1.5vh",
            }}
          >
            03
          </div>
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "1.9vw",
              fontWeight: 700,
              color: "#F0EAE0",
              marginBottom: "1vh",
            }}
          >
            Track
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              color: "#9A8E7A",
              lineHeight: 1.5,
            }}
          >
            Manage loans, transfers, and exhibitions with an immutable on-chain provenance ledger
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
        04 / 08
      </div>
    </div>
  );
}
