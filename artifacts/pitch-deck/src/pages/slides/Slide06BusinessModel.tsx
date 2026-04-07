export default function Slide06BusinessModel() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ background: "linear-gradient(165deg, #0E0C08 0%, #131008 100%)" }}
    >
      <div
        className="absolute"
        style={{ top: "7vh", left: "50%", transform: "translateX(-50%)", textAlign: "center", whiteSpace: "nowrap" }}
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
          Business Model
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
          Tiered SaaS for every institution.
        </h2>
      </div>

      <div
        className="absolute"
        style={{
          top: "34vh",
          left: "7vw",
          right: "7vw",
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: "2.5vw",
        }}
      >
        <div
          style={{
            background: "#1C1812",
            border: "1px solid #2E2818",
            borderRadius: "1vw",
            padding: "3vh 2vw 2.5vh",
          }}
        >
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.3vw",
              fontWeight: 600,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "#9A8E7A",
              marginBottom: "1.5vh",
            }}
          >
            Starter
          </div>
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "3.5vw",
              fontWeight: 900,
              color: "#F0EAE0",
              lineHeight: 1,
              marginBottom: "0.5vh",
            }}
          >
            Free
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.4vw",
              color: "#7A6E60",
              marginBottom: "2.5vh",
            }}
          >
            Up to 50 artifacts
          </div>
          <div
            style={{
              width: "100%",
              height: "1px",
              background: "#2E2818",
              marginBottom: "2.5vh",
            }}
          />
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              color: "#9A8E7A",
              lineHeight: 2.0,
            }}
          >
            <div>Collection registry</div>
            <div>Public certificates</div>
            <div>Provenance timeline</div>
          </div>
        </div>

        <div
          style={{
            background: "#1C1810",
            border: "1px solid #D4AF37",
            borderRadius: "1vw",
            padding: "3vh 2vw 2.5vh",
            boxShadow: "0 0 4vw rgba(212,175,55,0.1)",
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
              marginBottom: "1.5vh",
            }}
          >
            Professional
          </div>
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "3.5vw",
              fontWeight: 900,
              color: "#F0EAE0",
              lineHeight: 1,
              marginBottom: "0.5vh",
            }}
          >
            $299
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.4vw",
              color: "#9A8E7A",
              marginBottom: "2.5vh",
            }}
          >
            per month
          </div>
          <div
            style={{
              width: "100%",
              height: "1px",
              background: "#3A3018",
              marginBottom: "2.5vh",
            }}
          />
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              color: "#C8BEA8",
              lineHeight: 2.0,
            }}
          >
            <div>Unlimited artifacts</div>
            <div>On-chain minting</div>
            <div>Loan management</div>
            <div>Team access (10 users)</div>
          </div>
        </div>

        <div
          style={{
            background: "#1C1812",
            border: "1px solid #2E2818",
            borderRadius: "1vw",
            padding: "3vh 2vw 2.5vh",
          }}
        >
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.3vw",
              fontWeight: 600,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "#9A8E7A",
              marginBottom: "1.5vh",
            }}
          >
            Enterprise
          </div>
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "3.5vw",
              fontWeight: 900,
              color: "#F0EAE0",
              lineHeight: 1,
              marginBottom: "0.5vh",
            }}
          >
            Custom
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.4vw",
              color: "#7A6E60",
              marginBottom: "2.5vh",
            }}
          >
            Annual contract
          </div>
          <div
            style={{
              width: "100%",
              height: "1px",
              background: "#2E2818",
              marginBottom: "2.5vh",
            }}
          />
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              color: "#9A8E7A",
              lineHeight: 2.0,
            }}
          >
            <div>White-label deployment</div>
            <div>Fundraising editions</div>
            <div>API access + SLA</div>
            <div>Unlimited users</div>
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
        06 / 07
      </div>
    </div>
  );
}
