export default function Slide05Market() {
  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{ background: "#0E0C08" }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 70% 70% at 30% 50%, rgba(212,175,55,0.06) 0%, transparent 65%)",
        }}
      />

      <div
        className="absolute"
        style={{ top: "7vh", right: "7vw", textAlign: "right" }}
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
          Market Opportunity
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
          A sector ready for
          <br />
          <span style={{ color: "#D4AF37" }}>transformation.</span>
        </h2>
      </div>

      <div
        className="absolute"
        style={{ top: "15vh", left: "7vw" }}
      >
        <div
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "12vw",
            fontWeight: 900,
            lineHeight: 0.9,
            color: "#D4AF37",
            letterSpacing: "-0.03em",
          }}
        >
          95K
        </div>
        <div
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "1.8vw",
            fontWeight: 500,
            color: "#9A8E7A",
            letterSpacing: "0.05em",
            marginTop: "1vh",
          }}
        >
          Museums worldwide — UNESCO, 2022
        </div>
      </div>

      <div
        className="absolute"
        style={{
          bottom: "12vh",
          left: "7vw",
          right: "7vw",
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: "3vw",
        }}
      >
        <div
          style={{
            borderTop: "0.3vh solid #D4AF37",
            paddingTop: "2vh",
          }}
        >
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "3.5vw",
              fontWeight: 700,
              color: "#F0EAE0",
              lineHeight: 1,
              marginBottom: "0.8vh",
            }}
          >
            $65B
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              color: "#9A8E7A",
              lineHeight: 1.4,
            }}
          >
            Global art market value
            <br />
            Art Basel / UBS Report, 2023
          </div>
        </div>

        <div
          style={{
            borderTop: "0.3vh solid #8B6B3D",
            paddingTop: "2vh",
          }}
        >
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "3.5vw",
              fontWeight: 700,
              color: "#F0EAE0",
              lineHeight: 1,
              marginBottom: "0.8vh",
            }}
          >
            $5B+
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              color: "#9A8E7A",
              lineHeight: 1.4,
            }}
          >
            Annual art logistics
            <br />
            and insurance market
          </div>
        </div>

        <div
          style={{
            borderTop: "0.3vh solid #5C4A2A",
            paddingTop: "2vh",
          }}
        >
          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "3.5vw",
              fontWeight: 700,
              color: "#F0EAE0",
              lineHeight: 1,
              marginBottom: "0.8vh",
            }}
          >
            0.1%
          </div>
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              color: "#9A8E7A",
              lineHeight: 1.4,
            }}
          >
            Of GLAM institutions
            <br />
            with digital provenance today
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
        05 / 08
      </div>
    </div>
  );
}
