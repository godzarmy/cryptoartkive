import { useState, useRef } from "react";
import AlignmentPanel from "./AlignmentPanel";

const API_BASE = "/api";

interface ModelTransform {
  x: number;
  y: number;
  z: number;
  rotationZ: number;
  scale: number;
}

interface ModelInfo {
  objectPath: string;
  filename: string;
  uploadedAt: string;
  transform?: ModelTransform;
}

interface TargetInfo {
  objectPath: string;
  filename: string;
  uploadedAt: string;
}

type Step = "auth" | "dashboard";

export default function AdminPage() {
  const [step, setStep] = useState<Step>("auth");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [targetInfo, setTargetInfo] = useState<TargetInfo | null>(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [targetLoading, setTargetLoading] = useState(false);

  const [showAlignment, setShowAlignment] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingVideo, setProcessingVideo] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [clearingModel, setClearingModel] = useState(false);
  const [clearError, setClearError] = useState("");
  const [showMuralRef, setShowMuralRef] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [targetUploading, setTargetUploading] = useState(false);
  const [targetCompiling, setTargetCompiling] = useState(false);
  const [targetProgress, setTargetProgress] = useState(0);
  const [targetError, setTargetError] = useState("");
  const [targetSuccess, setTargetSuccess] = useState("");
  const targetInputRef = useRef<HTMLInputElement>(null);

  const storedPassword = useRef("");

  const fetchModel = async () => {
    setModelLoading(true);
    try {
      const r = await fetch(`${API_BASE}/model/active`);
      setModelInfo(r.ok ? (await r.json() as ModelInfo) : null);
    } catch {
      setModelInfo(null);
    }
    setModelLoading(false);
  };

  const fetchTarget = async () => {
    setTargetLoading(true);
    try {
      const r = await fetch(`${API_BASE}/target/active`);
      setTargetInfo(r.ok ? (await r.json() as TargetInfo) : null);
    } catch {
      setTargetInfo(null);
    }
    setTargetLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    let res: Response;
    try {
      res = await fetch(`${API_BASE}/admin/verify`, {
        method: "POST",
        headers: { Authorization: `Bearer ${password}` },
      });
    } catch {
      setAuthError("Network error. Please try again.");
      return;
    }

    if (res.status === 401) {
      setAuthError("Incorrect password. Check your ADMIN_PASSWORD environment variable.");
      return;
    }
    if (!res.ok) {
      setAuthError("Server error. Please try again.");
      return;
    }

    storedPassword.current = password;
    setStep("dashboard");
    fetchModel();
    fetchTarget();
  };

  const handleClearModel = async () => {
    setClearingModel(true);
    setClearError("");
    try {
      const res = await fetch(`${API_BASE}/model/active`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${storedPassword.current}` },
      });
      if (!res.ok) throw new Error("Failed to clear overlay");
      setModelInfo(null);
      setUploadSuccess("");
    } catch (err) {
      setClearError(err instanceof Error ? err.message : "Failed to clear overlay");
    } finally {
      setClearingModel(false);
    }
  };

  const handleModelUpload = async (file: File) => {
    if (!file.name.match(/\.(glb|gltf|mp4|webm|mov|jpg|jpeg|png|webp)$/i)) {
      setUploadError("Please select a .glb, .gltf, .mp4, .webm, .mov, .jpg, .png, or .webp file.");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadSuccess("");
    setUploadProgress(0);

    try {
      const urlRes = await fetch(`${API_BASE}/storage/uploads/request-url`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${storedPassword.current}`,
        },
        body: JSON.stringify({
          name: file.name,
          size: file.size,
          contentType: file.type || (file.name.match(/\.glb$/i) ? "model/gltf-binary" : "application/octet-stream"),
        }),
      });

      if (!urlRes.ok) throw new Error("Failed to get upload URL");

      const { uploadURL, objectPath } = await urlRes.json() as { uploadURL: string; objectPath: string };

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", uploadURL);
        xhr.setRequestHeader("Content-Type", file.type || "model/gltf-binary");
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed: ${xhr.status}`)));
        xhr.onerror = () => reject(new Error("Upload network error"));
        xhr.send(file);
      });

      // Videos are converted server-side into an iPhone-compatible format, which
      // takes a little while — surface that so the admin doesn't think it stalled.
      const isVideo = /\.(mp4|webm|mov)$/i.test(file.name);
      if (isVideo) setProcessingVideo(true);

      const setRes = await fetch(`${API_BASE}/model/active`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${storedPassword.current}`,
        },
        body: JSON.stringify({ objectPath, filename: file.name }),
      });

      if (!setRes.ok) {
        const body = await setRes.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? "Upload succeeded but failed to set as active model.");
      }

      const updated = await setRes.json() as ModelInfo;
      setModelInfo(updated);
      setUploadSuccess(`"${file.name}" is now the active AR overlay.`);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setProcessingVideo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleTargetUpload = async (file: File) => {
    if (!file.name.match(/\.(jpg|jpeg|png|webp)$/i)) {
      setTargetError("Please select a .jpg, .png, or .webp image file.");
      return;
    }

    setTargetError("");
    setTargetSuccess("");
    setTargetProgress(0);
    setTargetCompiling(true);
    setTargetUploading(false);

    let mindBuffer: ArrayBuffer;

    try {
      const { Compiler } = await import("mind-ar/dist/mindar-image.prod.js" as string) as {
        Compiler: new () => {
          compileImageTargets(
            images: HTMLImageElement[],
            progressCallback: (progress: number) => void
          ): Promise<unknown>;
          exportData(): ArrayBuffer;
        };
      };

      const objectUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.crossOrigin = "anonymous";
        el.src = objectUrl;
      });
      URL.revokeObjectURL(objectUrl);

      const compiler = new Compiler();

      await compiler.compileImageTargets([img], (progress: number) => {
        setTargetProgress(Math.min(58, Math.round(progress * 0.58)));
      });

      mindBuffer = compiler.exportData();

      setTargetProgress(60);
    } catch (err) {
      console.error("Compilation error:", err);
      setTargetError("Failed to compile target image. Make sure it is a clear, flat photo of the mural.");
      setTargetCompiling(false);
      return;
    }

    setTargetCompiling(false);
    setTargetUploading(true);

    try {
      const mindFile = new File(
        [mindBuffer],
        file.name.replace(/\.[^/.]+$/, "") + ".mind",
        { type: "application/octet-stream" }
      );

      const urlRes = await fetch(`${API_BASE}/storage/uploads/request-url`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${storedPassword.current}`,
        },
        body: JSON.stringify({
          name: mindFile.name,
          size: mindFile.size,
          contentType: "application/octet-stream",
        }),
      });

      if (!urlRes.ok) throw new Error("Failed to get upload URL");

      const { uploadURL, objectPath } = await urlRes.json() as { uploadURL: string; objectPath: string };

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", uploadURL);
        xhr.setRequestHeader("Content-Type", "application/octet-stream");
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setTargetProgress(60 + Math.round((e.loaded / e.total) * 35));
        };
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed: ${xhr.status}`)));
        xhr.onerror = () => reject(new Error("Upload network error"));
        xhr.send(mindFile);
      });

      setTargetProgress(95);

      const setRes = await fetch(`${API_BASE}/target/active`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${storedPassword.current}`,
        },
        body: JSON.stringify({ objectPath, filename: file.name }),
      });

      if (!setRes.ok) throw new Error("Upload succeeded but failed to set as active target.");

      const updated = await setRes.json() as TargetInfo;
      setTargetInfo(updated);
      setTargetProgress(100);
      setTargetSuccess(`"${file.name}" compiled and set as the AR target.`);
    } catch (err: unknown) {
      setTargetError(err instanceof Error ? err.message : "Target upload failed");
    } finally {
      setTargetUploading(false);
      setTargetProgress(0);
      if (targetInputRef.current) targetInputRef.current.value = "";
    }
  };

  const base = import.meta.env.BASE_URL || "/";

  if (step === "auth") {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold text-white">Admin Access</h1>
            <p className="text-sm text-gray-400">Enter your admin password to continue</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-3 text-sm placeholder-gray-500 focus:outline-none focus:border-gray-500"
              autoFocus
            />
            {authError && <p className="text-sm text-red-400">{authError}</p>}
            <button
              type="submit"
              disabled={!password}
              className="w-full bg-white text-black font-semibold py-3 rounded-xl text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors"
            >
              Sign In
            </button>
          </form>
          <p className="text-center text-xs text-gray-600">
            Set the <code className="bg-gray-800 px-1 rounded">ADMIN_PASSWORD</code> environment variable to configure access.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="space-y-0.5">
          <h1 className="font-bold text-base">Mural AR Admin</h1>
          <p className="text-xs text-gray-500">Manage your AR experience</p>
        </div>
        <a
          href={base.replace(/\/$/, "") || "/"}
          className="text-xs text-gray-400 hover:text-white transition-colors"
        >
          ← Public site
        </a>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10 space-y-10">

        {/* ── Mural Reference Section ── */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Mural Reference</h2>
              <p className="text-xs text-gray-600 mt-1">
                Visual reference for the POC — the animation layer, the building wall, and the composite preview.
              </p>
            </div>
            <button
              onClick={() => setShowMuralRef(v => !v)}
              className="shrink-0 text-xs px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-colors ml-4"
            >
              {showMuralRef ? "Hide" : "Show"}
            </button>
          </div>
          {showMuralRef && <>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden aspect-square">
                  <img
                    src={`${base}mural-painting.png`}
                    alt="Mural animation layer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <p className="text-xs text-gray-500 text-center">Animation Layer</p>
              </div>
              <div className="space-y-2">
                <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden aspect-square">
                  <img
                    src={`${base}mural-wall.png`}
                    alt="Building wall"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs text-gray-500 text-center">Building Wall</p>
              </div>
              <div className="space-y-2">
                <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden aspect-square">
                  <img
                    src={`${base}mural-composite.jpg`}
                    alt="Mural composite preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs text-gray-500 text-center">Composite Preview</p>
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-xs text-gray-500">
              <strong className="text-gray-400">POC next steps:</strong> Use the composite image (right) or the wall photo (center) as your AR image target below.
              Upload a .glb animation model that matches the mural layer (left) as the 3D overlay.
            </div>
          </>}
        </section>

        {/* ── Target Image Section ── */}
        <section className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Target Image</h2>
            <p className="text-xs text-gray-600 mt-1">
              Upload a flat-on photo of the mural. It will be compiled into a tracking target that anchors the 3D animation to the wall.
            </p>
          </div>

          {targetLoading ? (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <div className="h-4 bg-gray-800 rounded animate-pulse w-1/2" />
            </div>
          ) : targetInfo ? (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-medium text-white">{targetInfo.filename}</p>
                  <p className="text-xs text-gray-500">
                    Compiled {new Date(targetInfo.uploadedAt).toLocaleString()}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 bg-emerald-950 text-emerald-400 text-xs px-2.5 py-1 rounded-full border border-emerald-900">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Active
                </span>
              </div>
              <p className="text-xs font-mono text-gray-600 truncate">{targetInfo.objectPath}</p>
            </div>
          ) : (
            <div className="bg-amber-950/40 border border-amber-800/50 rounded-2xl p-6 text-amber-400/80 text-sm">
              No target image set. The AR experience cannot track the mural until you upload one.
            </div>
          )}

          <div
            className="bg-gray-900 border-2 border-dashed border-gray-700 hover:border-gray-500 rounded-2xl p-8 text-center cursor-pointer transition-colors"
            onClick={() => targetInputRef.current?.click()}
          >
            <div className="space-y-3">
              <div className="text-4xl">🎯</div>
              <div>
                <p className="font-medium text-white">Upload mural photo</p>
                <p className="text-sm text-gray-500 mt-1">
                  JPG, PNG, or WebP — use a flat-on, well-lit photo of the full mural
                </p>
              </div>
              <button
                type="button"
                className="inline-flex bg-white text-black text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-gray-100 transition-colors"
              >
                Choose Image
              </button>
            </div>
            <input
              ref={targetInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleTargetUpload(f);
              }}
            />
          </div>

          {(targetCompiling || targetUploading) && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">
                  {targetCompiling ? "Compiling target…" : "Uploading…"}
                </span>
                <span className="text-white font-mono">{targetProgress}%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5">
                <div
                  className="bg-white rounded-full h-1.5 transition-all duration-300"
                  style={{ width: `${targetProgress}%` }}
                />
              </div>
              <p className="text-xs text-gray-600">
                {targetCompiling
                  ? "Analysing image features — this may take 30–60 seconds"
                  : "Uploading compiled target file"}
              </p>
            </div>
          )}

          {targetError && (
            <div className="bg-red-950 border border-red-900 text-red-400 text-sm rounded-xl px-4 py-3">
              {targetError}
            </div>
          )}
          {targetSuccess && (
            <div className="bg-emerald-950 border border-emerald-900 text-emerald-400 text-sm rounded-xl px-4 py-3">
              ✓ {targetSuccess}
            </div>
          )}
        </section>

        {/* ── 3D Model Section ── */}
        <section className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">AR Overlay</h2>
            <p className="text-xs text-gray-600 mt-1">
              The animation overlaid on the mural when it is detected. Upload a 3D model (.glb/.gltf)
              or a transparent video (.webm with alpha for Android, .mov HEVC with alpha for iOS).
            </p>
          </div>

          {modelLoading ? (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <div className="h-4 bg-gray-800 rounded animate-pulse w-1/2" />
            </div>
          ) : modelInfo ? (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-medium text-white">{modelInfo.filename}</p>
                  <p className="text-xs text-gray-500">
                    Uploaded {new Date(modelInfo.uploadedAt).toLocaleString()}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 bg-emerald-950 text-emerald-400 text-xs px-2.5 py-1 rounded-full border border-emerald-900">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Active
                </span>
              </div>
              <p className="text-xs font-mono text-gray-600 truncate">{modelInfo.objectPath}</p>
              <button
                onClick={handleClearModel}
                disabled={clearingModel}
                className="w-full mt-1 bg-red-950 border border-red-900 text-red-400 hover:bg-red-900 text-sm font-medium py-2 rounded-xl transition-colors disabled:opacity-40"
              >
                {clearingModel ? "Clearing…" : "Clear Overlay"}
              </button>
              {clearError && (
                <p className="text-xs text-red-400">{clearError}</p>
              )}
            </div>
          ) : (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 text-gray-500 text-sm">
              No overlay active. Upload a video, 3D model, or image below.
            </div>
          )}

          <div
            className="bg-gray-900 border-2 border-dashed border-gray-700 hover:border-gray-500 rounded-2xl p-8 text-center cursor-pointer transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="space-y-3">
              <div className="text-4xl">🎬</div>
              <div>
                <p className="font-medium text-white">Drop your AR overlay here</p>
                <p className="text-sm text-gray-500 mt-1">
                  3D model (.glb, .gltf), transparent video (.webm, .mov, .mp4), or image (.jpg, .png, .webp)
                </p>
              </div>
              <button
                type="button"
                className="inline-flex bg-white text-black text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-gray-100 transition-colors"
              >
                Choose File
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf,.mp4,.webm,.mov,.jpg,.jpeg,.png,.webp,video/*,image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleModelUpload(f);
              }}
            />
          </div>

          {uploading && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2">
              {processingVideo ? (
                <div className="flex items-center gap-3 text-sm text-gray-300">
                  <span className="inline-block h-4 w-4 border-2 border-gray-600 border-t-white rounded-full animate-spin" />
                  <span>Processing video for iPhone compatibility… this can take up to a minute.</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Uploading…</span>
                    <span className="text-white font-mono">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-800 rounded-full h-1.5">
                    <div
                      className="bg-white rounded-full h-1.5 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {uploadError && (
            <div className="bg-red-950 border border-red-900 text-red-400 text-sm rounded-xl px-4 py-3">
              {uploadError}
            </div>
          )}
          {uploadSuccess && (
            <div className="bg-emerald-950 border border-emerald-900 text-emerald-400 text-sm rounded-xl px-4 py-3">
              ✓ {uploadSuccess}
            </div>
          )}
        </section>

        {/* ── Align Overlay Section ── */}
        {modelInfo && /\.(mp4|webm|mov)$/i.test(modelInfo.filename) && targetInfo && (
          <section className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Align Overlay</h2>
              <p className="text-xs text-gray-600 mt-1">
                Fine-tune the position, depth, rotation, and scale of the video overlay on the mural.
                Changes are saved globally and applied for all viewers.
              </p>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
              {(() => {
                const t = modelInfo.transform ?? { x: 0, y: 0, z: 0, rotationZ: 0, scale: 1 };
                return (
                  <div className="grid grid-cols-5 gap-2 text-center">
                    {[
                      { label: "X", value: t.x.toFixed(2) },
                      { label: "Y", value: t.y.toFixed(2) },
                      { label: "Z", value: t.z.toFixed(2) },
                      { label: "Rot", value: `${t.rotationZ.toFixed(0)}°` },
                      { label: "Scale", value: `${t.scale.toFixed(2)}×` },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-gray-800 rounded-xl py-2 px-1">
                        <p className="text-xs text-gray-500">{label}</p>
                        <p className="text-sm font-mono text-white mt-0.5">{value}</p>
                      </div>
                    ))}
                  </div>
                );
              })()}
              <button
                onClick={() => setShowAlignment(true)}
                className="w-full bg-white text-black font-semibold py-3 rounded-xl text-sm hover:bg-gray-100 transition-colors"
              >
                Open Alignment Tool
              </button>
            </div>
          </section>
        )}

        {/* ── Share Section ── */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Share the Experience</h2>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3">
            <p className="text-sm text-gray-400">Share this link with visitors or display the QR code at the mural:</p>
            <div className="font-mono text-sm bg-gray-800 rounded-xl px-4 py-3 text-white/80 break-all">
              {typeof window !== "undefined"
                ? window.location.origin + base.replace(/\/$/, "") + "/ar"
                : ""}
            </div>
            <a
              href={base.replace(/\/$/, "") || "/"}
              className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors"
            >
              View QR code on landing page →
            </a>
          </div>
        </section>
      </main>

      {showAlignment && modelInfo && targetInfo && (
        <AlignmentPanel
          modelInfo={modelInfo}
          targetInfo={targetInfo}
          password={storedPassword.current}
          onClose={() => setShowAlignment(false)}
          onSaved={(updated) => {
            setModelInfo(updated);
            setShowAlignment(false);
          }}
          onTransformUpdated={(updated) => {
            setModelInfo(updated);
          }}
        />
      )}
    </div>
  );
}
