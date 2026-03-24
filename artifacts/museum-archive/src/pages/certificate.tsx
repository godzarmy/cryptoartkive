import { useRoute } from "wouter";
import { useGetArtifact, useGetArtifactProvenance } from "@workspace/api-client-react";
import { format } from "date-fns";
import logoImage from "@assets/IMG_1185_1774363725334.png";
import { useEffect, useRef } from "react";

const CONTRACT_ADDRESS = "0x5F03fF6625e805774cAa2991d4ecE13A9fD72b56";

function LogoForCertificate() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const saturation = max === 0 ? 0 : (max - min) / max;
        const brightness = (r + g + b) / 3;
        if (saturation < 0.2 && brightness > 80) {
          const fade = Math.min(1, (brightness - 80) / 60);
          data[i + 3] = Math.round(data[i + 3] * (1 - fade));
        }
      }
      ctx.putImageData(imageData, 0, 0);
    };
    img.src = logoImage;
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 56, height: 56, objectFit: "contain" }}
    />
  );
}

function EventTypeBadge({ type }: { type: string }) {
  const labels: Record<string, string> = {
    MINTED: "Minted On-Chain",
    TRANSFERRED: "Transferred",
    LOAN_INITIATED: "Loan Initiated",
    LOAN_CONCLUDED: "Loan Concluded",
    METADATA_UPDATED: "Metadata Updated",
    NOTE: "Note",
  };
  return <>{labels[type] ?? type.replace(/_/g, " ")}</>;
}

export default function CertificatePrint() {
  const [, params] = useRoute("/artifact/:id/certificate");
  const id = parseInt(params?.id ?? "0");

  const { data: artifact, isLoading: loadingArtifact } = useGetArtifact(id);
  const { data: provenance, isLoading: loadingProv } = useGetArtifactProvenance(id);

  const generatedAt = format(new Date(), "MMMM d, yyyy 'at' HH:mm 'UTC'");

  if (loadingArtifact || loadingProv) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", fontFamily: "serif", color: "#555" }}>
        Generating certificate…
      </div>
    );
  }

  if (!artifact) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", fontFamily: "serif", color: "#555" }}>
        Artifact not found.
      </div>
    );
  }

  const isMinted = !!artifact.tokenId;
  const contractAddr = artifact.contractAddress ?? (isMinted ? CONTRACT_ADDRESS : null);
  const events = [...(provenance?.events ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Inter:wght@300;400;500;600&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #f7f5f0;
          color: #1a1a1a;
          font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .no-print { }

        @media print {
          body { background: #fff !important; margin: 0; padding: 0; }
          .no-print { display: none !important; }
          .page { box-shadow: none !important; margin: 0 !important; border-radius: 0 !important; }
          @page {
            size: letter portrait;
            margin: 0.6in 0.7in;
          }
        }
      `}</style>

      <div style={{ minHeight: "100vh", background: "#f7f5f0", padding: "40px 20px 60px" }}>

        <div className="no-print" style={{
          maxWidth: 760,
          margin: "0 auto 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}>
          <p style={{ fontSize: 13, color: "#888", fontFamily: "Inter, sans-serif" }}>
            Use your browser's <strong>Print</strong> (⌘P / Ctrl+P) or <strong>Save as PDF</strong> to export.
          </p>
          <button
            onClick={() => window.print()}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "9px 20px",
              background: "#1a1a1a",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "Inter, sans-serif",
              letterSpacing: "0.02em",
            }}
          >
            Print / Save PDF
          </button>
        </div>

        <div className="page" style={{
          maxWidth: 760,
          margin: "0 auto",
          background: "#fff",
          borderRadius: 12,
          boxShadow: "0 4px 40px rgba(0,0,0,0.12)",
          overflow: "hidden",
        }}>

          <div style={{
            background: "#1a1a1a",
            padding: "28px 40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <LogoForCertificate />
              <div>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 20, fontWeight: 700, color: "#fff", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  Crypto<span style={{ color: "#d4af37" }}>Artkive</span>
                </div>
                <div style={{ fontSize: 11, color: "#888", letterSpacing: "0.12em", textTransform: "uppercase", marginTop: 3, fontFamily: "Inter, sans-serif" }}>
                  Provenance Certificate
                </div>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 10, color: "#666", fontFamily: "monospace", letterSpacing: "0.05em" }}>GENERATED</div>
              <div style={{ fontSize: 11, color: "#aaa", fontFamily: "Inter, sans-serif", marginTop: 3 }}>{generatedAt}</div>
            </div>
          </div>

          <div style={{ height: 4, background: "linear-gradient(90deg, #d4af37 0%, #f0d080 50%, #d4af37 100%)" }} />

          <div style={{ padding: "36px 40px 32px" }}>
            <div style={{
              display: "grid",
              gridTemplateColumns: "auto 1fr",
              gap: 28,
              alignItems: "start",
            }}>
              <div style={{
                width: 200,
                height: 200,
                borderRadius: 8,
                overflow: "hidden",
                border: "1px solid #e8e4dc",
                flexShrink: 0,
              }}>
                <img
                  src={artifact.imageUrl ?? "https://images.unsplash.com/photo-1572949645841-094f3a9c4c94?w=600&q=80"}
                  alt={artifact.title}
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              </div>

              <div style={{ paddingTop: 4 }}>
                <div style={{ fontSize: 11, fontFamily: "monospace", color: "#888", letterSpacing: "0.08em", marginBottom: 8 }}>
                  {artifact.inventoryNumber}
                </div>
                <h1 style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: 26,
                  fontWeight: 700,
                  color: "#1a1a1a",
                  lineHeight: 1.25,
                  marginBottom: 6,
                }}>
                  {artifact.title}
                </h1>
                <div style={{ fontSize: 15, color: "#444", fontStyle: "italic", marginBottom: 20 }}>
                  {artifact.artist}
                </div>

                <div style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px 20px",
                }}>
                  {[
                    ["Date", artifact.dateDisplay],
                    ["Classification", artifact.classification],
                    ["Medium", artifact.medium],
                    ["Dimensions", artifact.dimensions],
                  ].filter(([, v]) => !!v).map(([label, value]) => (
                    <div key={label as string}>
                      <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#999", marginBottom: 2, fontWeight: 600 }}>{label}</div>
                      <div style={{ fontSize: 13, color: "#333" }}>{value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div style={{ height: 1, background: "#ede9e0", margin: "0 40px" }} />

          {(artifact.creditLine || artifact.acquisitionMethod || artifact.copyrightStatus || artifact.accessionDate) && (
            <>
              <div style={{ padding: "24px 40px" }}>
                <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.15em", color: "#888", fontWeight: 700, marginBottom: 16 }}>
                  Acquisition & Rights
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 24px" }}>
                  {[
                    ["Credit Line", artifact.creditLine],
                    ["Acquisition Method", artifact.acquisitionMethod],
                    ["Copyright Status", artifact.copyrightStatus],
                    ["Accession Date", artifact.accessionDate ? format(new Date(artifact.accessionDate), "MMMM d, yyyy") : null],
                  ].filter(([, v]) => !!v).map(([label, value]) => (
                    <div key={label as string}>
                      <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#999", marginBottom: 2, fontWeight: 600 }}>{label}</div>
                      <div style={{ fontSize: 13, color: "#333" }}>{value}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ height: 1, background: "#ede9e0", margin: "0 40px" }} />
            </>
          )}

          <div style={{ padding: "24px 40px" }}>
            <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.15em", color: "#888", fontWeight: 700, marginBottom: 16 }}>
              Blockchain Identity
            </div>

            {isMinted ? (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 24px", marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#999", marginBottom: 2, fontWeight: 600 }}>Smart Contract</div>
                  <div style={{ fontSize: 11, fontFamily: "monospace", color: "#444", wordBreak: "break-all" }}>{contractAddr}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#999", marginBottom: 2, fontWeight: 600 }}>Token ID</div>
                  <div style={{ fontSize: 13, color: "#333" }}>#{artifact.tokenId}</div>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: "#999", fontStyle: "italic", marginBottom: 12 }}>
                This artifact has not yet been minted on-chain.
              </div>
            )}

            {artifact.metadataCid && (
              <div>
                <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#999", marginBottom: 2, fontWeight: 600 }}>IPFS Metadata CID</div>
                <div style={{ fontSize: 11, fontFamily: "monospace", color: "#444", wordBreak: "break-all" }}>{artifact.metadataCid}</div>
              </div>
            )}
            {artifact.sha256Hash && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#999", marginBottom: 2, fontWeight: 600 }}>SHA-256 Checksum</div>
                <div style={{ fontSize: 11, fontFamily: "monospace", color: "#444", wordBreak: "break-all" }}>{artifact.sha256Hash}</div>
              </div>
            )}
          </div>

          <div style={{ height: 1, background: "#ede9e0", margin: "0 40px" }} />

          <div style={{ padding: "24px 40px 36px" }}>
            <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.15em", color: "#888", fontWeight: 700, marginBottom: 20 }}>
              Provenance Timeline ({events.length} {events.length === 1 ? "event" : "events"})
            </div>

            {events.length === 0 ? (
              <p style={{ fontSize: 13, color: "#999", fontStyle: "italic" }}>No provenance events recorded.</p>
            ) : (
              <div style={{ position: "relative" }}>
                <div style={{
                  position: "absolute",
                  left: 7,
                  top: 8,
                  bottom: 8,
                  width: 1,
                  background: "#e0dbd0",
                }} />
                {events.map((event, i) => (
                  <div key={event.id} style={{
                    display: "grid",
                    gridTemplateColumns: "16px 1fr",
                    gap: 16,
                    marginBottom: i < events.length - 1 ? 20 : 0,
                    position: "relative",
                  }}>
                    <div style={{
                      width: 14,
                      height: 14,
                      borderRadius: "50%",
                      background: "#d4af37",
                      border: "2px solid #fff",
                      outline: "1px solid #d4af37",
                      marginTop: 3,
                      flexShrink: 0,
                    }} />
                    <div>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 3 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: "#1a1a1a" }}>
                          <EventTypeBadge type={event.eventType} />
                        </span>
                        <span style={{ fontSize: 11, color: "#999", fontFamily: "monospace" }}>
                          {format(new Date(event.createdAt), "MMM d, yyyy • HH:mm")}
                        </span>
                      </div>
                      <p style={{ fontSize: 12, color: "#555", lineHeight: 1.5 }}>{event.description}</p>
                      {event.txHash && (
                        <div style={{ fontSize: 10, fontFamily: "monospace", color: "#888", marginTop: 4 }}>
                          TX: {event.txHash.substring(0, 14)}…{event.txHash.substring(event.txHash.length - 10)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{
            background: "#f7f5f0",
            borderTop: "1px solid #ede9e0",
            padding: "16px 40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}>
            <div style={{ fontSize: 10, color: "#aaa", letterSpacing: "0.05em", fontFamily: "Inter, sans-serif" }}>
              Blockchain-backed record — Polygon Amoy Testnet
            </div>
            <div style={{ fontSize: 10, color: "#aaa", fontFamily: "Inter, sans-serif" }}>
              CryptoArtkive · {generatedAt}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
