#!/usr/bin/env python
"""
验收清单 —— 每批内容做完跑一次。

用法：
    node src/build.mjs && python src/verify.py

检查十三项（任何一项不为 0 就 FAIL）：
  1. 横向溢出   data-overflow-x 属性（构建时注入的探针会标出来）
  2. 裸 $       KaTeX 没渲染掉的美元符号
  3. 裸命令     文本里残留的 LaTeX 反斜杠命令
  4. 字体       内联 base64 字体数量（应为 20，纯文本轻量页除外）
  5. 外链字体   url(fonts/ 应为 0——相对路径在子目录里必坏）
  6. 死链       href 指向不存在的文件
  7. 全页溢出   文档级 data-doc-overflow 探针必须存在且为 0
  8. 反色胶囊   严禁在控件/分段器里写死 --thumb-bg/background: var(--ink)
  9. 原生提示   正文内严禁出现丑陋的原生 OS title="..." 弹窗属性
 10. 彩色表情   正文内严禁混入彩色 Emoji（统一用 2px 线性 SVG 图标）
 11. WebKit护盾 严禁 Chromium 独占折叠/裸 user-select/裸 touch-action/硬编码 0.016 步进
 12. 资产       体积与 cutout Alpha 抠图质检
 13. Markdown   正文不得泄漏成对粗体或行内代码标记
"""
from html import unescape
import io, glob, re, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_COUNT = 20


def check(p, need_probe=True, light=False):
    h = io.open(p, encoding='utf-8').read()
    bad = []

    n = h.count('data-overflow-x="')
    if n: bad.append(f'横向溢出={n}')

    body_idx = h.find('<body')
    body = h[body_idx:] if body_idx >= 0 else h
    txt = re.sub(r'<annotation[^>]*>[\s\S]*?</annotation>', '', body)
    txt = re.sub(r'<math[\s\S]*?</math>', '', txt)
    txt = re.sub(r'<script[\s\S]*?</script>', '', txt)
    txt = re.sub(r'<style[\s\S]*?</style>', '', txt)
    txt = re.sub(r'<svg[\s\S]*?</svg>', '', txt)
    txt = re.sub(r'<pre[^>]*>[\s\S]*?</pre>', '', txt)
    txt = re.sub(r'<code[^>]*>[\s\S]*?</code>', '', txt)
    txt_plain = re.sub(r'<[^>]+>', '', txt)
    if txt_plain.count('$'): bad.append(f'泄漏$={txt_plain.count(chr(36))}')
    cmd = len(re.findall(r'\\[a-zA-Z]{2,}', txt_plain))
    if cmd: bad.append(f'泄漏命令={cmd}')

    # 复用剔除脚本、样式、SVG、数学源码和代码块后的正文，覆盖 HTML 实体。
    markdown = re.search(r'\*\*.+?\*\*|`[^`\n]+`', unescape(txt_plain))
    if markdown:
        bad.append(f'泄漏Markdown={markdown.group()[:72]!r}')

    # 轻量页（如纯文本说明页）不内联 KaTeX 字体，其余全部检查
    if not light:
        fc = h.count('data:font/woff2')
        if fc != FONT_COUNT: bad.append(f'字体={fc}(应{FONT_COUNT})')
        if re.search(r'url\(fonts/', h): bad.append('外链字体')

    dead = 0
    h_noscript = re.sub(r'<script[\s\S]*?</script>', '', h)
    for m in re.finditer(r'(?<![\w-])(?:data-)?href="([^"#][^"]*)"', h_noscript):
        u = m.group(1)
        if u.startswith(('http', 'mailto', 'data:')): continue
        # 锚点（#palette）与查询串是页内定位，去掉后才是要检查的文件路径
        t = os.path.normpath(os.path.join(os.path.dirname(p), u.split('?')[0].split('#')[0]))
        if not os.path.exists(t): dead += 1
    if dead: bad.append(f'死链={dead}')

    # 第七项：全页溢出探针
    if need_probe and 'data-doc-overflow' not in h:
        bad.append('缺全页溢出探针')
    hits = len(re.findall(r'data-doc-overflow="', h))
    if hits: bad.append(f'全页溢出={hits}')

    # 第八项：禁止反色胶囊（排除历史 .xa-ink 整卡反色类）
    inv_hits = 0
    for st in re.finditer(r'<style>([\s\S]*?)</style>', h):
        css_blk = st.group(1)
        css_no_xaink = re.sub(r'\.xa-ink\s*\{[^}]*\}', '', css_blk)
        inv_hits += len(re.findall(r'(--thumb-bg|background(?:-color)?)\s*:\s*var\(--ink\)', css_no_xaink))
    if inv_hits: bad.append(f'反色胶囊={inv_hits}')

    # 第九项：禁止正文内原生 OS title="..." 提示弹窗
    if re.search(r'\stitle="[^"]+"', txt):
        bad.append('原生title提示')

    # 第十项：禁止正文内彩色 Emoji
    emojis = re.findall(r'[\U0001F300-\U0001FAFF]', txt_plain)
    if emojis: bad.append(f'彩色Emoji={len(emojis)}')

    # 第十一项：WebKit / iPadOS Safari 兼容护盾
    wk_issues = []
    for st in re.finditer(r'<style>([\s\S]*?)</style>', h):
        css_clean = re.sub(r'/\*[\s\S]*?\*/', '', st.group(1))
        if re.search(r'interpolate-size\s*:\s*allow-keywords|::details-content', css_clean):
            wk_issues.append('Chromium独占折叠')
        if re.search(r'@property\s+--vt-', css_clean):
            wk_issues.append('VT自定义属性插值')
        # 逐条声明块检查：user-select:none 必配 -webkit-user-select:none；touch-action:none 必配 -webkit-touch-callout:none
        bare_us = 0
        bare_ta = 0
        for blk in re.findall(r'\{([^{}]+)\}', css_clean):
            if re.search(r'(?<!-)user-select\s*:\s*none', blk) and not re.search(r'-webkit-user-select\s*:\s*none', blk):
                bare_us += 1
            if re.search(r'touch-action\s*:\s*none', blk) and not re.search(r'-webkit-touch-callout\s*:\s*none', blk):
                bare_ta += 1
        if bare_us: wk_issues.append(f'裸user-select={bare_us}')
        if bare_ta: wk_issues.append(f'裸touch-action={bare_ta}')
    for sc in re.finditer(r'<script(?![^>]*application/json)[^>]*>([\s\S]*?)</script>', h):
        if re.search(r'\bt\s*\+=\s*0\.016\b', sc.group(1)):
            wk_issues.append('硬编码0.016步进')
    if wk_issues:
        bad.append('WebKit:' + '+'.join(sorted(set(wk_issues))))
    return bad


def main():
    pages = sorted(glob.glob(os.path.join(ROOT, 'courses/*/*/*/index.html')))
    pages.extend(sorted(glob.glob(os.path.join(ROOT, 'courses/*/index.html'))))
    pages.extend(sorted(glob.glob(os.path.join(ROOT, 'courses/*/glossary.html'))))
    pages.extend(sorted(glob.glob(os.path.join(ROOT, 'courses/*/exam-*.html'))))
    pages.extend(sorted(glob.glob(os.path.join(ROOT, 'courses/*/*/*/ask/*.html'))))
    pages.append(os.path.join(ROOT, 'index.html'))
    for extra in ('review.html', 'settings.html', 'plugin-guide.html', os.path.join('design', 'playground', 'index.html')):
        ep = os.path.join(ROOT, extra)
        if os.path.exists(ep):
            pages.append(ep)
    fail = 0
    print('=' * 66)
    for p in pages:
        rel = os.path.relpath(p, ROOT)
        bad = check(p, light=rel.endswith('plugin-guide.html'))
        print(('FAIL ' if bad else 'OK   ') + rel.ljust(46) + (', '.join(bad) if bad else 'pass'))
        fail += 1 if bad else 0
    print('=' * 66)
    # 第十二项：资产体积与 cutout Alpha 抠图质检门禁
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import importlib
        va = importlib.import_module('verify-assets')
        checked, asset_fails = va.run_asset_checks()
        if asset_fails:
            for rel, msg in asset_fails:
                print('FAIL ' + rel.ljust(46) + msg)
                fail += 1
        else:
            print(f'OK   assets ({checked} 张配图通过体积/孤儿/Alpha质检门禁)')
    except Exception as e:
        print(f'FAIL verify-assets 执行异常: {e}')
        fail += 1
    print('=' * 66)
    print('全部通过' if not fail else f'{fail} 处有问题')
    return 1 if fail else 0


if __name__ == '__main__':
    sys.exit(main())