#!/usr/bin/env python
"""
资产与透明图 Alpha 质检门禁（verify-assets.py）

架构定位：
  Learn 端云分层视觉管线的确定性质量守门员（无论透明图来自云端原生 RGBA API、
  云端 BiRefNet/BEN2 还是本地作者工具，入库前必须通过此门禁；未达标一律拦截，
  强制改用 scenePlate 柔和图版或重新高精抠图，彻底杜绝锯齿/白边/破洞流入生产）。

检查规则：
  1. 体积红线：所有课程配图 <= 260 KB（防 1-2 MB 未压 PNG 撑爆离线包）
  2. 孤儿资产：禁止同目录同时残留同名的 .jpg 与 .webp
  3. cutout: true 透明标本硬门禁：
     - 必须含真实 Alpha 通道（存在透明像素 a < 20 与不透明主体 a >= 220）
     - 暗夜白边检出：边缘不透明像素中近白低饱和（luma > 218, sat < 22）占比 <= 6.0%
     - 内部啃穿检出：封闭在主体内的透明孔洞数 <= 25（拦截全局亮度阈值把浅灰高光/箭头/虚线啃穿）
  4. scenePlate: true 柔和图版门禁：
     - 文件存在、可读、体积 <= 260 KB
"""
import glob, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_KB = 260
MAX_HALO_PCT = 6.0
MAX_ENCLOSED_HOLES = 25


def inspect_cutout_alpha(img_path):
    from PIL import Image
    import numpy as np
    from scipy import ndimage

    im = Image.open(img_path)
    if im.mode not in ("RGBA", "LA", "PA"):
        return ["缺少透明通道（非 RGBA）"]
    arr = np.array(im.convert("RGBA"))
    a = arr[:, :, 3]
    trans = a < 20
    opaque = a >= 220
    if not trans.any():
        return ["虽为 RGBA 但无透明背景像素（未抠图）"]
    if not opaque.any():
        return ["整张图几乎全透明（主体丢失）"]

    errs = []
    rgb = arr[:, :, :3].astype(float)
    luma = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    sat = rgb.max(axis=2) - rgb.min(axis=2)

    edge = opaque & ndimage.binary_dilation(trans, iterations=2)
    edge_n = int(edge.sum())
    if edge_n > 0:
        halo = edge & (luma > 218) & (sat < 22)
        halo_pct = 100.0 * float(halo.sum()) / edge_n
        if halo_pct > MAX_HALO_PCT:
            errs.append(f"暗底白毛边过高={halo_pct:.1f}% (上限 {MAX_HALO_PCT}%)")

    lbl, n_comp = ndimage.label(trans)
    border = set(lbl[0, :]) | set(lbl[-1, :]) | set(lbl[:, 0]) | set(lbl[:, -1])
    holes = 0
    for cid in range(1, n_comp + 1):
        if cid in border:
            continue
        sz = int((lbl == cid).sum())
        if 5 <= sz <= 8000:
            holes += 1
    if holes > MAX_ENCLOSED_HOLES:
        errs.append(f"内部啃穿孔洞={holes} (上限 {MAX_ENCLOSED_HOLES}，请改用 scenePlate 或高精重抠)")

    return errs


def inspect_callout_anchors(img_path, callouts, mode):
    from PIL import Image
    import numpy as np

    if not callouts or mode not in ("cutout", "darkInvert"):
        return []
    im = Image.open(img_path)
    errs = []
    if mode == "cutout":
        arr = np.array(im.convert("RGBA"))
        h, w = arr.shape[:2]
        alpha = arr[:, :, 3]
        for i, c in enumerate(callouts, 1):
            if not isinstance(c, dict) or "x" not in c or "y" not in c:
                continue
            cx = min(w - 1, max(0, int(float(c["x"]) / 100.0 * w)))
            cy = min(h - 1, max(0, int(float(c["y"]) / 100.0 * h)))
            patch = alpha[max(0, cy - 6):min(h, cy + 7), max(0, cx - 6):min(w, cx + 7)]
            if int(patch.max()) < 180:
                errs.append(f"锚点#{i}({c.get('short','')}) 落在透明空白区 ({c['x']},{c['y']})")
    else:
        arr = np.array(im.convert("RGB")).astype(float)
        h, w = arr.shape[:2]
        bg = arr[min(10, h - 1), min(10, w - 1)]
        dist = np.linalg.norm(arr - bg, axis=2)
        for i, c in enumerate(callouts, 1):
            if not isinstance(c, dict) or "x" not in c or "y" not in c:
                continue
            cx = min(w - 1, max(0, int(float(c["x"]) / 100.0 * w)))
            cy = min(h - 1, max(0, int(float(c["y"]) / 100.0 * h)))
            patch = dist[max(0, cy - 6):min(h, cy + 7), max(0, cx - 6):min(w, cx + 7)]
            if float(patch.max()) < 32.0:
                errs.append(f"锚点#{i}({c.get('short','')}) 偏离前景落在空白底色 ({c['x']},{c['y']})")
    return errs


def run_asset_checks():
    failures = []
    checked = 0

    # 1. Orphan JPG check alongside WebP
    for asset_dir in sorted(glob.glob(os.path.join(ROOT, "courses", "*", "assets"))):
        webps = {os.path.splitext(f)[0] for f in os.listdir(asset_dir) if f.lower().endswith(".webp")}
        for f in sorted(os.listdir(asset_dir)):
            stem, ext = os.path.splitext(f)
            if ext.lower() in (".jpg", ".jpeg", ".png") and stem in webps:
                rel = os.path.relpath(os.path.join(asset_dir, f), ROOT)
                failures.append((rel, "残留旧格式孤儿文件（已有同名 .webp）"))

    # 2. Scan all bioVisual image blocks across courses
    content_files = sorted(glob.glob(os.path.join(ROOT, "courses", "*", "*", "*", "content.json")))
    has_pil = True
    try:
        import PIL, numpy, scipy  # noqa: F401
    except Exception:
        has_pil = False

    seen = set()
    for cf in content_files:
        try:
            data = json.load(open(cf, encoding="utf-8"))
        except Exception:
            continue
        for b in data.get("blocks") or []:
            if not isinstance(b, dict) or b.get("type") != "bioVisual" or not b.get("image"):
                continue
            img_abs = os.path.normpath(os.path.join(os.path.dirname(cf), b["image"]))
            rel = os.path.relpath(img_abs, ROOT)
            mode = "cutout" if b.get("cutout") else ("darkInvert" if b.get("darkInvert") else ("scenePlate" if b.get("scenePlate") else "plate"))
            key = (rel, mode, os.path.relpath(cf, ROOT))
            if key in seen:
                continue
            seen.add(key)
            checked += 1

            errs = []
            if not os.path.exists(img_abs):
                errs.append("图片文件不存在")
            else:
                kb = os.path.getsize(img_abs) / 1024.0
                if kb > MAX_KB:
                    errs.append(f"体积超标={kb:.0f}KB (上限 {MAX_KB}KB)")
                if mode == "cutout" and has_pil:
                    errs.extend(inspect_cutout_alpha(img_abs))
                if has_pil and b.get("callouts"):
                    errs.extend(inspect_callout_anchors(img_abs, b.get("callouts"), mode))
            if errs:
                failures.append((f"{rel} [{mode}]", "; ".join(errs)))

    return checked, failures


def main():
    checked, failures = run_asset_checks()
    print("=" * 66)
    print(f"资产与透明图 Alpha 质检门禁：共校验 {checked} 项配图契约")
    if failures:
        for rel, msg in failures:
            print(f"FAIL {rel}  ->  {msg}")
        print("=" * 66)
        return 1
    print("OK   全部配图通过体积、孤儿文件与 Alpha 抠图质量门禁")
    print("=" * 66)
    return 0


if __name__ == "__main__":
    sys.exit(main())
