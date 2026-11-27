#!/usr/bin/env python3
"""
Red Starfall ComfyUI Orchestration & 4-Tone Pixel-Art Post-Processing Pipeline.
Zero external dependencies (pure Python stdlib: urllib, json, zlib, struct).

Usage:
  1. ComfyUI API mode:
     python3 pipeline/generate_assets.py --prompt "16x16 hero sprite" --seed 1234 --tile-size 16
  2. Offline sprite-sheet & style_refs exemplar pack (from src/data/sprites.js):
     python3 pipeline/generate_assets.py --offline-pack
"""
import argparse
import json
import re
import struct
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW_PATH = ROOT / "pipeline" / "workflow_api.json"
SPRITES_JS_PATH = ROOT / "src" / "data" / "sprites.js"
STYLE_REFS_DIR = ROOT / "style_refs"
OUTPUT_DIR = ROOT / "pipeline" / "output"

# Exact 4-Tone Game Boy Palette + Crimson Accent (from STYLE.md)
PALETTE_RGBA = {
    "0": (0xE0, 0xF8, 0xD0, 0xFF),  # #e0f8d0
    "1": (0x88, 0xC0, 0x70, 0xFF),  # #88c070
    "2": (0x34, 0x68, 0x56, 0xFF),  # #346856
    "3": (0x08, 0x18, 0x20, 0xFF),  # #081820
    "A": (0xC9, 0x2A, 0x2A, 0xFF),  # #c92a2a
    ".": (0x00, 0x00, 0x00, 0x00),  # transparent
}
QUANT_COLORS = [PALETTE_RGBA["0"], PALETTE_RGBA["1"], PALETTE_RGBA["2"], PALETTE_RGBA["3"]]


def write_png_rgba(path: Path, width: int, height: int, pixels: list[tuple[int, int, int, int]]) -> None:
    """Write an RGBA PNG file using only Python stdlib."""
    raw = bytearray()
    for y in range(height):
        raw.append(0)  # filter type 0
        row_start = y * width
        for x in range(width):
            r, g, b, a = pixels[row_start + x]
            raw.extend((r, g, b, a))

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png_bytes = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png_bytes)


def quantize_rgb(r: int, g: int, b: int, a: int) -> tuple[int, int, int, int]:
    if a < 128:
        return (0, 0, 0, 0)
    best = QUANT_COLORS[0]
    best_dist = 10**9
    for cr, cg, cb, ca in QUANT_COLORS:
        d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2
        if d < best_dist:
            best_dist = d
            best = (cr, cg, cb, ca)
    return best


def nearest_neighbor_scale(
    src: list[tuple[int, int, int, int]], sw: int, sh: int, dw: int, dh: int, quantize: bool = True
) -> list[tuple[int, int, int, int]]:
    out = []
    for y in range(dh):
        sy = min(sh - 1, int(y * sh / dh))
        for x in range(dw):
            sx = min(sw - 1, int(x * sw / dw))
            r, g, b, a = src[sy * sw + sx]
            out.append(quantize_rgb(r, g, b, a) if quantize else (r, g, b, a))
    return out


def parse_sprites_js() -> dict[str, list[str]]:
    text = SPRITES_JS_PATH.read_text(encoding="utf-8")
    pattern = re.compile(r"(\w+):\s*\[\s*((?:'[0123A.]+',?\s*)+)\]", re.MULTILINE)
    sprites: dict[str, list[str]] = {}
    for m in pattern.finditer(text):
        name = m.group(1)
        rows = re.findall(r"'([0123A.]+)'", m.group(2))
        if rows:
            sprites[name] = rows
    return sprites


def matrix_to_pixels(rows: list[str], scale: int = 1) -> tuple[int, int, list[tuple[int, int, int, int]]]:
    h = len(rows)
    w = len(rows[0])
    pixels: list[tuple[int, int, int, int]] = []
    for y in range(h):
        for _ in range(scale):
            for x in range(w):
                col = PALETTE_RGBA.get(rows[y][x], (0, 0, 0, 0))
                for _ in range(scale):
                    pixels.append(col)
    return w * scale, h * scale, pixels


def run_offline_pack() -> None:
    sprites = parse_sprites_js()
    if not sprites:
        raise RuntimeError("No sprite matrices found in src/data/sprites.js")

    # 1. Export crisp 4x upscaled exemplars to style_refs/
    exemplars = {
        "ref_hero_kael.png": ("KAEL", 4),
        "ref_tree.png": ("TREE", 4),
        "ref_malakor_boss.png": ("MALAKOR", 4),
    }
    for filename, (key, scale) in exemplars.items():
        if key in sprites:
            w, h, px = matrix_to_pixels(sprites[key], scale=scale)
            write_png_rgba(STYLE_REFS_DIR / filename, w, h, px)

    # 2. Pack a unified 32x32-padded sprite sheet + animations.json
    cell = 32
    keys = list(sprites.keys())
    cols = 6
    rows_count = (len(keys) + cols - 1) // cols
    sheet_w = cols * cell
    sheet_h = rows_count * cell
    sheet_px = [(0, 0, 0, 0)] * (sheet_w * sheet_h)
    anim_meta: dict[str, dict] = {}

    for idx, key in enumerate(keys):
        gx = (idx % cols) * cell
        gy = (idx // cols) * cell
        mat = sprites[key]
        mh = len(mat)
        mw = len(mat[0])
        for y in range(min(cell, mh)):
            for x in range(min(cell, mw)):
                sheet_px[(gy + y) * sheet_w + (gx + x)] = PALETTE_RGBA.get(mat[y][x], (0, 0, 0, 0))
        anim_meta[key] = {
            "x": gx,
            "y": gy,
            "w": mw,
            "h": mh,
            "frames": 1,
            "fps": 4,
        }

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    write_png_rgba(OUTPUT_DIR / "redstarfall_spritesheet.png", sheet_w, sheet_h, sheet_px)
    (OUTPUT_DIR / "animations.json").write_text(
        json.dumps({"cellSize": cell, "palette": "RED_STARFALL_4TONE", "sprites": anim_meta}, indent=2),
        encoding="utf-8",
    )
    print(f"Offline pack complete: {len(keys)} sprites -> {OUTPUT_DIR / 'redstarfall_spritesheet.png'}")


def submit_comfyui(server: str, prompt_text: str, seed: int, width: int, height: int, ref_image: str) -> None:
    wf = json.loads(WORKFLOW_PATH.read_text(encoding="utf-8"))
    wf["3"]["inputs"]["seed"] = seed
    wf["5"]["inputs"]["width"] = width
    wf["5"]["inputs"]["height"] = height
    wf["6"]["inputs"]["text"] = prompt_text
    wf["10"]["inputs"]["image"] = ref_image

    req = urllib.request.Request(
        f"{server}/prompt",
        data=json.dumps({"prompt": wf}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            prompt_id = json.loads(resp.read().decode("utf-8"))["prompt_id"]
    except urllib.error.URLError as exc:
        raise SystemExit(
            f"ComfyUI server not reachable at {server} ({exc}). "
            "Start ComfyUI on port 8188 or run with --offline-pack."
        )

    print(f"Submitted ComfyUI prompt_id={prompt_id}, waiting for completion...")
    for _ in range(120):
        with urllib.request.urlopen(f"{server}/history/{prompt_id}", timeout=10) as resp:
            hist = json.loads(resp.read().decode("utf-8"))
        if prompt_id in hist:
            outputs = hist[prompt_id].get("outputs", {})
            print(f"ComfyUI finished. Outputs: {list(outputs.keys())}")
            return
        time.sleep(1.0)
    raise SystemExit("Timed out waiting for ComfyUI job.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Red Starfall ComfyUI & Pixel-Art Pipeline")
    parser.add_argument("--offline-pack", action="store_true", help="Pack sprites.js into PNG sheet + style_refs")
    parser.add_argument("--server", default="http://127.0.0.1:8188", help="ComfyUI API base URL")
    parser.add_argument("--prompt", default="classic game boy 4-tone pixel art sprite", help="Positive prompt")
    parser.add_argument("--seed", type=int, default=424242, help="KSampler seed")
    parser.add_argument("--width", type=int, default=512, help="Latent width")
    parser.add_argument("--height", type=int, default=512, help="Latent height")
    parser.add_argument("--ref", default="reference_village.jpg", help="Reference image filename")
    args = parser.parse_args()

    if args.offline_pack:
        run_offline_pack()
    else:
        submit_comfyui(args.server, args.prompt, args.seed, args.width, args.height, args.ref)


if __name__ == "__main__":
    main()
