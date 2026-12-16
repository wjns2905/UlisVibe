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
SEGMENTS_DIR = ASSETS_DIR / "segments_v4"

SEGMENTS = [
    {
        "id": "beat_0_intro",
        "scene": 0,
        "title": "01. Toàn cảnh & Khảo sát 105 SV",
        "text": "Một nơi duy nhất để sống trọn nhịp ngoại khóa tại iu-líts. Khảo sát một trăm linh năm sinh viên cho thấy hơn bảy mươi mốt phần trăm từng bỏ lỡ sự kiện vì bài trôi trên Facebook, và gần sáu mươi sáu phần trăm chưa tìm được câu lạc bộ phù hợp.",
        "display_words": [
            "Một", "nơi", "duy", "nhất", "cho", "nhịp", "ngoại", "khóa", "ULIS.",
            "Khảo", "sát", "105", "SV:", "71,5%", "từng", "lỡ", "sự", "kiện", "trôi", "bài,",
            "65,7%", "chưa", "tìm", "thấy", "CLB", "phù", "hợp."
        ],
        "pad_before_ms": 400,
        "pad_after_ms": 280,
        "sfx": ("chime_open", 120),
    },
    {
        "id": "beat_1_events",
        "scene": 1,
        "title": "02. Ticketbox 15 Sự kiện ULIS thật",
        "text": "Từ nỗi trăn trở đó, iu-líts Vibe tổng hợp mười lăm sự kiện thực tế từ cổng trường học và Đoàn Hội, như Chào Ngoại ngữ, Hackathon, Nhật Bản Day, đến Job Fair, ngay trên bảng tin Ticketbox trực quan kèm link nguồn gốc và mã QR giữ chỗ một chạm.",
        "display_words": [
            "ULIS", "Vibe", "tổng", "hợp", "15", "sự", "kiện", "thực", "tế", "từ", "cổng", "trường:",
            "Chào", "Ngoại", "Ngữ,", "Hackathon,", "Job", "Fair", "trên", "giao", "diện", "Ticketbox",
            "kèm", "nguồn", "gốc", "&", "QR", "1", "chạm."
        ],
        "pad_before_ms": 220,
        "pad_after_ms": 280,
        "sfx": ("swoosh", 40),
    },
    {
        "id": "beat_2_clubs",
        "scene": 2,
        "title": "03. Danh bạ 50+ CLB & Đánh giá",
        "text": "Khám phá danh bạ hơn năm mươi câu lạc bộ phân nhóm học thuật, nghệ thuật, tình nguyện rõ ràng, cùng video hoạt động và đánh giá thật từ sinh viên Ngoại ngữ.",
        "display_words": [
            "Danh", "bạ", "50+", "câu", "lạc", "bộ", "chia", "nhóm", "rõ", "ràng,",
            "kèm", "video", "hoạt", "động", "và", "đánh", "giá", "thật", "từ", "sinh", "viên", "ULIS."
        ],
        "pad_before_ms": 200,
        "pad_after_ms": 260,
        "sfx": ("click", 50),
    },
    {
        "id": "beat_3_cert",
        "scene": 3,
        "title": "04. Cert Hub A1-A2-A3 & ĐRL",
        "text": "Đồng bộ minh chứng điểm rèn luyện theo chuẩn Cert A1, A2, A3 và bộ mô phỏng điểm rèn luyện giúp bạn chủ động chinh phục Sinh viên 5 Tốt.",
        "display_words": [
            "Chuẩn", "hóa", "minh", "chứng", "Cert", "A1", "•", "A2", "•", "A3",
            "và", "mô", "phỏng", "Điểm", "rèn", "luyện", "chinh", "phục", "Sinh", "viên", "5", "Tốt."
        ],
        "pad_before_ms": 200,
        "pad_after_ms": 280,
        "sfx": ("swoosh", 40),
    },
    {
        "id": "beat_4_finale",
        "scene": 4,
        "title": "05. Nhóm 109 • Lớp FLF1007",
        "text": "iu-líts Vibe, đừng để thanh xuân ngoại khóa trôi qua tầm tay. Thực hiện bởi Nhóm một trăm linh chín, lớp ép eo ép một không không bảy.",
        "display_words": [
            "ULIS", "Vibe", "—", "sống", "trọn", "nhịp", "ngoại", "khóa.",
            "Thực", "hiện", "bởi", "Nhóm", "109", "•", "Lớp", "FLF1007."
        ],
        "pad_before_ms": 220,
        "pad_after_ms": 1100,
        "sfx": ("chime_end", 60),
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


def build_keynote_pop_bgm(total_samples: int) -> np.ndarray:
    """Bright Apple Keynote Acoustic-Rhodes & Warm Pop groove (118 BPM stereo)."""
    bpm = 118.0
    beat_s = 60.0 / bpm
    eighth_s = beat_s / 2.0
    sixteenth_s = beat_s / 4.0

    left = np.zeros(total_samples, dtype=np.float32)
    right = np.zeros(total_samples, dtype=np.float32)

    # Inspiring uplifting progression: Fmaj7 -> G6 -> Em7 -> Am9
    chords = [
        (87.31,  [174.61, 220.00, 261.63, 329.63, 440.00]),  # Fmaj7
        (98.00,  [196.00, 246.94, 293.66, 329.63, 493.88]),  # G6
        (82.41,  [164.81, 246.94, 293.66, 392.00, 493.88]),  # Em7
        (110.00, [220.00, 261.63, 329.63, 392.00, 493.88]),  # Am9
    ]

    def add_stereo(start_idx: int, sig: np.ndarray, pan: float = 0.0, gain: float = 1.0):
        end = min(total_samples, start_idx + len(sig))
        if start_idx >= total_samples or end <= start_idx:
            return
        chunk = sig[: end - start_idx] * gain
        left[start_idx:end] += chunk * math.sqrt(0.5 * (1.0 - pan))
        right[start_idx:end] += chunk * math.sqrt(0.5 * (1.0 + pan))

    def rhodes_bell(freq: float, dur: float = 0.55) -> np.ndarray:
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        env = np.exp(-t * 5.8) * (1.0 - np.exp(-t * 240.0))
        sig = (
            0.72 * np.sin(2 * np.pi * freq * t)
            + 0.24 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 11.0)
            + 0.08 * np.sin(2 * np.pi * freq * 3.0 * t) * np.exp(-t * 28.0)
        )
        return (sig * env).astype(np.float32)

    def acoustic_pluck(freq: float, dur: float = 0.28) -> np.ndarray:
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        env = np.exp(-t * 11.0) * (1.0 - np.exp(-t * 360.0))
        sig = (
            0.66 * np.sin(2 * np.pi * freq * t)
            + 0.28 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 16.0)
            + 0.14 * np.sin(2 * np.pi * freq * 3.0 * t) * np.exp(-t * 32.0)
        )
        return (sig * env).astype(np.float32)

    def warm_sub(freq: float, dur: float = 0.45) -> np.ndarray:
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        env = np.exp(-t * 4.5) * (1.0 - np.exp(-t * 160.0))
        return ((0.88 * np.sin(2 * np.pi * freq * t) + 0.15 * np.sin(2 * np.pi * freq * 2.0 * t)) * env).astype(np.float32)

    def soft_kick() -> np.ndarray:
        n = int(0.14 * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        f_sw = 50.0 + 95.0 * np.exp(-t * 42.0)
        phase = 2.0 * np.pi * np.cumsum(f_sw) / SAMPLE_RATE
        return (np.sin(phase) * np.exp(-t * 20.0) * (1.0 - np.exp(-t * 400.0))).astype(np.float32)

    rng = np.random.default_rng(42)

    def shaker_tick(accent: bool = False) -> np.ndarray:
        n = int((0.06 if accent else 0.035) * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        hp = noise - np.convolve(noise, np.ones(8, dtype=np.float32) / 8.0, mode="same")
        return (hp * np.exp(-t * (50.0 if accent else 95.0)) * (0.26 if accent else 0.14)).astype(np.float32)

    kick_w = soft_kick()
    sh_a = shaker_tick(True)
    sh_b = shaker_tick(False)
    pattern = [0, 2, 4, 2, 3, 1, 4, 2]

    bars = int(math.ceil((total_samples / SAMPLE_RATE) / (beat_s * 4.0))) + 1
    for bar in range(bars):
        bt0 = bar * beat_s * 4.0
        bass_hz, notes = chords[bar % len(chords)]

        for b in range(4):
            bs = int((bt0 + b * beat_s) * SAMPLE_RATE)
            if bs >= total_samples:
                break
            if b in (0, 2):
                add_stereo(bs, kick_w, 0.0, 0.22)
                add_stereo(bs, warm_sub(bass_hz, 0.42), 0.0, 0.18)
            if b == 0:
                for i, nhz in enumerate(notes[:4]):
                    add_stereo(bs, rhodes_bell(nhz, 0.9), -0.35 + i * 0.22, 0.065)
            if b == 2:
                add_stereo(int((bt0 + 2.5 * beat_s) * SAMPLE_RATE), warm_sub(bass_hz * 1.5, 0.25), 0.0, 0.12)

        for eighth in range(8):
            es = int((bt0 + eighth * eighth_s) * SAMPLE_RATE)
            if es >= total_samples:
                break
            add_stereo(es, sh_a if eighth % 4 == 2 else sh_b, 0.24 if eighth % 2 else -0.24, 0.22)
            p_hz = notes[pattern[eighth] % len(notes)]
            add_stereo(es, acoustic_pluck(p_hz, 0.30), -0.25 if eighth % 2 == 0 else 0.25, 0.105)
            if eighth == 6:
                add_stereo(es + int(0.08 * SAMPLE_RATE), rhodes_bell(notes[-1] * 2.0, 0.4), 0.3, 0.06)

    mix = np.tanh(np.stack([left, right], axis=1) * 1.2) * 0.65
    return mix


def synth_sfx(kind: str) -> np.ndarray:
    if kind == "click":
        n = int(0.08 * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        return (np.sin(2 * np.pi * (920 + 380 * np.exp(-t * 80)) * t) * np.exp(-t * 75) * 0.38).astype(np.float32)
    if kind == "swoosh":
        dur = 0.32
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = np.random.default_rng(11).normal(0, 1, n).astype(np.float32)
        smooth = np.convolve(noise, np.ones(22, dtype=np.float32) / 22.0, mode="same")
        env = np.sin(np.pi * t / dur) ** 1.6
        return (smooth * env * 0.32).astype(np.float32)
    if kind in ("chime_open", "chime_end"):
        n = int(0.85 * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freqs = [523.25, 659.25, 783.99, 1046.5] if kind == "chime_end" else [523.25, 783.99]
        sig = np.zeros(n, dtype=np.float32)
        for i, f in enumerate(freqs):
            td = np.maximum(0.0, t - i * 0.065)
            sig += (t >= i * 0.065) * np.sin(2 * np.pi * f * td) * np.exp(-td * 6.5) * 0.16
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

        if not (mp3_path.exists() and mp3_path.stat().st_size > 4000):
            for attempt in range(4):
                subprocess.run(
                    ["uvx", "edge-tts", "--voice", "vi-VN-HoaiMyNeural", "--rate=+8%", "-f", str(txt_path), "--write-media", str(mp3_path)],
                    capture_output=True,
                )
                if mp3_path.exists() and mp3_path.stat().st_size > 4000:
                    break
            if not (mp3_path.exists() and mp3_path.stat().st_size > 4000):
                # fallback default rate
                subprocess.run(
                    ["uvx", "edge-tts", "--voice", "vi-VN-HoaiMyNeural", "-f", str(txt_path), "--write-media", str(mp3_path)],
                    check=True,
                )

        samples = decode_audio_to_float(mp3_path)
        dur_ms = (len(samples) / SAMPLE_RATE) * 1000.0
        raw_results.append((seg, samples, dur_ms))
        print(f"{seg['id']}: {dur_ms:.0f} ms")

    voice_chunks = []
    sfx_events = []
    word_events = []
    scenes_meta = []
    cursor_ms = 0.0

    for idx, (seg, samples, dur_ms) in enumerate(raw_results):
        pb = seg["pad_before_ms"]
        pa = seg["pad_after_ms"]
        seg_start = cursor_ms
        voice_start = cursor_ms + pb
        seg_end = voice_start + dur_ms + pa

        voice_chunks.append(np.zeros(int(pb / 1000.0 * SAMPLE_RATE), dtype=np.float32))
        voice_chunks.append(samples)
        voice_chunks.append(np.zeros(int(pa / 1000.0 * SAMPLE_RATE), dtype=np.float32))

        sfx_kind, sfx_off = seg["sfx"]
        sfx_events.append({"kind": sfx_kind, "at_ms": max(0.0, seg_start + sfx_off)})

        if seg["id"] == "beat_1_events":
            sfx_events.append({"kind": "click", "at_ms": voice_start + dur_ms * 0.65})
        elif seg["id"] == "beat_3_cert":
            sfx_events.append({"kind": "click", "at_ms": voice_start + dur_ms * 0.48})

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

        sf = int(round(seg_start / 1000.0 * FPS))
        ef = int(round(seg_end / 1000.0 * FPS))
        scenes_meta.append({
            "id": f"scene_0{seg['scene']}",
            "sceneIndex": seg["scene"],
            "title": seg["title"],
            "startFrame": sf,
            "endFrame": ef,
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

    bgm_stereo = build_keynote_pop_bgm(total_samples)
    win = int(0.18 * SAMPLE_RATE)
    v_env = np.convolve(np.abs(voice_mono), np.ones(win, dtype=np.float32) / win, mode="same")
    duck = 0.72 - 0.44 * np.clip(v_env * 28.0, 0.0, 1.0)
    mix = bgm_stereo * duck[:, None]

    v_norm = voice_mono / max(0.95, float(np.max(np.abs(voice_mono)))) * 0.90
    mix[:, 0] += v_norm
    mix[:, 1] += v_norm

    for sx in sfx_events:
        w = synth_sfx(sx["kind"])
        i0 = int(sx["at_ms"] / 1000.0 * SAMPLE_RATE)
        i1 = min(total_samples, i0 + len(w))
        if i0 < total_samples and i1 > i0:
            mix[i0:i1, 0] += w[: i1 - i0] * 0.45
            mix[i0:i1, 1] += w[: i1 - i0] * 0.45

    mix = np.tanh(mix * 1.05) * 0.94
    wav_tmp = ASSETS_DIR / "full_mix_v4_tmp.wav"
    out_mp3 = ASSETS_DIR / "full_mix_v4.mp3"
    write_wav_stereo(wav_tmp, mix)
    run_ffmpeg(["-i", str(wav_tmp), "-b:a", "192k", str(out_mp3)])
    wav_tmp.unlink(missing_ok=True)

    payload = {
        "fps": FPS,
        "durationSeconds": round(total_sec, 3),
        "totalFrames": total_frames,
        "voice": "vi-VN-HoaiMyNeural",
        "bgmStyle": "Keynote Acoustic Rhodes & Pop 118 BPM",
        "scenes": scenes_meta,
        "words": word_events,
    }
    (ROOT_DIR / "word_events.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    # Save clean SRT
    srt_lines = []
    cue = 1
    for i in range(0, len(word_events), 8):
        grp = word_events[i : i + 8]
        def f_srt(ms: float) -> str:
            h = int(ms // 3600000); m = int((ms % 3600000) // 60000); s = int((ms % 60000) // 1000); rm = int(ms % 1000)
            return f"{h:02d}:{m:02d}:{s:02d},{rm:03d}"
        srt_lines.append(f"{cue}\n{f_srt(grp[0]['startMs'])} --> {f_srt(grp[-1]['endMs'] + 150)}\n{' '.join(x['word'] for x in grp)}\n")
        cue += 1
    (ROOT_DIR / "subtitles.srt").write_text("\n".join(srt_lines), encoding="utf-8")

    print(f"\nREADY v4! Duration: {total_sec:.2f}s ({total_frames} frames @ {FPS}fps)")
    for s in scenes_meta:
        print(f"  Scene {s['sceneIndex']}: {s['title']} -> {s['startFrame']}..{s['endFrame']}")


if __name__ == "__main__":
    main()
