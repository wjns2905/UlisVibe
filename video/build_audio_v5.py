import json
import math
import subprocess
from pathlib import Path

import imageio_ffmpeg
import numpy as np

FPS = 60
SAMPLE_RATE = 44100
ROOT_DIR = Path(__file__).resolve().parent
ASSETS_DIR = ROOT_DIR / "assets"
SEGMENTS_DIR = ASSETS_DIR / "segments_v5"

SEGMENTS = [
    {
        "id": "v5_beat_0_home",
        "scene": 0,
        "title": "01. Trang chủ & Lối tắt",
        "text": "Chào mừng bạn đến với hướng dẫn sử dụng iu-líts Vibe. Ngay tại Trang chủ, bạn có thể dùng thanh tìm kiếm nhanh phía trên, hoặc chọn trực tiếp các lối tắt chuyên mục để mở tính năng mình cần.",
        "display_words": [
            "Hướng", "dẫn", "nhanh", "ULIS", "Vibe:",
            "tại", "Trang", "chủ,", "dùng", "thanh", "tìm", "kiếm", "nhanh",
            "hoặc", "bấm", "lối", "tắt", "để", "vào", "chuyên", "mục."
        ],
        "pad_before_ms": 280,
        "pad_after_ms": 240,
        "sfx": [("chime_open", 80), ("click", 9800)],
    },
    {
        "id": "v5_beat_1_events",
        "scene": 1,
        "title": "02. Sự kiện • Lọc & QR 1 chạm",
        "text": "Tại tab Sự kiện, gõ từ khóa để tìm trong hơn hai trăm hai mươi hoạt động thật, lọc nhanh theo tháng hoặc chuẩn A1, A2, A3. Bấm vào thẻ sự kiện để xem chi tiết, lưu lịch hoặc lấy mã QR giữ chỗ một chạm.",
        "display_words": [
            "Tab", "Sự", "kiện:", "gõ", "từ", "khóa", "tìm", "trong", "220+", "sự", "kiện,",
            "lọc", "theo", "tháng", "hoặc", "A1–A3,", "xem", "chi", "tiết,", "lưu", "lịch", "&", "lấy", "QR."
        ],
        "pad_before_ms": 200,
        "pad_after_ms": 260,
        "sfx": [("whoosh", 30), ("typing", 2600), ("click", 7900), ("click", 10400)],
    },
    {
        "id": "v5_beat_2_clubs",
        "scene": 2,
        "title": "03. Danh bạ 23 CLB",
        "text": "Chuyển sang tab Câu lạc bộ để duyệt hai mươi ba câu lạc bộ chính thức theo ba nhóm Học thuật, Năng khiếu và Tình nguyện. Bấm vào thẻ bất kỳ để xem fanpage và gửi đơn ứng tuyển.",
        "display_words": [
            "Tab", "CLB:", "duyệt", "23", "câu", "lạc", "bộ", "theo", "3", "nhóm",
            "Học", "thuật,", "Năng", "khiếu,", "Tình", "nguyện", "và", "mở", "đơn", "ứng", "tuyển."
        ],
        "pad_before_ms": 200,
        "pad_after_ms": 260,
        "sfx": [("whoosh", 30), ("click", 4300), ("click", 7600)],
    },
    {
        "id": "v5_beat_3_cert",
        "scene": 3,
        "title": "04. Cert Hub & Mô phỏng ĐRL",
        "text": "Cuối cùng, vào tab Cert Hub để tra cứu tiêu chí A1, A2, A3, lọc nhanh sự kiện cộng điểm, hoặc tích chọn ngay bảng mô phỏng Điểm rèn luyện để dự phóng mục tiêu Sinh viên năm Tốt cùng iu-líts Vibe.",
        "display_words": [
            "Tab", "Cert", "Hub:", "tra", "cứu", "A1–A3,", "xem", "sự", "kiện", "tương", "ứng,",
            "tích", "chọn", "bảng", "mô", "phỏng", "ĐRL", "đạt", "Sinh", "viên", "5", "Tốt."
        ],
        "pad_before_ms": 200,
        "pad_after_ms": 950,
        "sfx": [("whoosh", 30), ("click", 4600), ("click", 7800), ("click", 9300), ("chime_end", 12100)],
    },
]


def run_ffmpeg(args: list[str]):
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    res = subprocess.run([exe, "-y", *args], capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg error: {res.stderr}")


def decode_audio_to_float(path: Path) -> np.ndarray:
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        exe, "-i", str(path), "-f", "f32le", "-acodec", "pcm_f32le",
        "-ac", "1", "-ar", str(SAMPLE_RATE), "-v", "quiet", "-"
    ]
    res = subprocess.run(cmd, capture_output=True)
    if res.returncode != 0:
        raise RuntimeError(f"Decode failed for {path}")
    return np.frombuffer(res.stdout, dtype=np.float32).copy()


def build_chill_pop_bgm(total_samples: int) -> np.ndarray:
    """Modern Chill-Pop 124 BPM groove inspired by Sample.mp4 (warm sub-bass, Rhodes chords, crisp hi-hat/clap)."""
    bpm = 124.0
    beat_s = 60.0 / bpm
    eighth_s = beat_s / 2.0

    left = np.zeros(total_samples, dtype=np.float32)
    right = np.zeros(total_samples, dtype=np.float32)

    chords = [
        (73.42,  [146.83, 220.00, 261.63, 329.63]),  # Dm9
        (98.00,  [196.00, 246.94, 293.66, 349.23]),  # G13
        (65.41,  [130.81, 196.00, 246.94, 329.63]),  # Cmaj7
        (110.00, [220.00, 261.63, 329.63, 392.00]),  # Am7
    ]

    def add_stereo(start_idx: int, sig: np.ndarray, pan: float = 0.0, gain: float = 1.0):
        end = min(total_samples, start_idx + len(sig))
        if start_idx >= total_samples or end <= start_idx:
            return
        chunk = sig[: end - start_idx] * gain
        left[start_idx:end] += chunk * math.sqrt(0.5 * (1.0 - pan))
        right[start_idx:end] += chunk * math.sqrt(0.5 * (1.0 + pan))

    def rhodes_stab(freq: float, dur: float = 0.62) -> np.ndarray:
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        env = np.exp(-t * 4.6) * (1.0 - np.exp(-t * 220.0))
        sig = (
            0.70 * np.sin(2 * np.pi * freq * t)
            + 0.25 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 9.0)
            + 0.07 * np.sin(2 * np.pi * freq * 3.0 * t) * np.exp(-t * 24.0)
        )
        return (sig * env).astype(np.float32)

    def warm_sub(freq: float, dur: float = 0.42) -> np.ndarray:
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        env = np.exp(-t * 5.2) * (1.0 - np.exp(-t * 180.0))
        return ((0.90 * np.sin(2 * np.pi * freq * t) + 0.14 * np.sin(2 * np.pi * freq * 2.0 * t)) * env).astype(np.float32)

    def punch_kick() -> np.ndarray:
        n = int(0.16 * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        f_sw = 46.0 + 105.0 * np.exp(-t * 46.0)
        phase = 2.0 * np.pi * np.cumsum(f_sw) / SAMPLE_RATE
        return (np.sin(phase) * np.exp(-t * 17.0) * (1.0 - np.exp(-t * 450.0))).astype(np.float32)

    rng = np.random.default_rng(109)

    def soft_clap() -> np.ndarray:
        n = int(0.09 * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        bp = noise - np.convolve(noise, np.ones(14, dtype=np.float32) / 14.0, mode="same")
        return (bp * np.exp(-t * 36.0) * 0.22).astype(np.float32)

    def hat_tick(accent: bool = False) -> np.ndarray:
        n = int((0.055 if accent else 0.03) * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        hp = noise - np.convolve(noise, np.ones(6, dtype=np.float32) / 6.0, mode="same")
        return (hp * np.exp(-t * (55.0 if accent else 110.0)) * (0.20 if accent else 0.11)).astype(np.float32)

    kick_w = punch_kick()
    clap_w = soft_clap()
    hat_a = hat_tick(True)
    hat_b = hat_tick(False)

    bars = int(math.ceil((total_samples / SAMPLE_RATE) / (beat_s * 4.0))) + 1
    for bar in range(bars):
        bt0 = bar * beat_s * 4.0
        bass_hz, notes = chords[bar % len(chords)]
        for b in range(4):
            bs = int((bt0 + b * beat_s) * SAMPLE_RATE)
            if bs >= total_samples:
                break
            if b in (0, 2):
                add_stereo(bs, kick_w, 0.0, 0.25)
                add_stereo(bs, warm_sub(bass_hz, 0.42), 0.0, 0.22)
            if b in (1, 3):
                add_stereo(bs, clap_w, 0.08 if b == 1 else -0.08, 0.40)
            if b == 0:
                for i, nhz in enumerate(notes):
                    add_stereo(bs, rhodes_stab(nhz, 0.92), -0.35 + i * 0.23, 0.07)
            if b == 2:
                add_stereo(int((bt0 + 1.5 * beat_s) * SAMPLE_RATE), warm_sub(bass_hz * 1.5, 0.26), 0.0, 0.14)
                for i, nhz in enumerate(notes[:3]):
                    add_stereo(int((bt0 + 2.5 * beat_s) * SAMPLE_RATE), rhodes_stab(nhz, 0.45), -0.25 + i * 0.25, 0.05)

        for eighth in range(8):
            es = int((bt0 + eighth * eighth_s) * SAMPLE_RATE)
            if es >= total_samples:
                break
            add_stereo(es, hat_a if eighth % 2 == 1 else hat_b, 0.22 if eighth % 2 else -0.22, 0.22)

    mix = np.tanh(np.stack([left, right], axis=1) * 1.15) * 0.62
    return mix


def synth_sfx(kind: str) -> np.ndarray:
    if kind == "click":
        n = int(0.065 * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        return (np.sin(2 * np.pi * (1050 + 480 * np.exp(-t * 95)) * t) * np.exp(-t * 88) * 0.42).astype(np.float32)
    if kind == "typing":
        # 8 snappy mechanical keystrokes across 1.1s for "Hackathon"
        n = int(1.15 * SAMPLE_RATE)
        out = np.zeros(n, dtype=np.float32)
        for k in range(8):
            idx = int(k * 0.13 * SAMPLE_RATE)
            kl = int(0.035 * SAMPLE_RATE)
            tk = np.arange(kl, dtype=np.float32) / SAMPLE_RATE
            freq = 1400 + (k % 3) * 190
            tap = np.sin(2 * np.pi * freq * tk) * np.exp(-tk * 140) * 0.30
            if idx + kl < n:
                out[idx : idx + kl] += tap
        return out
    if kind == "whoosh":
        dur = 0.28
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = np.random.default_rng(19).normal(0, 1, n).astype(np.float32)
        smooth = np.convolve(noise, np.ones(18, dtype=np.float32) / 18.0, mode="same")
        env = np.sin(np.pi * t / dur) ** 1.5
        return (smooth * env * 0.34).astype(np.float32)
    if kind in ("chime_open", "chime_end"):
        n = int(0.80 * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freqs = [523.25, 659.25, 783.99, 1046.5] if kind == "chime_end" else [523.25, 783.99]
        sig = np.zeros(n, dtype=np.float32)
        for i, f in enumerate(freqs):
            td = np.maximum(0.0, t - i * 0.06)
            sig += (t >= i * 0.06) * np.sin(2 * np.pi * f * td) * np.exp(-td * 7.0) * 0.17
        return sig.astype(np.float32)
    return np.zeros(100, dtype=np.float32)


def write_wav_stereo(path: Path, data: np.ndarray):
    import wave
    pcm = (np.clip(data, -0.98, 0.98) * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())


def main():
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    SEGMENTS_DIR.mkdir(parents=True, exist_ok=True)

    raw_results = []
    for seg in SEGMENTS:
        txt_path = SEGMENTS_DIR / f"{seg['id']}.txt"
        mp3_path = SEGMENTS_DIR / f"{seg['id']}.mp3"
        txt_path.write_text(seg["text"], encoding="utf-8")

        for attempt in range(4):
            subprocess.run(
                ["uvx", "edge-tts", "--voice", "vi-VN-HoaiMyNeural", "--rate=+10%", "-f", str(txt_path), "--write-media", str(mp3_path)],
                capture_output=True,
            )
            if mp3_path.exists() and mp3_path.stat().st_size > 4000:
                break
        if not (mp3_path.exists() and mp3_path.stat().st_size > 4000):
            subprocess.run(
                ["uvx", "edge-tts", "--voice", "vi-VN-HoaiMyNeural", "-f", str(txt_path), "--write-media", str(mp3_path)],
                check=True,
            )

        samples = decode_audio_to_float(mp3_path)
        dur_ms = (len(samples) / SAMPLE_RATE) * 1000.0
        raw_results.append((seg, samples, dur_ms))
        print(f"{seg['id']}: {dur_ms:.0f} ms", flush=True)

    voice_chunks = []
    sfx_events = []
    word_events = []
    scenes_meta = []
    cursor_ms = 0.0

    for seg, samples, dur_ms in raw_results:
        pb = seg["pad_before_ms"]
        pa = seg["pad_after_ms"]
        seg_start = cursor_ms
        voice_start = cursor_ms + pb
        seg_end = voice_start + dur_ms + pa

        voice_chunks.append(np.zeros(int(pb / 1000.0 * SAMPLE_RATE), dtype=np.float32))
        voice_chunks.append(samples)
        voice_chunks.append(np.zeros(int(pa / 1000.0 * SAMPLE_RATE), dtype=np.float32))

        for sx_kind, sx_off in seg["sfx"]:
            sfx_events.append({"kind": sx_kind, "at_ms": min(seg_end - 120.0, seg_start + sx_off)})

        n_words = len(seg["display_words"])
        span = max(300.0, dur_ms * 0.96)
        w_step = span / max(1, n_words)
        for wi, w in enumerate(seg["display_words"]):
            ws = voice_start + wi * w_step
            we = ws + w_step * 0.95
            word_events.append({
                "word": w,
                "scene": seg["scene"],
                "startMs": round(ws, 1),
                "endMs": round(we, 1),
                "startFrame": int(round(ws / 1000.0 * FPS)),
                "endFrame": int(round(we / 1000.0 * FPS)),
            })

        scenes_meta.append({
            "id": f"scene_0{seg['scene']}",
            "sceneIndex": seg["scene"],
            "title": seg["title"],
            "startFrame": int(round(seg_start / 1000.0 * FPS)),
            "endFrame": int(round(seg_end / 1000.0 * FPS)),
            "startMs": round(seg_start, 1),
            "endMs": round(seg_end, 1),
        })
        cursor_ms = seg_end

    voice_mono = np.concatenate(voice_chunks)
    total_samples = len(voice_mono)
    total_sec = total_samples / SAMPLE_RATE
    total_frames = int(math.ceil(total_sec * FPS))
    scenes_meta[-1]["endFrame"] = total_frames
    scenes_meta[-1]["endMs"] = round(total_sec * 1000.0, 1)

    bgm_stereo = build_chill_pop_bgm(total_samples)
    win = int(0.18 * SAMPLE_RATE)
    v_env = np.convolve(np.abs(voice_mono), np.ones(win, dtype=np.float32) / win, mode="same")
    duck = 0.72 - 0.44 * np.clip(v_env * 28.0, 0.0, 1.0)
    mix = bgm_stereo * duck[:, None]

    v_norm = voice_mono / max(0.95, float(np.max(np.abs(voice_mono)))) * 0.92
    mix[:, 0] += v_norm
    mix[:, 1] += v_norm

    for sx in sfx_events:
        w = synth_sfx(sx["kind"])
        i0 = max(0, int(sx["at_ms"] / 1000.0 * SAMPLE_RATE))
        i1 = min(total_samples, i0 + len(w))
        if i0 < total_samples and i1 > i0:
            mix[i0:i1, 0] += w[: i1 - i0] * 0.45
            mix[i0:i1, 1] += w[: i1 - i0] * 0.45

    mix = np.tanh(mix * 1.05) * 0.94
    wav_tmp = ASSETS_DIR / "full_mix_v5_tmp.wav"
    out_mp3 = ASSETS_DIR / "full_mix_v5.mp3"
    write_wav_stereo(wav_tmp, mix)
    run_ffmpeg(["-i", str(wav_tmp), "-b:a", "192k", str(out_mp3)])
    wav_tmp.unlink(missing_ok=True)

    payload = {
        "fps": FPS,
        "durationSeconds": round(total_sec, 3),
        "totalFrames": total_frames,
        "voice": "vi-VN-HoaiMyNeural (ULIS phát âm iu-líts)",
        "bgmStyle": "Chill-Pop Groove 124 BPM (inspired by Sample.mp4)",
        "scenes": scenes_meta,
        "words": word_events,
    }
    (ROOT_DIR / "word_events_v5.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"\nREADY v5! Duration: {total_sec:.2f}s ({total_frames} frames @ {FPS}fps)")
    for s in scenes_meta:
        print(f"  Scene {s['sceneIndex']}: {s['title']} -> {s['startFrame']}..{s['endFrame']}")


if __name__ == "__main__":
    main()
