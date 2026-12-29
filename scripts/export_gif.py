#!/usr/bin/env python3
"""Export custom transparent GIFs from assets/atoms404-atlas.png."""

import argparse
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ATLAS_IMG = ROOT / "assets" / "atoms404-atlas.png"
ATLAS_JSON = ROOT / "assets" / "atlas.json"


def rgba_to_gif_frame(im_rgba: Image.Image) -> Image.Image:
    alpha = im_rgba.getchannel("A")
    rgb = im_rgba.convert("RGB").quantize(
        colors=255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE
    )
    mask = Image.eval(alpha, lambda a: 255 if a <= 128 else 0)
    rgb.paste(255, mask)
    rgb.info["transparency"] = 255
    return rgb


def main() -> None:
    meta = json.loads(ATLAS_JSON.read_text())
    available = ", ".join(meta["poses"].keys())

    parser = argparse.ArgumentParser(
        description="Build a transparent GIF from Atoms-404 sprite poses."
    )
    parser.add_argument(
        "--poses",
        required=True,
        help=f"Comma-separated pose names (available: {available})",
    )
    parser.add_argument(
        "--ms",
        type=int,
        default=320,
        help="Frame duration in milliseconds (default: 320)",
    )
    parser.add_argument(
        "--out",
        default="custom-atoms404.gif",
        help="Output GIF path (default: custom-atoms404.gif)",
    )
    args = parser.parse_args()

    atlas = Image.open(ATLAS_IMG).convert("RGBA")
    cw, ch = meta["cellWidth"], meta["cellHeight"]

    frames = []
    for name in [p.strip() for p in args.poses.split(",") if p.strip()]:
        if name not in meta["poses"]:
            raise SystemExit(f"Unknown pose '{name}'. Available: {available}")
        pos = meta["poses"][name]
        x0, y0 = pos["col"] * cw, pos["row"] * ch
        crop = atlas.crop((x0, y0, x0 + cw, y0 + ch))
        frames.append(rgba_to_gif_frame(crop))

    if not frames:
        raise SystemExit("No poses provided.")

    frames[0].save(
        args.out,
        save_all=True,
        append_images=frames[1:],
        duration=args.ms,
        loop=0,
        disposal=2,
        transparency=255,
        optimize=False,
    )
    print(f"Saved {args.out} ({len(frames)} frames)")


if __name__ == "__main__":
    main()
