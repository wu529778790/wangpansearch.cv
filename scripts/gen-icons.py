#!/usr/bin/env python3
"""
生成品牌图标与社交分享图（一次性工具，产物已提交进仓库）

为什么用 Python/PIL：本机没有 rsvg-convert / ImageMagick，qlmanage 渲染 SVG
在无 GUI 会话下不产出文件。PIL 能画形状 + 用系统字体写字，足够生成
1024 源图再等比降采样（PIL 的 resize 带抗锯齿，边缘比直接画小图干净）。

用法：python3 scripts/gen-icons.py
产物：public/icons/logo.svg（手写，非本脚本）、apple-touch-icon.png、
      pwa-192.png、pwa-512.png、pwa-maskable-512.png、public/og.png
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "public" / "icons"
BASE = 1024
SS = 4  # 超采样倍数

INDIGO = (79, 70, 229)
VIOLET = (124, 58, 237)


def gradient(size: int) -> Image.Image:
    """对角线渐变（左上靛蓝 → 右下紫罗兰）"""
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size - 2)
            px[x, y] = (
                round(INDIGO[0] + (VIOLET[0] - INDIGO[0]) * t),
                round(INDIGO[1] + (VIOLET[1] - INDIGO[1]) * t),
                round(INDIGO[2] + (VIOLET[2] - INDIGO[2]) * t),
            )
    return img


def rounded_mask(size: int, inset: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (inset, inset, size - inset, size - inset), radius=radius, fill=255
    )
    return mask


def draw_glyph(draw: ImageDraw.ImageDraw, size: int, scale: float, full_bleed: bool) -> None:
    """放大镜 + 三行结果条；scale 控制内容占比（maskable 需要留安全边距）"""
    s = size * scale / BASE
    cx, cy = size / 2 - 40 * s, size / 2 - 40 * s
    r = 196 * s
    ring = 64 * s

    draw.ellipse(
        (cx - r, cy - r, cx + r, cy + r), outline=(255, 255, 255, 255), width=round(ring)
    )

    # 手柄（圆角线）
    x1, y1 = cx + r * 0.72, cy + r * 0.72
    x2, y2 = cx + r * 1.55, cy + r * 1.55
    handle = round(74 * s)
    draw.line((x1, y1, x2, y2), fill=(255, 255, 255, 255), width=handle)
    for (px_, py_) in ((x1, y1), (x2, y2)):
        draw.ellipse(
            (px_ - handle / 2, py_ - handle / 2, px_ + handle / 2, py_ + handle / 2),
            fill=(255, 255, 255, 255),
        )

    # 镜片内的结果条（象征"搜到的列表"）
    bar_h = round(34 * s)
    gaps = 62 * s
    widths = (150 * s, 118 * s, 84 * s)
    start_y = cy - gaps
    for i, w in enumerate(widths):
        top = start_y + i * gaps - bar_h / 2
        draw.rounded_rectangle(
            (cx - w / 2, top, cx + w / 2, top + bar_h),
            radius=bar_h / 2,
            fill=(255, 255, 255, 235),
        )


def build_icon(size: int, *, radius_ratio: float, full_bleed: bool, scale: float) -> Image.Image:
    big = BASE * SS
    box = gradient(big)
    layer = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    draw_glyph(draw, big, scale, full_bleed)
    if not full_bleed:
        box = box.convert("RGBA")
        box.putalpha(rounded_mask(big, inset=32 * SS, radius=int(big * radius_ratio)))
    out = Image.alpha_composite(box, layer) if not full_bleed else Image.alpha_composite(
        box.convert("RGBA"), layer
    )
    return out.resize((size, size), Image.LANCZOS)


def build_og() -> Image.Image:
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), (11, 16, 32))
    draw = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        draw.line(
            (0, y, w, y),
            fill=(
                round(11 + 20 * t),
                round(16 + 14 * t),
                round(32 + 40 * t),
            ),
        )

    icon = build_icon(160, radius_ratio=0.22, full_bleed=False, scale=0.92)
    img.paste(icon, (96, 210), icon)

    # 按优先级找一个能打开的中文字体：macOS 的 PingFang.ttc 在本机 PIL 下打不开
    # （read-only 系统字体），退到 Hiragino Sans GB（同样是无衬线黑体，视觉接近）。
    font_paths = [
        "/System/Library/Fonts/Hiragino Sans GB.ttc",
        "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    ]
    title_font = body_font = None
    for path in font_paths:
        try:
            title_font = ImageFont.truetype(path, 74)
            body_font = ImageFont.truetype(path, 34)
            break
        except OSError:
            continue

    if title_font and body_font:
        draw.text((300, 236), "云盘搜", font=title_font, fill=(255, 255, 255))
        draw.text(
            (300, 336),
            "网盘搜索 · 一个搜索框查遍夸克/百度/迅雷",
            font=body_font,
            fill=(199, 210, 254),
        )
        draw.text(
            (300, 392),
            "公开分享资源聚合，搜到即跳转保存",
            font=body_font,
            fill=(148, 163, 184),
        )
    return img


def main() -> None:
    ICONS.mkdir(parents=True, exist_ok=True)
    build_icon(512, radius_ratio=0.22, full_bleed=False, scale=1.0).save(ICONS / "pwa-512.png")
    build_icon(192, radius_ratio=0.22, full_bleed=False, scale=1.0).save(ICONS / "pwa-192.png")
    build_icon(180, radius_ratio=0.22, full_bleed=False, scale=1.0).save(
        ICONS / "apple-touch-icon.png"
    )
    # maskable：整块铺满（不透明），内容缩到 78% 留在安全区内
    build_icon(512, radius_ratio=0, full_bleed=True, scale=0.78).save(
        ICONS / "pwa-maskable-512.png"
    )
    build_og().save(ROOT / "public" / "og.png")
    print("icons + og.png 已生成")


if __name__ == "__main__":
    main()
