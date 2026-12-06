/* ============================================================
   xa-deck.js · 纸层的拨页交互
   原生，无依赖。只在带 [data-deck] 的元素上工作，
   页面上没有这个属性就整段不执行。

   约定：
     <div class="xa-deck" data-style="stack|stair|up"
          data-motion="flip|toss|pull" data-deck tabindex="0">
       <article class="xa-sheet">…</article>
       …
     </div>
     同级的 .xa-dots / .xa-deckcount 由脚本接管，没有也不报错。

   它只做三件事：给每张纸写 data-d，把飞走的那张挪到队尾，接手势。
   视觉全部在 xa.css 里，脚本不写任何颜色和尺寸。
   ============================================================ */
(function () {
  'use strict';

  var roots = [].slice.call(document.querySelectorAll('[data-deck]'));
  if (!roots.length) return;

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var OUT_MS = reduce ? 0 : 240;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  roots.forEach(function (root) {
    var sheets = [].slice.call(root.querySelectorAll('.xa-sheet'));
    if (sheets.length < 2) return;

    var order = sheets.slice();     // order[0] 永远是最上面那张
    var at = 0;                     // 当前最上面那张的原始序号
    var busy = false;
    var pending = 0;                // 攒着的步数，正数向后，负数向前
    var dots = root.parentNode.querySelector('.xa-dots');
    var count = root.parentNode.querySelector('.xa-deckcount');

    function paint() {
      order.forEach(function (el, k) {
        el.setAttribute('data-d', Math.min(k, 3));
        el.style.zIndex = String(40 - k);
        el.setAttribute('aria-hidden', k === 0 ? 'false' : 'true');
        el.tabIndex = k === 0 ? 0 : -1;
        /* 最底下那张扛整沓纸的阴影，见 xa.css 里的 [data-last] */
        if (k === order.length - 1) el.setAttribute('data-last', '');
        else el.removeAttribute('data-last');
      });
      if (dots) {
        [].forEach.call(dots.children, function (d, k) {
          d.classList.toggle('is-on', k === at);
          if (k === at) d.setAttribute('aria-current', 'true');
          else d.removeAttribute('aria-current');
        });
      }
      if (count) count.textContent = pad(at + 1) + ' / ' + pad(sheets.length);
    }

    /* 拨一格。忙的时候不丢事件，攒进 pending，
       上一步落位就接着走。所以快滚能连着翻，慢滚还是一格一张 */
    function step(dir) {
      if (busy) { pending += dir; return; }
      busy = true;

      if (dir > 0) {
        var top = order[0];
        top.classList.add('is-out');
        setTimeout(function () {
          top.classList.remove('is-out');
          top.style.transition = 'none';
          order.shift();
          order.push(top);
          at = (at + 1) % sheets.length;
          paint();
          void top.offsetWidth;        // 强制回流，否则下面这行不生效
          top.style.transition = '';
          settle();
        }, OUT_MS);
      } else {
        var back = order.pop();
        order.unshift(back);
        at = (at - 1 + sheets.length) % sheets.length;
        back.classList.add('is-out');
        back.style.transition = 'none';
        paint();
        requestAnimationFrame(function () {
          back.style.transition = '';
          requestAnimationFrame(function () {
            back.classList.remove('is-out');
          });
        });
        setTimeout(settle, OUT_MS + 60);
      }

      function settle() {
        busy = false;
        if (!pending) return;
        var d = pending > 0 ? 1 : -1;
        pending -= d;
        step(d);
      }
    }

    /* ── 滚轮 ──
       一次一格。delta 太小的惯性尾巴不管，免得一张卡被拨过去好几次 */
    root.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaY) < 3) return;
      e.preventDefault();
      step(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });

    /* ── 拖拽 / 手指滑 ──
       touch-action 已经放开横向，所以这里只判横向位移。
       30px 就算一次，手指划一小段就换页，不用拖着走半个卡片。
       跟手系数 0.85，纸几乎贴着手指动，松手弹回也不突兀。
       竖向占主导的手势让给页面滚动，否则手一斜就把页翻过去了 */
    var dragFrom = null;
    var dragFromY = null;
    var top0 = null;

    root.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      top0 = order[0];
      dragFrom = e.clientX;
      dragFromY = e.clientY;
      root.setPointerCapture(e.pointerId);
    });

    root.addEventListener('pointermove', function (e) {
      if (dragFrom === null || busy) return;
      var dx = e.clientX - dragFrom;
      var dy = e.clientY - dragFromY;
      if (Math.abs(dy) > Math.abs(dx)) {
        top0.style.setProperty('--drag', '0px');
        return;
      }
      top0.style.setProperty('--drag', (dx * 0.85) + 'px');
    });

    function endDrag(e) {
      if (dragFrom === null) return;
      var dx = e.clientX - dragFrom;
      var dy = e.clientY - dragFromY;
      dragFrom = null;
      dragFromY = null;
      if (top0) top0.style.removeProperty('--drag');
      if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) && top0) {
        dx < 0 ? step(1) : step(-1);
      }
      top0 = null;
    }
    root.addEventListener('pointerup', endDrag);
    root.addEventListener('pointercancel', endDrag);

    /* ── 键盘。牌堆本身可聚焦，方向键翻，Home 回第一张 ── */
    root.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (k === 'ArrowUp' || k === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (k === 'Home') { e.preventDefault(); goTo(0); }
    });

    /* 点圆点。一次挪一格，最多三格，看上去像手翻过去而不是瞬移 */
    function goTo(target) {
      var d = (target - at + sheets.length) % sheets.length;
      if (d === 0) return;
      if (d > sheets.length - d) d -= sheets.length;   // 走近路
      var n = Math.abs(d);
      var dir = d > 0 ? 1 : -1;
      (function tick() {
        if (n <= 0) return;
        n -= 1;
        step(dir);
        setTimeout(tick, OUT_MS + 50);
      })();
    }

    if (dots) {
      [].forEach.call(dots.children, function (d, k) {
        d.addEventListener('click', function () { goTo(k); });
      });
    }

    paint();
  });
})();
