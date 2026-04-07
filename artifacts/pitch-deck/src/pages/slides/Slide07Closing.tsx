const base = import.meta.env.BASE_URL;

export default function Slide07Closing() {
  return (
    <div className="w-screen h-screen overflow-hidden relative" style={{ background: "#0A0806" }}>
      <img
        src={`${base}hero-closing.png`}
        crossOrigin="anonymous"
        alt="Museum sculpture"
        className="absolute inset-0 w-full h-full object-cover"
        style={{ opacity: 0.35 }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(135deg, rgba(10,8,6,0.94) 0%, rgba(10,8,6,0.75) 55%, rgba(10,8,6,0.92) 100%)",
        }}
      />

      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        style={{ textAlign: "center", padding: "0 12vw" }}
      >
        <div
          style={{
            width: "4vw",
            height: "0.2vh",
            background: "#D4AF37",
            marginBottom: "4vh",
          }}
        />
        <h2
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "5vw",
            fontWeight: 900,
            lineHeight: 1.15,
            color: "#F0EAE0",
            letterSpacing: "-0.01em",
            marginBottom: "3vh",
          }}
        >
          The future of cultural heritage
          <br />
          <span style={{ color: "#D4AF37" }}>is verifiable.</span>
        </h2>
        <p
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "2vw",
            fontStyle: "italic",
            color: "#9A8E7A",
            lineHeight: 1.5,
            marginBottom: "5vh",
          }}
        >
          Join us in building the infrastructure for the next century of art.
        </p>
        <div
          style={{
            width: "4vw",
            height: "0.2vh",
            background: "#D4AF37",
            marginBottom: "5vh",
          }}
        />
        <div
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "1.6vw",
            fontWeight: 500,
            color: "#D4AF37",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
          }}
        >
          CryptoArtkive
        </div>
        <div
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "1.5vw",
            color: "#7A6E60",
            marginTop: "1.2vh",
            letterSpacing: "0.05em",
          }}
        >
          erie art company &nbsp;·&nbsp; brad ford &nbsp;·&nbsp; 2026
        </div>
      </div>

      <div
        className="absolute"
        style={{
          bottom: "5vh",
          left: "7vw",
          fontFamily: "Inter, sans-serif",
          fontSize: "1.4vw",
          color: "#3A3020",
          letterSpacing: "0.08em",
        }}
      >
        07 / 07
      </div>
    </div>
  );
}
