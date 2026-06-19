import { spawn } from "child_process";
import { mkdtemp, rm, readFile } from "fs/promises";
import * as os from "os";
import * as path from "path";
import { ObjectStorageService } from "./objectStorage";

const FFMPEG_TIMEOUT_MS = 120_000;
const VIDEO_EXTENSIONS = [".webm", ".mp4", ".mov"];

export interface PackedResult {
  objectPath: string;
  filename: string;
}

export function isPackedFilename(filename: string): boolean {
  return /\.packed\.mp4$/i.test(filename);
}

export function isConvertibleVideo(filename: string): boolean {
  if (isPackedFilename(filename)) return false;
  return VIDEO_EXTENSIONS.includes(path.extname(filename).toLowerCase());
}

function runFfmpeg(args: string[], timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      reject(new Error("ffmpeg timed out"));
    }, timeoutMs);
    proc.stderr.on("data", (d: Buffer) => {
      stderr += d.toString();
      if (stderr.length > 8000) stderr = stderr.slice(-8000);
    });
    proc.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-500)}`));
    });
  });
}

/**
 * Convert a transparent video (VP9/alpha WebM, etc.) into a "packed-alpha" H.264
 * MP4: the colour frame is stacked on top of its alpha matte. This plays on every
 * browser — including iOS Safari, which cannot composite VP9 alpha WebM — and the
 * AR viewer unpacks it with a shader.
 *
 * The default ffmpeg VP9 decoder drops the alpha channel; forcing `-c:v libvpx-vp9`
 * decodes it as yuva420p so the matte can be extracted.
 */
export async function convertToPackedAlpha(
  svc: ObjectStorageService,
  sourceObjectPath: string,
  sourceFilename: string,
): Promise<PackedResult> {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "armural-"));
  const ext = path.extname(sourceFilename) || ".webm";
  const inputPath = path.join(tmp, `input${ext}`);
  const outputPath = path.join(tmp, "packed.mp4");

  try {
    const file = await svc.getObjectEntityFile(sourceObjectPath);
    await file.download({ destination: inputPath });

    // ffmpeg's default VP9 decoder silently drops the alpha plane; forcing the
    // libvpx-vp9 decoder is required to read WebM alpha as yuva420p. Other
    // containers (H.264 MP4/MOV) must use their native decoder — forcing
    // libvpx-vp9 on them fails. The yuva420p filter adds an opaque matte when
    // the source has no alpha, so non-transparent uploads still pack correctly.
    const decoderArgs = ext.toLowerCase() === ".webm" ? ["-c:v", "libvpx-vp9"] : [];

    await runFfmpeg(
      [
        "-y",
        ...decoderArgs,
        "-i", inputPath,
        "-filter_complex",
        // Scale each half to at most 1280×720 (landscape) before stacking.
        // Without capping height, a portrait source (e.g. 1080×1920) produces a
        // 1280×2276 frame which vstack doubles to 1280×4552 — exceeding the
        // 4096 px WebGL texture limit on older iOS devices and rendering as a
        // black rectangle with no transparency.
        "[0:v]format=yuva420p,split=2[c][a];" +
          "[c]format=yuv420p,scale=min(iw\\,1280):min(ih\\,720):force_original_aspect_ratio=decrease[color];" +
          "[a]extractplanes=a,format=yuv420p,scale=min(iw\\,1280):min(ih\\,720):force_original_aspect_ratio=decrease[alpha];" +
          "[color][alpha]vstack=inputs=2[out]",
        "-map", "[out]",
        "-an",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-profile:v", "high",
        "-pix_fmt", "yuv420p",
        "-crf", "23",
        "-movflags", "+faststart",
        outputPath,
      ],
      FFMPEG_TIMEOUT_MS,
    );

    const baseName = sourceFilename.replace(/\.[^/.]+$/, "");
    const packedFilename = `${baseName}.packed.mp4`;
    const uploadURL = await svc.getObjectEntityUploadURL(packedFilename);
    const data = await readFile(outputPath);

    const putRes = await fetch(uploadURL, {
      method: "PUT",
      headers: { "Content-Type": "video/mp4" },
      body: data,
    });
    if (!putRes.ok) {
      throw new Error(`Failed to upload packed video: ${putRes.status}`);
    }

    const objectPath = svc.normalizeObjectEntityPath(uploadURL);
    return { objectPath, filename: packedFilename };
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
}
