import { useEffect, useRef, useState } from "react";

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

declare global {
  interface Window {
    MINDAR?: unknown;
  }
}

export default function ARViewerPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mindarRef = useRef<unknown>(null);
  const animFrameRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [targetInfo, setTargetInfo] = useState<TargetInfo | null>(null);
  const [started, setStarted] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [arError, setArError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [noTarget, setNoTarget] = useState(false);

  const BASE = import.meta.env.BASE_URL || "/";
  const backHref = BASE.replace(/\/$/, "") || "/";

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/model/active`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch(`${API_BASE}/target/active`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]).then(([model, target]) => {
      setModelInfo(model as ModelInfo | null);
      setTargetInfo(target as TargetInfo | null);
    });
  }, []);

  useEffect(() => {
    return () => {
      stopAR();
    };
  }, []);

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
      } catch {
        /* ignore */
      }
      mindarRef.current = null;
    }
  }

  async function startAR() {
    if (!targetInfo) {
      setNoTarget(true);
      return;
    }

    setStarted(true);
    setLoading(true);
    setArError(null);

    try {
      const targetObjectId = targetInfo.objectPath.replace("/objects/", "");
      const targetUrl = `${API_BASE}/storage/objects/${targetObjectId}`;

      const modelUrl = modelInfo
        ? `${API_BASE}/storage/objects/${modelInfo.objectPath.replace("/objects/", "")}?v=${encodeURIComponent(modelInfo.uploadedAt)}`
        : null;

      const { MindARThree } = await import(
        "mind-ar/dist/mindar-image-three.prod.js" as string
      );
      const THREE = await import("three");
      const { GLTFLoader } = await import(
        "three/examples/jsm/loaders/GLTFLoader.js" as string
      );

      if (!containerRef.current) {
        setArError("Container not available");
        setLoading(false);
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
      const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
      dirLight.position.set(1, 2, 1);
      scene.add(dirLight);

      const anchor = mindarThree.addAnchor(0);

      // Packed-alpha H.264: color in the top half, alpha matte in the bottom half.
      // Plays on every browser including iOS Safari (which cannot composite VP9 alpha WebM).
      const isPacked = modelInfo ? /\.packed\.mp4$/i.test(modelInfo.filename) : false;
      const isVideo = modelInfo ? /\.(mp4|webm|mov)$/i.test(modelInfo.filename) : false;
      const isImage = modelInfo ? /\.(jpg|jpeg|png|webp)$/i.test(modelInfo.filename) : false;

      if (modelUrl && isPacked) {
        // ── Packed-alpha video overlay (iOS-compatible transparency) ──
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

        const videoTexture = new THREE.VideoTexture(video);
        videoTexture.minFilter = THREE.LinearFilter;
        videoTexture.magFilter = THREE.LinearFilter;

        // Unpack: sample colour from the top half, alpha from the bottom half.
        // VideoTexture has flipY = true, so v=1 is the image top (colour).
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

        const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);

        video.addEventListener("loadedmetadata", () => {
          if (video.videoWidth && video.videoHeight) {
            // Packed frame is double-height: real content aspect uses half the height.
            const aspect = video.videoWidth / (video.videoHeight / 2);
            plane.geometry.dispose();
            plane.geometry = new THREE.PlaneGeometry(1, 1 / aspect);
          }
        });

        const t = modelInfo?.transform;
        if (t) {
          plane.position.set(t.x, t.y, t.z);
          plane.rotation.z = (t.rotationZ * Math.PI) / 180;
          plane.scale.setScalar(t.scale);
        }

        anchor.onTargetFound = () => {
          setTracking(true);
          video.play().catch(console.error);
        };
        anchor.onTargetLost = () => {
          setTracking(false);
          video.pause();
        };

        anchor.group.add(plane);

        await mindarThree.start();
        setLoading(false);
        return;
      } else if (modelUrl && isVideo) {
        // ── Transparent video overlay ──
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

        // Route through canvas so WebGL gets the full RGBA alpha track
        // (VP9 alpha_mode=1 is not picked up by VideoTexture directly)
        const offscreen = document.createElement("canvas");
        offscreen.width = 2;
        offscreen.height = 2;
        const ctx2d = offscreen.getContext("2d");

        const canvasTexture = new THREE.CanvasTexture(offscreen);
        canvasTexture.colorSpace = THREE.SRGBColorSpace;

        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({
            map: canvasTexture,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );

        video.addEventListener("loadedmetadata", () => {
          if (video.videoWidth && video.videoHeight) {
            offscreen.width = video.videoWidth;
            offscreen.height = video.videoHeight;
            const aspect = video.videoWidth / video.videoHeight;
            plane.geometry.dispose();
            plane.geometry = new THREE.PlaneGeometry(1, 1 / aspect);
          }
        });

        const t = modelInfo?.transform;
        if (t) {
          plane.position.set(t.x, t.y, t.z);
          plane.rotation.z = (t.rotationZ * Math.PI) / 180;
          plane.scale.setScalar(t.scale);
        }

        anchor.onTargetFound = () => {
          setTracking(true);
          video.play().catch(console.error);
        };
        anchor.onTargetLost = () => {
          setTracking(false);
          video.pause();
        };

        anchor.group.add(plane);

        // start() must come first — it resets the animation loop internally
        await mindarThree.start();
        setLoading(false);

        // Set our canvas-blit loop AFTER start() so it isn't overwritten
        renderer.setAnimationLoop(() => {
          if (ctx2d && video.readyState >= 2) {
            ctx2d.clearRect(0, 0, offscreen.width, offscreen.height);
            ctx2d.drawImage(video, 0, 0);
            canvasTexture.needsUpdate = true;
          }
          renderer.render(scene, camera);
        });
        return;
      } else if (modelUrl && isImage) {
        // ── Static image overlay ──
        const { TextureLoader } = THREE;
        const texture = await new Promise<THREE.Texture>((resolve, reject) => {
          new TextureLoader().load(modelUrl, resolve, undefined, reject);
        });
        texture.colorSpace = THREE.SRGBColorSpace;

        const aspect = texture.image.width / texture.image.height;
        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1 / aspect),
          new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );

        const t = modelInfo?.transform;
        if (t) {
          plane.position.set(t.x, t.y, t.z);
          plane.rotation.z = (t.rotationZ * Math.PI) / 180;
          plane.scale.setScalar(t.scale);
        }

        anchor.onTargetFound = () => setTracking(true);
        anchor.onTargetLost = () => setTracking(false);
        anchor.group.add(plane);
      } else if (modelUrl) {
        // ── GLB / GLTF model ──
        anchor.onTargetFound = () => setTracking(true);
        anchor.onTargetLost = () => setTracking(false);

        const loader = new GLTFLoader();
        const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
          loader.load(modelUrl, resolve, undefined, reject);
        });
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 1.0 / maxDim;
        model.scale.setScalar(scale);
        const center = box.getCenter(new THREE.Vector3());
        model.position.sub(center.multiplyScalar(scale));
        anchor.group.add(model);
      } else {
        // ── Fallback purple cube ──
        anchor.onTargetFound = () => setTracking(true);
        anchor.onTargetLost = () => setTracking(false);

        const geo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
        const mat = new THREE.MeshStandardMaterial({ color: 0x7c3aed });
        const cube = new THREE.Mesh(geo, mat);
        anchor.group.add(cube);
      }

      await mindarThree.start();

      setLoading(false);

      renderer.setAnimationLoop(() => {
        renderer.render(scene, camera);
      });
    } catch (err) {
      console.error("AR start error:", err);
      stopAR();
      const message =
        err instanceof Error ? err.message : "Failed to start AR experience";
      if (
        message.includes("camera") ||
        message.includes("Permission") ||
        message.includes("NotAllowed")
      ) {
        setArError("Camera access denied. Please allow camera access and reload.");
      } else {
        setArError(`AR error: ${message}`);
      }
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black overflow-hidden">
      <div
        ref={containerRef}
        className="absolute inset-0"
        style={{ display: started && !arError ? "block" : "none" }}
      />

      {!started && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white px-6 text-center bg-black">
          <div className="space-y-6 max-w-sm">
            <div className="space-y-2">
              <div className="text-5xl">📷</div>
              <h1 className="text-2xl font-bold">AR Mural Viewer</h1>
              {targetInfo ? (
                <p className="text-white/60 text-sm">
                  Point your camera at the mural and watch the 3D animation appear on the wall.
                </p>
              ) : (
                <p className="text-amber-400/80 text-sm">
                  No target image configured. Ask the admin to upload the mural image.
                </p>
              )}
            </div>

            {noTarget && (
              <div className="bg-amber-950 border border-amber-700 text-amber-300 text-sm rounded-xl px-4 py-3">
                A target image must be configured by the admin before the AR experience can start.
              </div>
            )}

            <button
              onClick={startAR}
              disabled={!targetInfo}
              className="w-full bg-white text-black font-semibold py-4 rounded-2xl text-base active:scale-95 transition-transform disabled:opacity-40"
            >
              Start Experience
            </button>
            <a
              href={backHref}
              className="block text-sm text-white/30 hover:text-white/50 transition-colors"
            >
              ← Back to landing page
            </a>
          </div>
        </div>
      )}

      {started && loading && !arError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-20">
          <div className="space-y-4 text-center px-6">
            <div className="w-12 h-12 border-2 border-white/20 border-t-white rounded-full animate-spin mx-auto" />
            <p className="text-white/60 text-sm">Loading AR experience…</p>
          </div>
        </div>
      )}

      {started && arError && (
        <div className="absolute inset-0 flex items-center justify-center px-6 bg-black z-20">
          <div className="bg-black/80 text-white rounded-2xl p-6 max-w-sm text-center space-y-3 border border-red-500/30">
            <div className="text-3xl">⚠️</div>
            <p className="text-sm">{arError}</p>
            <button
              onClick={() => window.location.reload()}
              className="text-sm bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg transition-colors"
            >
              Reload
            </button>
          </div>
        </div>
      )}

      {started && !loading && !arError && (
        <>
          {!tracking && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
              <div className="space-y-4 text-center">
                <div className="relative w-48 h-48 mx-auto">
                  <div className="absolute inset-0 border-2 border-white/30 rounded-lg" />
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-white rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-white rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-white rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-white rounded-br-lg" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-0.5 h-full bg-white/20 absolute animate-pulse" />
                    <div className="w-full h-0.5 bg-white/20 absolute animate-pulse" />
                  </div>
                </div>
                <p className="text-white/70 text-sm font-medium">
                  Point at the mural
                </p>
                <p className="text-white/40 text-xs">
                  Hold steady while scanning…
                </p>
              </div>
            </div>
          )}

          <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-4 z-10">
            <button
              onClick={() => {
                stopAR();
                setStarted(false);
                setTracking(false);
                setLoading(false);
              }}
              className="bg-black/40 backdrop-blur-sm text-white text-sm px-3 py-2 rounded-xl border border-white/10"
            >
              ← Back
            </button>

            {tracking && (
              <div className="bg-emerald-950/80 backdrop-blur-sm text-emerald-400 text-xs px-3 py-2 rounded-xl border border-emerald-800 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Tracking
              </div>
            )}

            {modelInfo && (
              <div className="bg-black/40 backdrop-blur-sm text-white/60 text-xs px-3 py-2 rounded-xl border border-white/10 max-w-[120px] truncate">
                {modelInfo.filename}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
