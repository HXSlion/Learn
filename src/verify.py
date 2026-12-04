#!/usr/bin/env python
"""
验收清单 —— 每批内容做完跑一次。

用法：
    node src/build.mjs && python src/verify.py

检查七项（任何一项不为 0 就 FAIL）：
  1. 横向溢出   data-overflow-x 属性（构建时注入的探针会标出来）
  2. 裸 $       KaTeX 没渲染掉的美元符号
  3. 裸命令     文本里残留的 LaTeX 反斜杠命令
  4. 字体       内联 base64 字体数量（应为 20）
  5. 外链字体   url(fonts/ 应为 0——相对路径在子目录里必坏）
  6. 死链       href 指向不存在的文件
  7. 全页溢出   动作底板探出卡片外，1-6 项查不到，必须单独查

关于第 7 项为什么拆成三小项：
页面运行时才知道真实滚动宽度，静态文件里读不到那个数。所以查三件静态能查的事：
  a) 探针必须在页面上（防止被删掉后静默失效）
  b) 页面里不能残留 data-doc-overflow 属性（有值就是真溢出过）
  c) 抽屉探出量必须小于栅格间距（几何约束，超了必然出滚动条）
a 和 b 拦不住"改坏了 CSS"这类回归，c 才是真正有效的那一条。
"""
import io, glob, re, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_COUNT = 20
SG = os.path.join(ROOT, 'styleguide')


def doc_overflow_geometry():
    """书签展开时伸出卡片右缘多少 vs 栅格间距。

    真实的溢出风险发生在桌面：卡片右侧是 --gap（26px）的栅格间隙，
    书签伸出超过这个值就会压进间隙，压过头就撑出横向滚动条。

    探出量 = 书签 right 负值的绝对值 - 收起时的 translateX 偏移。
    （right:-38px 且 translateX(-18px) 时，展开状态右缘在卡片外 38px，
      收起状态在 20px。）

    只取桌面规则：手机断点里的几何是按屏幕边距单独算的，
    实测 390 宽 scrollWidth == innerWidth，不出滚动条。
    """
    tokens = io.open(os.path.join(SG, 'tokens.css'), encoding='utf-8').read()
    m = re.search(r'--gap:\s*(\d+)px', tokens)
    gap = int(m.group(1)) if m else 26

    reveal_p = os.path.join(SG, 'reveal.css')
    if not os.path.exists(reveal_p):
        return 0
    css = io.open(reveal_p, encoding='utf-8').read()
    # 只看 @media 之前的部分（桌面规则）
    media = css.find('@media (max-width:860px)')
    desk = css[:media] if media > 0 else css

    bad = 0
    for blk in re.finditer(r'\.tray\{([^}]*)\}', desk):
        body = blk.group(1)
        r = re.search(r'right:\s*-(\d+)px', body)
        if not r:
            continue
        out = int(r.group(1))
        t = re.search(r'translateX\(-(\d+)px\)', body)
        # 展开时是 translateX(0)，所以探出量就是 right 的绝对值
        if out > gap:
            bad += 1
    return bad


def check(p, need_probe=True, light=False):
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

    # 设置页是手写的独立页面，不是内容页：不内联 KaTeX 字体、不注探针。
    # 只查死链和裸符号——它一样会链错。
    if not light:
        fc = h.count('data:font/woff2')
        if fc != FONT_COUNT: bad.append(f'字体={fc}(应{FONT_COUNT})')
        if re.search(r'url\(fonts/', h): bad.append('外链字体')

    dead = 0
    for m in re.finditer(r'href="([^"#][^"]*)"', h):
        u = m.group(1)
        if u.startswith(('http', 'mailto')): continue
        # 锚点（#palette）与查询串是页内定位，去掉后才是要检查的文件路径
        t = os.path.normpath(os.path.join(os.path.dirname(p), u.split('?')[0].split('#')[0]))
        if not os.path.exists(t): dead += 1
    if dead: bad.append(f'死链={dead}')

    # 第七项：全页溢出（设置页没有探针，跳过）
    if not light:
        if need_probe and 'data-doc-overflow' not in h:
            bad.append('缺全页溢出探针')
        hits = len(re.findall(r'data-doc-overflow="', h))
        if hits: bad.append(f'全页溢出={hits}')
    return bad


def main():
    bad_geo = doc_overflow_geometry()
    pages = sorted(glob.glob(os.path.join(ROOT, 'courses/*/*/*/index.html')))
    pages.append(os.path.join(ROOT, 'index.html'))
    # 设置页是手写的独立页面，不是构建产物；但它也带链接，
    # 不进这个列表的话，它的死链永远不会被发现
    settings = os.path.join(ROOT, 'settings.html')
    if os.path.exists(settings):
        pages.append(settings)
    fail = 0
    print('=' * 66)
    for p in pages:
        rel = os.path.relpath(p, ROOT)
        bad = check(p, light=rel.endswith('settings.html'))
        print(('FAIL ' if bad else 'OK   ') + rel.ljust(46) + (', '.join(bad) if bad else 'pass'))
        fail += 1 if bad else 0
    print('=' * 66)
    if bad_geo:
        print(f'FAIL 抽屉探出量 >= 栅格间距（{bad_geo} 处），桌面端会出横向滚动条')
        fail += 1
    else:
        print('OK   抽屉探出量 < 栅格间距（不会撑出横向滚动条）')
    print('全部通过' if not fail else f'{fail} 处有问题')
    return 1 if fail else 0


if __name__ == '__main__':
    sys.exit(main())