import base64
import json
import subprocess
from pathlib import Path

import imageio_ffmpeg
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
AUDIO_MIX = ROOT / "assets" / "full_mix_v5.mp3"
OUT_MP4 = ROOT / "ulis-vibe-intro.mp4"
META_JSON = ROOT / "word_events_v5.json"

EXPORT_FPS = 30
SRC_FPS = 60


def main():
    meta = json.loads(META_JSON.read_text(encoding="utf-8"))
    total_src_frames = int(meta["totalFrames"])
    dur_sec = float(meta["durationSeconds"])
    total_out_frames = int(round(dur_sec * EXPORT_FPS))

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        ffmpeg_exe,
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-framerate",
        str(EXPORT_FPS),
        "-i",
        "-",
        "-i",
        str(AUDIO_MIX),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "veryfast",
        "-crf",
        "19",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        "-shortest",
        str(OUT_MP4),
    ]

    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(headless=True, channel="chrome")
        except Exception:
            browser = p.chromium.launch(headless=True, channel="msedge")
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.goto("http://127.0.0.1:8080/video/index.html?embedded=1&v=20261216_v5", wait_until="networkidle")

        # Wait for fonts, word_events.json & all <img> assets
        page.wait_for_function(
            """async () => {
              await document.fonts.ready;
              return typeof window.__ULIS_RENDER_FRAME__ === 'function';
            }"""
        )
        page.wait_for_timeout(1200)

        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
        try:
            step = SRC_FPS / EXPORT_FPS
            for out_idx in range(total_out_frames):
                src_f = min(total_src_frames - 1, int(round(out_idx * step)))
                data_url = page.evaluate(
                    """(f) => {
                      window.__ULIS_RENDER_FRAME__(f);
                      return document.getElementById('video-canvas').toDataURL('image/jpeg', 0.92);
                    }""",
                    src_f,
                )
                b64_part = data_url.split(",", 1)[1]
                proc.stdin.write(base64.b64decode(b64_part))
                if out_idx % 300 == 0:
                    print(f"Exported frame {out_idx}/{total_out_frames}", flush=True)
        finally:
            proc.stdin.close()
            stderr_out = proc.stderr.read().decode("utf-8", "ignore")
            ret = proc.wait()
            browser.close()
            if ret != 0:
                raise RuntimeError(f"FFmpeg MP4 export failed ({ret}):\n{stderr_out[-1200:]}")

    size_mb = OUT_MP4.stat().st_size / (1024 * 1024)
    print(f"DONE! Wrote {OUT_MP4} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
