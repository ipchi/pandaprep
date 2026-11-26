"""Render a selected video interval with a user-provided Uzbek audio track."""
import json
import subprocess
import sys
from pathlib import Path


def run(program, *args):
    return subprocess.check_output([program, *map(str, args)], stderr=subprocess.PIPE)


def probe(path, formats):
    return json.loads(run(
        "ffprobe", "-v", "error", "-protocol_whitelist", "file",
        "-format_whitelist", formats, "-show_format", "-show_streams", "-of", "json", path,
    ))


def render(folder, start, end, gain):
    source = folder / "video"
    narration = folder / "voice"
    video_demuxers = "mov,mp4,m4a,3gp,3g2,mj2,matroska,webm"
    audio_demuxers = "wav,mp3,ogg"
    original = probe(source, video_demuxers)
    voice = probe(narration, audio_demuxers)
    video_formats = {"mp4", "mov", "matroska", "webm"}
    audio_formats = video_formats | {"wav", "mp3", "ogg"}
    if not (set(original["format"]["format_name"].split(",")) & video_formats):
        raise ValueError("MP4, MOV, MKV yoki WebM video yuklang.")
    if not any(s["codec_type"] == "video" for s in original["streams"]):
        raise ValueError("Video topilmadi.")
    if not (set(voice["format"]["format_name"].split(",")) & audio_formats):
        raise ValueError("MP3, WAV yoki brauzerda yozilgan ovoz faylini yuklang.")
    if not any(s["codec_type"] == "audio" for s in voice["streams"]):
        raise ValueError("Ovoz faylida audio topilmadi.")
    duration = end - start
    if start < 0 or duration <= 0 or end > float(original["format"]["duration"]) + 0.05:
        raise ValueError("Video oralig‘ini tekshiring.")
    limiter = "alimiter=limit=0.95:level=0:latency=1"
    filters = "[1:a:0]aresample=48000,apad,asplit=2[voice][side]"
    if any(s["codec_type"] == "audio" for s in original["streams"]):
        filters += (
            f";[0:a:0]aresample=48000,apad,volume={gain}[background]"
            ";[background][side]sidechaincompress=threshold=0.035:ratio=5:attack=20:release=350[ducked]"
            f";[ducked][voice]amix=inputs=2:normalize=0,{limiter}[mix]"
        )
    else:
        filters = f"[1:a:0]aresample=48000,apad,{limiter}[mix]"
    (folder / "phase").write_text("rendering")
    run(
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
        "-ss", start, "-protocol_whitelist", "file", "-format_whitelist", video_demuxers, "-i", source,
        "-protocol_whitelist", "file", "-format_whitelist", audio_demuxers, "-i", narration,
        "-filter_complex", filters, "-map", "0:v:0", "-map", "[mix]",
        "-t", duration, "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
        "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart", "-map_metadata", "-1", folder / "render.mp4",
    )
    (folder / "render.mp4").replace(folder / "dub.mp4")


if __name__ == "__main__":
    try:
        render(Path(sys.argv[1]), *map(float, sys.argv[2:]))
    except (KeyError, ValueError, subprocess.SubprocessError, OSError) as error:
        print(str(error) if isinstance(error, ValueError) else "Media faylini qayta ishlab bo‘lmadi.", file=sys.stderr)
        sys.exit(1)
