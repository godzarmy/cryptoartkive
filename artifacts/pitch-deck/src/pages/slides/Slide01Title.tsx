const base = import.meta.env.BASE_URL;

export default function Slide01Title() {
  return (
    <div className="w-screen h-screen overflow-hidden relative" style={{ background: "#0E0C08" }}>
      <img
        src={`${base}hero-gallery.png`}
        crossOrigin="anonymous"
        alt="Museum gallery"
        className="absolute inset-0 w-full h-full object-cover"
        style={{ opacity: 0.45 }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(120deg, rgba(14,12,8,0.92) 45%, rgba(14,12,8,0.55) 100%)",
        }}
      />

      <div className="absolute inset-0 flex flex-col justify-center" style={{ paddingLeft: "7vw", paddingRight: "7vw" }}>
        <div style={{ marginBottom: "2vh" }}>
          <div
            style={{
              width: "5vw",
              height: "0.2vh",
              background: "#D4AF37",
              marginBottom: "2.5vh",
            }}
          />
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "1.5vw",
              fontWeight: 500,
              letterSpacing: "0.25em",
              textTransform: "uppercase",
              color: "#D4AF37",
            }}
          >
            Investor Presentation &nbsp;·&nbsp; 2026
          </div>
        </div>

        <h1
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "7vw",
            fontWeight: 900,
            lineHeight: 1.0,
            letterSpacing: "-0.02em",
            color: "#F0EAE0",
            marginBottom: "2vh",
          }}
        >
          Crypto<span style={{ color: "#D4AF37" }}>Artkive</span>
        </h1>

        <p
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "2.2vw",
            fontWeight: 400,
            fontStyle: "italic",
            color: "#C8BEA8",
            lineHeight: 1.4,
            maxWidth: "42vw",
            marginBottom: "5vh",
          }}
        >
          Blockchain provenance and loan management for the global cultural heritage sector.
        </p>

        <div
          style={{
            width: "5vw",
            height: "0.2vh",
            background: "#D4AF37",
          }}
        />
      </div>

      <div
        className="absolute"
        style={{
          bottom: "4vh",
          right: "6vw",
          fontFamily: "Inter, sans-serif",
          fontSize: "1.5vw",
          color: "#9A8E7A",
          letterSpacing: "0.06em",
          textAlign: "right",
        }}
      >
        CONFIDENTIAL &nbsp;·&nbsp; CONCEPT STAGE
      </div>
    </div>
  );
}
