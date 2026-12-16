import asyncio
import json
import math
import os
import subprocess
import wave
from pathlib import Path

import edge_tts
import imageio_ffmpeg
import numpy as np

FPS = 60
SAMPLE_RATE = 44100
ROOT_DIR = Path(__file__).resolve().parent
ASSETS_DIR = ROOT_DIR / "assets"
SEGMENTS_DIR = ASSETS_DIR / "segments"

SEGMENTS = [
    {
        "id": "00_cold_open_panic",
        "scene": 0,
        "subbeat": "panic",
        "text": "Chết rồi, trôi mất bài tuyển thành viên câu lạc bộ nữa rồi!",
        "display_words": ["Chết", "rồi,", "trôi", "mất", "bài", "tuyển", "thành", "viên", "CLB", "nữa", "rồi!"],
        "rate": "+12%",
        "pitch": "+4Hz",
        "pad_before_ms": 250,
        "pad_after_ms": 220,
        "sfx_start": "alert_pop",
    },
    {
        "id": "00_montage_fast",
        "scene": 0,
        "subbeat": "montage",
        "text": "TikTok nhảy siêu cuốn, Facebook Reel tuyển quân rần rần, rồi cả đống deadline workshop nữa!",
        "display_words": ["TikTok", "nhảy", "siêu", "cuốn,", "Facebook", "Reel", "tuyển", "quân", "rần", "rần,", "cả", "đống", "deadline", "workshop!"],
        "rate": "+14%",
        "pitch": "+2Hz",
        "pad_before_ms": 80,
        "pad_after_ms": 380,
        "sfx_start": "whoosh",
    },
    {
        "id": "00_calm_hook",
        "scene": 0,
        "subbeat": "hook",
        "text": "ULIS có nhiều hoạt động thú vị như thế, nhưng làm sao để theo dõi hết?",
        "display_words": ["ULIS", "có", "nhiều", "hoạt", "động", "thú", "vị", "như", "thế,", "nhưng", "làm", "sao", "để", "theo", "dõi", "hết?"],
        "rate": "+4%",
        "pitch": "+0Hz",
        "pad_before_ms": 180,
        "pad_after_ms": 480,
        "sfx_start": "chime_soft",
    },
    {
        "id": "01_intro_survey",
        "scene": 1,
        "subbeat": "intro",
        "text": "Đó là lý do nhóm một trăm linh chín tạo ra ULIS Vibe, cổng sự kiện và ngoại khóa dành riêng cho sinh viên ULIS. Từ khảo sát một trăm linh năm bạn, hơn bảy mươi mốt phần trăm từng lỡ sự kiện vì trôi bài Facebook, và gần sáu mươi sáu phần trăm chưa biết chọn câu lạc bộ nào hợp gu.",
        "display_words": ["Đó", "là", "lý", "do", "Nhóm", "109", "tạo", "ra", "ULIS", "Vibe", "—", "khảo", "sát", "105", "SV:", "71,5%", "từng", "lỡ", "sự", "kiện", "trôi", "bài,", "65,7%", "chưa", "biết", "CLB", "hợp", "gu!"],
        "rate": "+9%",
        "pitch": "+1Hz",
        "pad_before_ms": 220,
        "pad_after_ms": 320,
        "sfx_start": "ding",
    },
    {
        "id": "02_event_hub",
        "scene": 2,
        "subbeat": "events",
        "text": "Với giao diện chuẩn Ticketbox tươi sáng, mọi sự kiện từ học thuật đến lễ hội đều gọn trên một bảng tin. Lọc theo ngày, xem xu hướng đang hot, và quét mã QR đăng ký chỉ trong một chạm!",
        "display_words": ["Giao", "diện", "chuẩn", "Ticketbox", "gọn", "gàng,", "lọc", "theo", "ngày,", "xem", "xu", "hướng", "hot,", "và", "đăng", "ký", "QR", "chỉ", "1", "chạm!"],
        "rate": "+10%",
        "pitch": "+2Hz",
        "pad_before_ms": 180,
        "pad_after_ms": 280,
        "sfx_start": "whoosh",
    },
    {
        "id": "03_club_directory",
        "scene": 3,
        "subbeat": "clubs",
        "text": "Khám phá hơn năm mươi câu lạc bộ chia nhóm bài bản, kèm video hoạt động sôi nổi và đánh giá chân thực từ chính các sinh viên Ngoại ngữ.",
        "display_words": ["Hơn", "50+", "CLB", "chia", "nhóm", "rõ", "ràng,", "kèm", "video", "sôi", "nổi", "và", "review", "thật", "từ", "sinh", "viên", "ULIS."],
        "rate": "+9%",
        "pitch": "+2Hz",
        "pad_before_ms": 180,
        "pad_after_ms": 280,
        "sfx_start": "pop",
    },
    {
        "id": "04_gallery_cert",
        "scene": 4,
        "subbeat": "certs",
        "text": "Cháy hết mình, lưu giữ khoảnh khắc đẹp, và gom trọn minh chứng điểm rèn luyện theo chuẩn Cert A1, A2, A3 để xét Sinh viên 5 Tốt thật nhẹ nhàng.",
        "display_words": ["Lưu", "giữ", "thanh", "xuân,", "gom", "trọn", "minh", "chứng", "chuẩn", "Cert", "A1", "•", "A2", "•", "A3", "xét", "Sinh", "viên", "5", "Tốt", "nhẹ", "nhàng!"],
        "rate": "+9%",
        "pitch": "+1Hz",
        "pad_before_ms": 180,
        "pad_after_ms": 280,
        "sfx_start": "ding",
    },
    {
        "id": "05_outro_team",
        "scene": 5,
        "subbeat": "outro",
        "text": "Trải nghiệm ULIS Vibe ngay hôm nay để không bỏ lỡ thanh xuân rực rỡ tại Ngoại ngữ. Sản phẩm thực hiện bởi Nhóm một trăm linh chín, lớp ép eo ép một không không bảy!",
        "display_words": ["Trải", "nghiệm", "ULIS", "Vibe", "ngay", "hôm", "nay!", "Thực", "hiện", "bởi", "Nhóm", "109", "•", "Lớp", "FLF1007."],
        "rate": "+8%",
        "pitch": "+2Hz",
        "pad_before_ms": 200,
        "pad_after_ms": 1100,
        "sfx_start": "chime_outro",
    },
]


def run_ffmpeg(args: list[str]):
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [exe, "-y", *args]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg failed: {' '.join(cmd)}\n{res.stderr}")


def decode_audio_to_float(path: Path) -> np.ndarray:
    """Decode any audio file via ffmpeg to mono float32 PCM at SAMPLE_RATE."""
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        exe,
        "-i",
        str(path),
        "-f",
        "f32le",
        "-acodec",
        "pcm_f32le",
        "-ac",
        "1",
        "-ar",
        str(SAMPLE_RATE),
        "-v",
        "quiet",
        "-",
    ]
    res = subprocess.run(cmd, capture_output=True)
    if res.returncode != 0:
        raise RuntimeError(f"Failed decoding {path}: {res.stderr.decode('utf-8', 'ignore')}")
    return np.frombuffer(res.stdout, dtype=np.float32).copy()


async def synthesize_segment(seg: dict, out_mp3: Path):
    if out_mp3.exists() and out_mp3.stat().st_size > 2000:
        print(f"  Using cached {out_mp3.name}", flush=True)
        return []
    last_err = None
    for attempt in range(8):
        kwargs = {
            "text": seg["text"],
            "voice": "vi-VN-HoaiMyNeural",
            "boundary": "SentenceBoundary",
        }
        if attempt % 2 == 0:
            kwargs["rate"] = "+6%"
        try:
            communicate = edge_tts.Communicate(**kwargs)
            events = []
            chunks = []
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    chunks.append(chunk["data"])
                elif chunk["type"] in ("WordBoundary", "SentenceBoundary"):
                    events.append(
                        {
                            "word": chunk.get("text", ""),
                            "offset_ms": round(chunk.get("offset", 0) / 10000.0, 2),
                            "duration_ms": round(chunk.get("duration", 0) / 10000.0, 2),
                        }
                    )
            if chunks:
                with open(out_mp3, "wb") as f:
                    for ch in chunks:
                        f.write(ch)
                return events
        except Exception as exc:
            last_err = exc
            await asyncio.sleep(0.5 + 0.3 * attempt)
    raise RuntimeError(f"Failed TTS for {seg['id']}: {last_err}")


def map_display_words(raw_events: list[dict], display_words: list[str], audio_dur_ms: float) -> list[dict]:
    """Map TTS spoken word timestamps cleanly onto visual display_words."""
    if not raw_events:
        step = audio_dur_ms / max(1, len(display_words))
        return [
            {
                "word": w,
                "offset_ms": round(i * step, 2),
                "duration_ms": round(step * 0.9, 2),
            }
            for i, w in enumerate(display_words)
        ]

    # Interpolate/align smoothly across the total spoken span so phrases sync with voice
    first_start = raw_events[0]["offset_ms"]
    last_end = max(raw_events[-1]["offset_ms"] + raw_events[-1]["duration_ms"], audio_dur_ms * 0.95)
    total_span = max(200.0, last_end - first_start)

    n_disp = len(display_words)
    n_raw = len(raw_events)
    mapped = []
    for i, dw in enumerate(display_words):
        if n_raw == n_disp:
            ev = raw_events[i]
            start = ev["offset_ms"]
            dur = max(120.0, ev["duration_ms"])
        else:
            # Sample proportional position from raw_events
            pos = (i / max(1, n_disp - 1)) * (n_raw - 1) if n_disp > 1 else 0.0
            lo = int(math.floor(pos))
            hi = min(n_raw - 1, lo + 1)
            frac = pos - lo
            start = raw_events[lo]["offset_ms"] * (1 - frac) + raw_events[hi]["offset_ms"] * frac
            next_pos = ((i + 1) / max(1, n_disp)) * total_span + first_start
            dur = max(110.0, (total_span / max(1, n_disp)) * 0.92)
            start = max(first_start, min(last_end - 80.0, start))
        mapped.append({"word": dw, "offset_ms": round(start, 2), "duration_ms": round(dur, 2)})
    return mapped


def build_upbeat_bgm(total_samples: int) -> np.ndarray:
    """
    Generate a cheerful, bright 124 BPM Indie-Pop / Tropical Marimba groove in stereo (shape: N x 2).
    Chord progression: Cmaj9 -> G/B -> Am7 -> Fmaj7 (bright, inspiring university vibe).
    """
    bpm = 124.0
    beat_sec = 60.0 / bpm
    eighth_sec = beat_sec / 2.0
    sixteenth_sec = beat_sec / 4.0

    left = np.zeros(total_samples, dtype=np.float32)
    right = np.zeros(total_samples, dtype=np.float32)

    # Chord table: (bass_hz, chord_hz_list)
    chords = [
        (130.81, [261.63, 329.63, 392.00, 493.88, 587.33]),  # Cmaj9
        (123.47, [246.94, 392.00, 493.88, 587.33, 783.99]),  # G/B
        (110.00, [220.00, 261.63, 329.63, 392.00, 523.25]),  # Am7
        (87.31,  [174.61, 261.63, 329.63, 440.00, 523.25]),  # Fmaj7
    ]

    def add_mono_or_pan(buf_start: int, sig: np.ndarray, pan: float = 0.0, gain: float = 1.0):
        end = min(total_samples, buf_start + len(sig))
        if buf_start >= total_samples or end <= buf_start:
            return
        chunk = sig[: end - buf_start] * gain
        gl = math.sqrt(0.5 * (1.0 - pan))
        gr = math.sqrt(0.5 * (1.0 + pan))
        left[buf_start:end] += chunk * gl
        right[buf_start:end] += chunk * gr

    def marimba_pluck(freq: float, dur_s: float = 0.28) -> np.ndarray:
        n = int(dur_s * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        # Fundamental + 2x octave + woody transient 4x harmonic
        env = np.exp(-t * 14.0) * (1.0 - np.exp(-t * 320.0))
        click_env = np.exp(-t * 55.0)
        sig = (
            0.70 * np.sin(2 * np.pi * freq * t)
            + 0.22 * np.sin(2 * np.pi * (freq * 2.0) * t) * np.exp(-t * 22.0)
            + 0.14 * np.sin(2 * np.pi * (freq * 3.98) * t) * click_env
        )
        return (sig * env).astype(np.float32)

    def warm_bass(freq: float, dur_s: float = 0.42) -> np.ndarray:
        n = int(dur_s * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        env = np.exp(-t * 5.5) * (1.0 - np.exp(-t * 180.0))
        sig = 0.85 * np.sin(2 * np.pi * freq * t) + 0.18 * np.sin(2 * np.pi * (freq * 2.0) * t)
        return (sig * env).astype(np.float32)

    def snappy_kick() -> np.ndarray:
        dur_s = 0.14
        n = int(dur_s * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freq_sweep = 48.0 + 115.0 * np.exp(-t * 48.0)
        phase = 2.0 * np.pi * np.cumsum(freq_sweep) / SAMPLE_RATE
        env = np.exp(-t * 22.0) * (1.0 - np.exp(-t * 450.0))
        return (np.sin(phase) * env).astype(np.float32)

    def crisp_clap(rng: np.random.Generator) -> np.ndarray:
        dur_s = 0.11
        n = int(dur_s * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        # Double-burst clap envelope
        burst = np.exp(-t * 36.0) + 0.65 * np.exp(-np.maximum(0.0, t - 0.012) * 44.0) * (t >= 0.012)
        # Light band-shaping by differencing low frequency rumble
        hp = noise - np.convolve(noise, np.ones(12, dtype=np.float32) / 12.0, mode="same")
        return (hp * burst * 0.5).astype(np.float32)

    def soft_hat(rng: np.random.Generator, open_hat: bool = False) -> np.ndarray:
        dur_s = 0.09 if open_hat else 0.045
        n = int(dur_s * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        hp = noise - np.convolve(noise, np.ones(6, dtype=np.float32) / 6.0, mode="same")
        decay = 34.0 if open_hat else 85.0
        return (hp * np.exp(-t * decay) * 0.35).astype(np.float32)

    rng = np.random.default_rng(109)
    kick_wav = snappy_kick()
    clap_wav = crisp_clap(rng)
    hat_closed = soft_hat(rng, False)
    hat_open = soft_hat(rng, True)

    # Arpeggio pattern in 16ths per bar (16 steps per 4-beat bar)
    arp_indices = [0, 2, 3, 2, 4, 2, 1, 3, 0, 2, 4, 3, 2, 1, 3, 4]
    arp_pans = [-0.28, 0.22, -0.18, 0.30, -0.25, 0.20, 0.35, -0.30]

    total_bars = int(math.ceil((total_samples / SAMPLE_RATE) / (beat_sec * 4.0))) + 1
    for bar in range(total_bars):
        bar_time = bar * beat_sec * 4.0
        bass_hz, c_notes = chords[bar % len(chords)]

        # 4 beats per bar
        for b in range(4):
            bt = bar_time + b * beat_sec
            bs = int(bt * SAMPLE_RATE)
            if bs >= total_samples:
                break

            # Kick on beats 0, 2 (and energetic push on 3.5 occasionally)
            if b in (0, 2):
                add_mono_or_pan(bs, kick_wav, 0.0, 0.26)
            # Crisp upbeat clap on beats 1 and 3
            if b in (1, 3):
                add_mono_or_pan(bs, clap_wav, 0.06, 0.14)

            # Bouncy bassline on beats 0, 1.5, 2, 3
            if b in (0, 2):
                add_mono_or_pan(bs, warm_bass(bass_hz, 0.36), 0.0, 0.20)
            if b == 1:
                add_mono_or_pan(int((bt + eighth_sec) * SAMPLE_RATE), warm_bass(bass_hz * 1.5, 0.20), 0.0, 0.14)

            # Warm upbeat chord pad stabs on 0 and 2.5
            if b == 0:
                for idx, n_hz in enumerate(c_notes[:4]):
                    pad_n = marimba_pluck(n_hz, 0.55)
                    add_mono_or_pan(bs, pad_n, -0.3 + idx * 0.2, 0.055)

        # 16th-note percussion hats + bouncy marimba pluck melody
        for step in range(16):
            st = bar_time + step * sixteenth_sec
            ss = int(st * SAMPLE_RATE)
            if ss >= total_samples:
                break

            # Off-beat hi-hats
            if step % 2 == 1:
                add_mono_or_pan(ss, hat_open if step % 8 == 6 else hat_closed, -0.22, 0.09)
            elif step % 4 == 2:
                add_mono_or_pan(ss, hat_closed, 0.22, 0.06)

            # Cheerful marimba syncopation
            if step in (0, 2, 3, 6, 8, 10, 11, 14):
                note_idx = arp_indices[step] % len(c_notes)
                freq = c_notes[note_idx]
                pan = arp_pans[step % len(arp_pans)]
                gain = 0.15 if step in (0, 8) else 0.12
                add_mono_or_pan(ss, marimba_pluck(freq, 0.26), pan, gain)

            # High sparkle bell accent on beat 3+
            if step == 12:
                add_mono_or_pan(ss, marimba_pluck(c_notes[-1] * 2.0, 0.34), 0.28, 0.08)

    stereo = np.stack([left, right], axis=1)
    # Soft limiting
    stereo = np.tanh(stereo * 1.25) * 0.65
    return stereo


def synth_sfx(kind: str) -> np.ndarray:
    """Create crisp mono Foley SFX waveforms at SAMPLE_RATE."""
    if kind == "alert_pop":
        dur = 0.22
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        # Two quick bouncy notification pips
        p1 = np.sin(2 * np.pi * (880 + 360 * np.exp(-t * 35)) * t) * np.exp(-t * 28)
        t2 = np.maximum(0.0, t - 0.085)
        p2 = (t >= 0.085) * np.sin(2 * np.pi * 1318.5 * t2) * np.exp(-t2 * 24)
        return (0.35 * p1 + 0.42 * p2).astype(np.float32)

    if kind == "whoosh":
        dur = 0.28
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        rng = np.random.default_rng(7)
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        env = np.sin(np.pi * (t / dur)) ** 1.4
        smooth = np.convolve(noise, np.ones(16, dtype=np.float32) / 16.0, mode="same")
        tone = np.sin(2 * np.pi * (240 + 480 * (t / dur)) * t) * 0.18
        return ((smooth * 0.35 + tone) * env).astype(np.float32)

    if kind == "pop":
        dur = 0.12
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freq = 360.0 + 420.0 * (1.0 - np.exp(-t * 60.0))
        phase = 2 * np.pi * np.cumsum(freq) / SAMPLE_RATE
        return (np.sin(phase) * np.exp(-t * 38.0) * 0.40).astype(np.float32)

    if kind in ("ding", "chime_soft", "chime_outro"):
        dur = 0.65 if kind != "chime_outro" else 0.95
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freqs = [783.99, 1046.5, 1567.98] if kind == "chime_outro" else [1046.5, 1318.51]
        sig = np.zeros(n, dtype=np.float32)
        for idx, f in enumerate(freqs):
            delay = idx * 0.065
            td = np.maximum(0.0, t - delay)
            mask = (t >= delay).astype(np.float32)
            sig += mask * np.sin(2 * np.pi * f * td) * np.exp(-td * 7.5) * (0.28 / len(freqs) * 2.2)
        return sig.astype(np.float32)

    return np.zeros(int(0.1 * SAMPLE_RATE), dtype=np.float32)


def write_wav_stereo(path: Path, data: np.ndarray):
    clipped = np.clip(data, -0.98, 0.98)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())


async def main():
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    SEGMENTS_DIR.mkdir(parents=True, exist_ok=True)

    raw_results = []
    for seg in SEGMENTS:
        seg_mp3 = SEGMENTS_DIR / f"{seg['id']}.mp3"
        events = await synthesize_segment(seg, seg_mp3)
        samples = decode_audio_to_float(seg_mp3)
        dur_ms = (len(samples) / SAMPLE_RATE) * 1000.0
        raw_results.append((seg, samples, dur_ms, events))
        print(f"Synthesized {seg['id']}: {dur_ms:.0f} ms, {len(events)} TTS words")
        await asyncio.sleep(0.45)

    # Assemble full voice timeline & compute exact scene frame ranges
    voice_chunks = []
    sfx_events = []
    word_events = []
    scene_bounds = {}

    cursor_ms = 0.0
    for seg, samples, dur_ms, tts_events in raw_results:
        pad_before = seg["pad_before_ms"]
        pad_after = seg["pad_after_ms"]

        seg_start_ms = cursor_ms
        voice_start_ms = cursor_ms + pad_before

        # Add silence before
        voice_chunks.append(np.zeros(int((pad_before / 1000.0) * SAMPLE_RATE), dtype=np.float32))
        voice_chunks.append(samples)
        voice_chunks.append(np.zeros(int((pad_after / 1000.0) * SAMPLE_RATE), dtype=np.float32))

        seg_end_ms = seg_start_ms + pad_before + dur_ms + pad_after

        # Track scene bounds
        sc = seg["scene"]
        if sc not in scene_bounds:
            scene_bounds[sc] = {"scene": sc, "startMs": seg_start_ms, "endMs": seg_end_ms}
        else:
            scene_bounds[sc]["endMs"] = seg_end_ms

        # SFX trigger
        if seg.get("sfx_start"):
            sfx_events.append({"kind": seg["sfx_start"], "at_ms": max(0.0, voice_start_ms - 80.0)})

        # Extra beat SFX inside montage
        if seg["id"] == "00_montage_fast":
            sfx_events.append({"kind": "pop", "at_ms": voice_start_ms + dur_ms * 0.30})
            sfx_events.append({"kind": "pop", "at_ms": voice_start_ms + dur_ms * 0.65})
        elif seg["id"] == "02_event_hub":
            sfx_events.append({"kind": "ding", "at_ms": voice_start_ms + dur_ms * 0.72})

        # Map display words cleanly to global timeline
        mapped = map_display_words(tts_events, seg["display_words"], dur_ms)
        for m in mapped:
            g_start = voice_start_ms + m["offset_ms"]
            g_end = g_start + m["duration_ms"]
            word_events.append(
                {
                    "word": m["word"],
                    "scene": sc,
                    "subbeat": seg["subbeat"],
                    "startMs": round(g_start, 1),
                    "endMs": round(g_end, 1),
                    "startFrame": int(round((g_start / 1000.0) * FPS)),
                    "endFrame": int(round((g_end / 1000.0) * FPS)),
                }
            )

        cursor_ms = seg_end_ms

    voice_mono = np.concatenate(voice_chunks)
    total_samples = len(voice_mono)
    total_duration_sec = total_samples / SAMPLE_RATE
    total_frames = int(math.ceil(total_duration_sec * FPS))

    # Build upbeat BGM
    bgm_stereo = build_upbeat_bgm(total_samples)

    # Compute smooth voice ducking envelope (duck BGM cleanly to ~0.34 when voice active, lift to 0.78 during breaks)
    voice_abs = np.abs(voice_mono)
    win = int(0.18 * SAMPLE_RATE)
    voice_env = np.convolve(voice_abs, np.ones(win, dtype=np.float32) / win, mode="same")
    is_talking = np.clip(voice_env * 28.0, 0.0, 1.0)
    duck_gain = 0.72 - 0.42 * is_talking

    mix = bgm_stereo * duck_gain[:, None]

    # Add crystal-clear voiceover centered in stereo
    voice_norm = voice_mono / max(0.95, float(np.max(np.abs(voice_mono)))) * 0.88
    mix[:, 0] += voice_norm
    mix[:, 1] += voice_norm

    # Layer SFX at exact timestamps
    for sfx in sfx_events:
        wav = synth_sfx(sfx["kind"])
        idx = int((sfx["at_ms"] / 1000.0) * SAMPLE_RATE)
        end = min(total_samples, idx + len(wav))
        if idx < total_samples and end > idx:
            chunk = wav[: end - idx] * 0.55
            mix[idx:end, 0] += chunk
            mix[idx:end, 1] += chunk

    # Final soft master ceiling
    mix = np.tanh(mix * 1.05) * 0.94

    full_wav = ASSETS_DIR / "full_mix.wav"
    bgm_wav = ASSETS_DIR / "bgm_upbeat.wav"
    voice_wav = ASSETS_DIR / "voiceover.wav"

    write_wav_stereo(full_wav, mix)
    write_wav_stereo(bgm_wav, bgm_stereo)
    write_wav_stereo(voice_wav, np.stack([voice_norm, voice_norm], axis=1))

    # Encode MP3s for lightweight web playback
    full_mp3 = ASSETS_DIR / "full_mix.mp3"
    bgm_mp3 = ASSETS_DIR / "bgm_upbeat.mp3"
    voice_mp3 = ASSETS_DIR / "voiceover.mp3"
    run_ffmpeg(["-i", str(full_wav), "-b:a", "192k", str(full_mp3)])
    run_ffmpeg(["-i", str(bgm_wav), "-b:a", "160k", str(bgm_mp3)])
    run_ffmpeg(["-i", str(voice_wav), "-b:a", "160k", str(voice_mp3)])

    # Build final frame-accurate scene ranges
    scene_names = {
        0: "01. Mở đầu & Mạng xã hội",
        1: "02. ULIS Vibe & Khảo sát",
        2: "03. Sảnh Ticketbox & QR",
        3: "04. 50+ CLB & Review thật",
        4: "05. Khoảnh khắc & Cert A1-A3",
        5: "06. Outro Nhóm 109",
    }
    scenes_meta = []
    subbeat_markers = {}
    for seg, samples, dur_ms, _ in raw_results:
        # locate seg start in timeline
        matching = [w for w in word_events if w["subbeat"] == seg["subbeat"]]
        if matching:
            subbeat_markers[seg["subbeat"]] = {
                "startFrame": max(0, matching[0]["startFrame"] - int(seg["pad_before_ms"] / 1000.0 * FPS)),
                "voiceStartFrame": matching[0]["startFrame"],
                "voiceEndFrame": matching[-1]["endFrame"],
            }

    sorted_scenes = sorted(scene_bounds.values(), key=lambda x: x["scene"])
    for idx, sb in enumerate(sorted_scenes):
        sf = int(round((sb["startMs"] / 1000.0) * FPS))
        ef = total_frames if idx == len(sorted_scenes) - 1 else int(round((sb["endMs"] / 1000.0) * FPS))
        scenes_meta.append(
            {
                "id": f"scene_0{sb['scene']}",
                "sceneIndex": sb["scene"],
                "title": scene_names.get(sb["scene"], f"Scene {sb['scene']}"),
                "startFrame": sf,
                "endFrame": ef,
                "startMs": round(sb["startMs"], 1),
                "endMs": round(sb["endMs"], 1),
            }
        )

    payload = {
        "fps": FPS,
        "durationSeconds": round(total_duration_sec, 3),
        "totalFrames": total_frames,
        "voice": "vi-VN-HoaiMyNeural",
        "bgmStyle": "Upbeat Pop Marimba 124 BPM",
        "scenes": scenes_meta,
        "subbeats": subbeat_markers,
        "words": word_events,
    }
    (ROOT_DIR / "word_events.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    # Also write standard SRT grouped into ~5-word readable captions
    srt_lines = []
    chunk_size = 6
    cue_idx = 1
    for i in range(0, len(word_events), chunk_size):
        grp = word_events[i : i + chunk_size]
        s_ms = grp[0]["startMs"]
        e_ms = grp[-1]["endMs"] + 150.0
        def fmt_srt(ms: float) -> str:
            h = int(ms // 3600000)
            m = int((ms % 3600000) // 60000)
            s = int((ms % 60000) // 1000)
            rem = int(ms % 1000)
            return f"{h:02d}:{m:02d}:{s:02d},{rem:03d}"
        text_line = " ".join(w["word"] for w in grp)
        srt_lines.append(f"{cue_idx}\n{fmt_srt(s_ms)} --> {fmt_srt(e_ms)}\n{text_line}\n")
        cue_idx += 1
    (ROOT_DIR / "subtitles.srt").write_text("\n".join(srt_lines), encoding="utf-8")

    print(f"\nDONE! Total duration: {total_duration_sec:.2f}s ({total_frames} frames @ {FPS}fps)")
    for s in scenes_meta:
        print(f"  Scene {s['sceneIndex']}: {s['title']} -> frames {s['startFrame']}..{s['endFrame']}")


if __name__ == "__main__":
    asyncio.run(main())
