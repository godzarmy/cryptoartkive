import { useEffect, useRef, useState, useCallback } from "react";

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

interface Props {
  modelInfo: ModelInfo;
  targetInfo: TargetInfo;
  password: string;
  onClose: () => void;
  onSaved: (updated: ModelInfo) => void;
  onTransformUpdated?: (updated: ModelInfo) => void;
}

const DEFAULT_TRANSFORM: ModelTransform = { x: 0, y: 0, z: 0, rotationZ: 0, scale: 1 };

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export default function AlignmentPanel({ modelInfo, targetInfo, password, onClose, onSaved, onTransformUpdated }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mindarRef = useRef<unknown>(null);
  const planeRef = useRef<{ position: { set: (x: number, y: number, z: number) => void }; rotation: { z: number }; scale: { setScalar: (s: number) => void } } | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [arStarted, setArStarted] = useState(false);
  const [arLoading, setArLoading] = useState(false);
  const [arError, setArError] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);

  const initialTransform = modelInfo.transform ?? DEFAULT_TRANSFORM;
  const [transform, setTransform] = useState<ModelTransform>({ ...initialTransform });

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const applyTransformToPlane = useCallback((t: ModelTransform) => {
    const plane = planeRef.current;
    if (!plane) return;
    plane.position.set(t.x, t.y, t.z);
    plane.rotation.z = (t.rotationZ * Math.PI) / 180;
    plane.scale.setScalar(t.scale);
  }, []);

  useEffect(() => {
    applyTransformToPlane(transform);
  }, [transform, applyTransformToPlane]);

  function stopAR() {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.src = "";
      videoRef.current = null;
    }
    if (mindarRef.current) {
      try {
        const m = mindarRef.current as {
          stop: () => void;
          renderer?: { setAnimationLoop: (fn: null) => void; dispose: () => void };
        };
        m.renderer?.setAnimationLoop(null);
        m.stop();
        m.renderer?.dispose();
      } catch { /* ignore */ }
      mindarRef.current = null;
    }
    planeRef.current = null;
  }

  useEffect(() => {
    return () => { stopAR(); };
  }, []);

  async function startAR() {
    setArLoading(true);
    setArError(null);
    setArStarted(true);

    try {
      const targetObjectId = targetInfo.objectPath.replace("/objects/", "");
      const targetUrl = `${API_BASE}/storage/objects/${targetObjectId}`;
      const modelUrl = `${API_BASE}/storage/objects/${modelInfo.objectPath.replace("/objects/", "")}`;

      const { MindARThree } = await import("mind-ar/dist/mindar-image-three.prod.js" as string);
      const THREE = await import("three");

      if (!containerRef.current) {
        setArError("Container not available");
        setArLoading(false);
        return;
      }

      const mindarThree = new MindARThree({
        container: containerRef.current,
        imageTargetSrc: targetUrl,
        maxTrack: 1,
        uiLoading: "no",
        uiScanning: "no",
        uiError: "no",
      });

      mindarRef.current = mindarThree;
      const { renderer, scene, camera } = mindarThree;

      const light = new THREE.HemisphereLight(0xffffff, 0x444444, 2.0);
      scene.add(light);

      const anchor = mindarThree.addAnchor(0);

      // Packed-alpha H.264 (.packed.mp4) is the canonical format — it renders
      // the same way visitors see it, with transparency that works on iOS Safari.
      const isPacked = /\.packed\.mp4$/i.test(modelInfo.filename);

      const video = document.createElement("video");
      video.src = modelUrl;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.crossOrigin = "anonymous";
      video.preload = "auto";
      videoRef.current = video;

      let plane: THREE.Mesh;
      let offscreen: HTMLCanvasElement | null = null;
      let ctx2d: CanvasRenderingContext2D | null = null;
      let canvasTexture: THREE.CanvasTexture | null = null;

      if (isPacked) {
        const videoTexture = new THREE.VideoTexture(video);
        videoTexture.minFilter = THREE.LinearFilter;
        videoTexture.magFilter = THREE.LinearFilter;

        const material = new THREE.ShaderMaterial({
          uniforms: { map: { value: videoTexture } },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            precision highp float;
            uniform sampler2D map;
            varying vec2 vUv;
            void main() {
              vec2 colorUv = vec2(vUv.x, vUv.y * 0.5 + 0.5);
              vec2 alphaUv = vec2(vUv.x, vUv.y * 0.5);
              vec3 color = texture2D(map, colorUv).rgb;
              float alpha = texture2D(map, alphaUv).r;
              gl_FragColor = vec4(color, alpha);
            }
          `,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.NormalBlending,
        });

        plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);

        video.addEventListener("loadedmetadata", () => {
          if (video.videoWidth && video.videoHeight) {
            const aspect = video.videoWidth / (video.videoHeight / 2);
            plane.geometry.dispose();
            plane.geometry = new THREE.PlaneGeometry(1, 1 / aspect);
          }
        });
      } else {
        // Legacy canvas-blit path for non-packed videos (e.g. WebM alpha on Chrome)
        offscreen = document.createElement("canvas");
        offscreen.width = 2;
        offscreen.height = 2;
        ctx2d = offscreen.getContext("2d");

        canvasTexture = new THREE.CanvasTexture(offscreen);
        canvasTexture.colorSpace = THREE.SRGBColorSpace;

        plane = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({
            map: canvasTexture,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );

        video.addEventListener("loadedmetadata", () => {
          if (offscreen && video.videoWidth && video.videoHeight) {
            offscreen.width = video.videoWidth;
            offscreen.height = video.videoHeight;
            const aspect = video.videoWidth / video.videoHeight;
            plane.geometry.dispose();
            plane.geometry = new THREE.PlaneGeometry(1, 1 / aspect);
          }
        });
      }

      planeRef.current = plane as unknown as typeof planeRef.current;

      applyTransformToPlane(transform);

      anchor.onTargetFound = () => {
        setTracking(true);
        video.play().catch(console.error);
      };
      anchor.onTargetLost = () => {
        setTracking(false);
        video.pause();
      };

      anchor.group.add(plane);

      // start() resets the animation loop internally — set our loop after
      await mindarThree.start();
      setArLoading(false);

      // Packed videos use VideoTexture, which updates on MindAR's own render
      // loop. Only the legacy canvas-blit path needs a custom loop.
      if (!isPacked) {
        renderer.setAnimationLoop(() => {
          if (ctx2d && offscreen && canvasTexture && video.readyState >= 2) {
            ctx2d.clearRect(0, 0, offscreen.width, offscreen.height);
            ctx2d.drawImage(video, 0, 0);
            canvasTexture.needsUpdate = true;
          }
          renderer.render(scene, camera);
        });
      }
    } catch (err) {
      console.error("Alignment AR error:", err);
      const msg = err instanceof Error ? err.message : "Failed to start AR";
      if (msg.includes("camera") || msg.includes("Permission") || msg.includes("NotAllowed")) {
        setArError("Camera access denied. Please allow camera access and try again.");
      } else {
        setArError(`AR error: ${msg}`);
      }
      setArLoading(false);
    }
  }

  function handleSlider(field: keyof ModelTransform, value: number) {
    setTransform((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSave() {
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      const res = await fetch(`${API_BASE}/model/transform`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${password}`,
        },
        body: JSON.stringify(transform),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" })) as { error?: string };
        throw new Error(err.error ?? "Failed to save");
      }
      const updated = await res.json() as ModelInfo;
      setSaveSuccess("Alignment saved.");
      onSaved(updated);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      const res = await fetch(`${API_BASE}/model/transform`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${password}`,
        },
        body: JSON.stringify(DEFAULT_TRANSFORM),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" })) as { error?: string };
        throw new Error(err.error ?? "Failed to reset");
      }
      const updated = await res.json() as ModelInfo;
      setTransform({ ...DEFAULT_TRANSFORM });
      setSaveSuccess("Reset to default. Adjust further or Save to close.");
      onTransformUpdated?.(updated);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setSaving(false);
    }
  }

  const sliders: { label: string; field: keyof ModelTransform; min: number; max: number; step: number; unit?: string }[] = [
    { label: "X Position", field: "x", min: -1, max: 1, step: 0.01 },
    { label: "Y Position", field: "y", min: -1, max: 1, step: 0.01 },
    { label: "Z Depth", field: "z", min: -0.5, max: 0.5, step: 0.01 },
    { label: "Rotation", field: "rotationZ", min: -180, max: 180, step: 1, unit: "°" },
    { label: "Scale", field: "scale", min: 0.1, max: 3, step: 0.01, unit: "×" },
  ];

  if (!arStarted) {
    return (
      <div className="fixed inset-0 z-50 bg-gray-950 flex flex-col">
        <header className="border-b border-gray-800 px-4 py-3 flex items-center justify-between">
          <h2 className="font-semibold text-white text-sm">Align Overlay</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-sm transition-colors">
            ✕ Cancel
          </button>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center space-y-6">
          <div className="space-y-2">
            <div className="text-4xl">🎯</div>
            <h3 className="text-white font-semibold">Live Alignment Mode</h3>
            <p className="text-gray-400 text-sm max-w-xs">
              Point your camera at the mural. The video overlay will appear and you can
              position it precisely using the controls below.
            </p>
          </div>
          <button
            onClick={startAR}
            className="bg-white text-black font-semibold px-6 py-3 rounded-xl text-sm hover:bg-gray-100 transition-colors"
          >
            Open Camera
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black overflow-hidden flex flex-col">
      <div
        ref={containerRef}
        className="flex-1"
        style={{ display: !arError ? "block" : "none", position: "relative" }}
      />

      {arLoading && !arError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black z-20">
          <div className="text-center space-y-3">
            <div className="w-10 h-10 border-2 border-white/20 border-t-white rounded-full animate-spin mx-auto" />
            <p className="text-white/60 text-sm">Loading AR…</p>
          </div>
        </div>
      )}

      {arError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black z-20 px-6">
          <div className="text-center space-y-3">
            <div className="text-3xl">⚠️</div>
            <p className="text-white text-sm">{arError}</p>
            <button onClick={onClose} className="text-sm bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg">
              Close
            </button>
          </div>
        </div>
      )}

      {!arLoading && !arError && !tracking && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="text-center space-y-3">
            <div className="relative w-40 h-40 mx-auto">
              <div className="absolute inset-0 border-2 border-white/30 rounded-lg" />
              <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-white rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-white rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-white rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-white rounded-br-lg" />
            </div>
            <p className="text-white/70 text-sm">Point at the mural</p>
          </div>
        </div>
      )}

      {tracking && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="bg-emerald-950/90 backdrop-blur-sm text-emerald-400 text-xs px-3 py-1.5 rounded-full border border-emerald-800 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Tracking
          </div>
        </div>
      )}

      <div className="absolute top-3 left-3 z-20">
        <button
          onClick={() => { stopAR(); onClose(); }}
          className="bg-black/50 backdrop-blur-sm text-white text-xs px-3 py-2 rounded-xl border border-white/10"
        >
          ✕ Cancel
        </button>
      </div>

      <div className="bg-gray-950/95 backdrop-blur-sm border-t border-gray-800 z-20 px-4 pt-3 pb-4 space-y-3">
        <div className="space-y-2.5">
          {sliders.map(({ label, field, min, max, step, unit }) => (
            <div key={field} className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-16 shrink-0">{label}</span>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={transform[field]}
                onChange={(e) => handleSlider(field, clamp(parseFloat(e.target.value), min, max))}
                className="flex-1 h-1 accent-white cursor-pointer"
              />
              <span className="text-xs text-white font-mono w-14 text-right shrink-0">
                {transform[field].toFixed(field === "rotationZ" ? 0 : 2)}{unit ?? ""}
              </span>
            </div>
          ))}
        </div>

        {saveError && (
          <p className="text-xs text-red-400">{saveError}</p>
        )}
        {saveSuccess && (
          <p className="text-xs text-emerald-400">{saveSuccess}</p>
        )}

        <div className="flex gap-2 pt-1">
          <button
            onClick={handleReset}
            className="flex-1 bg-gray-800 hover:bg-gray-700 text-white text-sm font-medium py-2.5 rounded-xl transition-colors"
          >
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-2 flex-grow-[2] bg-white text-black text-sm font-semibold py-2.5 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save Alignment"}
          </button>
        </div>
      </div>
    </div>
  );
}
