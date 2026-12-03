#!/usr/bin/env python
"""
验收清单 —— 每批内容做完跑一次。

用法：
    node src/build.mjs && python src/verify.py

检查六项（任何一项不为 0 就 FAIL）：
  1. 横向溢出   data-overflow-x 属性（构建时注入的探针会标出来）
  2. 裸 $       KaTeX 没渲染掉的美元符号
  3. 裸命令     文本里残留的 \\int 这类 LaTeX 命令
  4. 字体       内联 base64 字体数量（应为 20）
  5. 外链字体   url(fonts/ 应为 0——相对路径在子目录里必坏
  6. 死链       href 指向不存在的文件
"""
import io, glob, re, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_COUNT = 20

def check(p):
    h = io.open(p, encoding='utf-8').read()
    bad = []

    n = h.count('data-overflow-x="')
    if n: bad.append(f'横向溢出={n}')

    body = h[h.find('<body>'):]
    txt = re.sub(r'<span class="katex">.*?</span></span>', '', body, flags=re.S)
    txt = re.sub(r'<script[\s\S]*?</script>', '', txt)
    txt = re.sub(r'<style[\s\S]*?</style>', '', txt)
    txt = re.sub(r'<[^>]+>', '', txt)
    if txt.count('$'): bad.append(f'泄漏$={txt.count(chr(36))}')
    cmd = len(re.findall(r'\\[a-zA-Z]{2,}', txt))
    if cmd: bad.append(f'泄漏命令={cmd}')

    fc = h.count('data:font/woff2')
    if fc != FONT_COUNT: bad.append(f'字体={fc}(应{FONT_COUNT})')
    if re.search(r'url\(fonts/', h): bad.append('外链字体')

    dead = 0
    for m in re.finditer(r'href="([^"#][^"]*)"', h):
        u = m.group(1)
        if u.startswith(('http', 'mailto')): continue
        t = os.path.normpath(os.path.join(os.path.dirname(p), u.split('?')[0]))
        if not os.path.exists(t): dead += 1
    if dead: bad.append(f'死链={dead}')
    return bad

def main():
    pages = sorted(glob.glob(os.path.join(ROOT, 'courses/*/*/*/index.html')))
    pages.append(os.path.join(ROOT, 'index.html'))
    fail = 0
    print('=' * 66)
    for p in pages:
        rel = os.path.relpath(p, ROOT)
        bad = check(p)
        print(('FAIL ' if bad else 'OK   ') + rel.ljust(46) + (', '.join(bad) if bad else 'pass'))
        fail += 1 if bad else 0
    print('=' * 66)
    print('全部通过' if not fail else f'{fail} 个页面有问题')
    return 1 if fail else 0

if __name__ == '__main__':
    sys.exit(main())