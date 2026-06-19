import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import logo from "@assets/IMG_0204_1774803296654.jpeg";
import eccdLogo from "@assets/IMG_3059_1781495408153.png";
import hiddenCreeksImg from "@assets/IMG_3068_1781497196186.jpeg";

export default function LandingPage() {
  const [arUrl, setArUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const base = import.meta.env.BASE_URL || "/";

  useEffect(() => {
    const origin = window.location.origin;
    const arPath = base.replace(/\/$/, "") + "/ar";
    setArUrl(origin + arPath);
  }, [base]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(arUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <img
          src={logo}
          alt="Erie Art Company"
          className="h-14 w-auto object-contain"
        />
        <a
          href={(import.meta.env.BASE_URL || "/").replace(/\/$/, "") + "/admin"}
          className="text-xs text-white/30 hover:text-white/60 transition-colors"
        >
          Admin
        </a>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="max-w-lg w-full space-y-12">
          <div className="space-y-4">
            <img
              src={logo}
              alt="Erie Art Company"
              className="h-28 w-auto object-contain mx-auto"
            />
            <img
              src={eccdLogo}
              alt="Erie County Conservation District"
              className="h-10 w-auto object-contain mx-auto"
              style={{ filter: "grayscale(1) contrast(1.2)", mixBlendMode: "screen" }}
            />
            <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 text-xs text-white/60 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Augmented Reality Experience
            </div>
            <h1 className="text-5xl sm:text-6xl font-bold tracking-tight bg-gradient-to-br from-white via-white/90 to-white/40 bg-clip-text text-transparent leading-tight">
              Bring the<br />Mural to Life
            </h1>
            <p className="text-lg text-white/50 leading-relaxed max-w-sm mx-auto">
              Point your phone at the mural and watch a 3D animation come alive right before your eyes — no app needed.
            </p>
            <a
              href={(import.meta.env.BASE_URL || "/").replace(/\/$/, "") + "/ar"}
              className="inline-flex items-center gap-2 bg-white text-black font-semibold px-8 py-3.5 rounded-full hover:bg-white/90 transition-colors text-sm"
            >
              Launch AR Viewer
              <span>→</span>
            </a>
            <div className="space-y-4 text-left border border-white/10 rounded-2xl p-6 bg-white/3">
              <h2 className="text-2xl font-bold text-white">Hidden Creeks</h2>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/40">Art + History + Conservation</p>
              <p className="text-sm text-white/60 leading-relaxed">
                Hidden Creeks is an Erie public art project highlighting the buried waters of Mill Creek. Between summer 2026 and 2028, local artists, historians, and scientists will install art along the creek's underground path. The project tells the story of the 1915 Mill Creek Flood, the resulting Mill Creek Tube, and the importance of community environmental stewardship to conserve our natural waters.
              </p>
              <p className="text-sm text-white/60 leading-relaxed">
                This Augmented Reality Mural Viewer is designed for the FEED Media Art Center Mural. Located at 1307 State Street, the FEED Media Art Center building holds a direct physical connection to this history. Originally home to the Epp Furniture Company, the building's foundation was damaged by the rushing waters of the 1915 Mill Creek Flood before the creek was eventually buried beneath the city.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 inline-block shadow-2xl shadow-white/10">
              {arUrl ? (
                <QRCode
                  value={arUrl}
                  size={200}
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              ) : (
                <div className="w-[200px] h-[200px] bg-gray-100 animate-pulse rounded" />
              )}
            </div>

            <div className="space-y-3">
              <p className="text-sm text-white/40 uppercase tracking-widest">Or visit directly</p>
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-3 max-w-sm mx-auto">
                <span className="flex-1 text-sm text-white/70 truncate font-mono">{arUrl}</span>
                <button
                  onClick={handleCopy}
                  className="text-xs px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-sm text-white/30 uppercase tracking-wider">How it works</p>
            <div className="grid grid-cols-3 gap-4 text-sm">
              {[
                { step: "1", icon: "📱", label: "Scan the QR code or open the link on your phone" },
                { step: "2", icon: "📷", label: "Allow camera access when prompted" },
                { step: "3", icon: "✨", label: "Point at the mural to see the animation" },
              ].map((item) => (
                <div key={item.step} className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white/3 border border-white/5">
                  <span className="text-2xl">{item.icon}</span>
                  <p className="text-white/50 text-xs leading-snug">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <a
            href={(import.meta.env.BASE_URL || "/").replace(/\/$/, "") + "/ar"}
            className="inline-flex items-center gap-2 bg-white text-black font-semibold px-8 py-3.5 rounded-full hover:bg-white/90 transition-colors text-sm"
          >
            Launch AR Viewer
            <span>→</span>
          </a>

          <a
            href="https://share.google/ZI1ckyHg04IarSURH"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <img
              src={hiddenCreeksImg}
              alt="Hidden Creeks Project — About The Art Trail"
              className="w-full max-w-sm mx-auto rounded-2xl"
              style={{ filter: "grayscale(1) contrast(1.1)", mixBlendMode: "screen" }}
            />
          </a>

          <div className="space-y-4 text-left border border-white/10 rounded-2xl p-6 bg-white/3">
            <h2 className="text-2xl font-bold text-white">About FEED & EACO</h2>
            <p className="text-sm text-white/60 leading-relaxed">
              FEED Media Art Center is Erie's center for digital media and the intersection of technology and fine art. The center's programming and public initiatives are driven by the Erie Art Company (EACO), a 501(c)(3) nonprofit dedicated to expanding public art access, fostering the local creative economy, and powering immersive community projects like Hidden Creeks.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/5 px-6 py-4 text-center text-xs text-white/20">
        Works on any modern iOS or Android device · No app download needed
      </footer>
    </div>
  );
}
