/* ============================================
   Learn · 卡片书签交互
   构建时整段内嵌进页面，运行时不发额外请求。

   三端统一：把卡片往左拖一点（磁吸），书签从卡片底下露出来。
   点书签执行动作，卡片自动滑回原位。
   ============================================ */
(function () {
  var COPY = window.__LEARN_COPY || [];
  var META = window.__LEARN_META || {};
  var CFG = loadCfg();

  /* ── 设置 ── */
  function loadCfg() {
    var d = { includeHead: true, intro: "", footer: "我的问题" };
    try {
      var s = localStorage.getItem("learn.copyCfg");
      if (s) {
        var o = JSON.parse(s);
        if (o && typeof o === "object") {
          for (var k in d) if (typeof o[k] === typeof d[k]) d[k] = o[k];
        }
      }
    } catch (e) {}
    return d;
  }
  window.__learnSaveCfg = function (o) {
    try { localStorage.setItem("learn.copyCfg", JSON.stringify(o)); } catch (e) {}
    CFG = o;
    flash("已保存");
  };
  window.__learnCfg = function () { return CFG; };

  /* 复制出去的内容 = 抬头（可选）+ 提示语（可选）+ 正文 + 结尾（可选） */
  function compose(idx) {
    var parts = [];
    if (CFG.includeHead && META.head) parts.push(META.head);
    if (CFG.intro) { parts.push(""); parts.push(CFG.intro); }
    if (parts.length) parts.push("");
    parts.push(COPY[idx] || "");
    if (CFG.footer) { parts.push(""); parts.push(CFG.footer); }
    return parts.join(String.fromCharCode(10));
  }

  /* ── 反馈 ── */
  function flash(msg) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove("on"); }, 1800);
  }

  function fallbackBox(text) {
    var d = document.createElement("div");
    d.className = "copybox";
    d.innerHTML = "<p>浏览器不允许直接写剪贴板。已全选，按 Ctrl+C 复制。</p>";
    var ta = document.createElement("textarea");
    ta.value = text; ta.rows = 10;
    var btn = document.createElement("button");
    btn.textContent = "关闭";
    btn.onclick = function () { d.remove(); };
    d.appendChild(ta); d.appendChild(btn);
    document.body.appendChild(d);
    ta.focus(); ta.select();
  }

  function copyToClipboard(text, okText) {
    if (!text) return;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(function () { flash(okText); })
        .catch(function () { legacy(text, okText); });
      return;
    }
    legacy(text, okText);
  }

  function legacy(text, okText) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;top:-9999px;left:0;opacity:0";
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    if (ok) flash(okText); else fallbackBox(text);
  }

  /* ── 开合 ── */
  var SHIFT = 0;   /* 当前平台的位移量，resize 时重算 */

  function readShift() {
    var raw = getComputedStyle(document.documentElement).getPropertyValue("--reveal-shift").trim();
    SHIFT = parseInt(raw, 10) || (window.matchMedia("(max-width:860px)").matches ? 28 : 24);
  }
  readShift();

  function closeAll(except) {
    var bs = document.querySelectorAll(".block.is-open");
    for (var i = 0; i < bs.length; i++) if (bs[i] !== except) bs[i].classList.remove("is-open");
  }

  /* 抑制 hover 展开，直到指针离开这张卡片。
   *
   * 为什么必须存在：展开/收起的触发源是 :hover，而「点按钮」「拖回去」
   * 这两个动作结束时指针都还停在触发区里。不抑制就会「刚关上又弹开」。
   *
   * 为什么不用定时：定时 350ms 太短（手还停在那儿），太长（想再打开要点两次）。
   * 用「指针离开」这个事件最准 —— 指针不走就一直关着。
   * 3s 兜底只为防止指针移出窗口没触发 leave。 */
  function suppress(w) {
    w.classList.add("just-closed");
    clearTimeout(w._jcTimer);
    w._jcTimer = setTimeout(function () { w.classList.remove("just-closed"); }, 3000);
  }

  function openBlock(w) {
    closeAll(w);
    w.classList.add("is-open");
    openY = window.scrollY;
  }

  /* 动作按钮：先执行，再让卡片滑回去 */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".tray button");
    if (!btn) return;
    var wrap = btn.closest(".block");
    if (!wrap) return;
    var idx = Number(wrap.getAttribute("data-idx"));
    var act = btn.getAttribute("data-act");
    if (act === "copy") copyToClipboard(compose(idx), "已复制");
    else if (act === "ask") copyToClipboard(compose(idx), "已复制，去粘贴给 AI");
    wrap.classList.remove("is-open");
    btn.blur();
    suppress(wrap);
  });

  /* ── 核心：拖动卡片左移，磁吸露出书签 ──
   * 三端同一套。只接管横向手势：
   *   - 10px 内不判定方向（避免误触）
   *   - 横向要大于纵向的 1.3 倍才认，否则当纵向滚动
   *   - 判定为横向之后才 preventDefault，纵向滚动不受影响
   */
  var drag = null;
  var openY = 0;

  document.addEventListener("pointerdown", function (e) {
    var block = e.target.closest && e.target.closest(".block");
    if (!block) return;
    if (e.target.closest("summary, a, button")) return;   /* 点交互元素不抢 */
    if (window.getSelection && String(getSelection())) return;  /* 拖选文字不抢 */
    drag = {
      block: block,
      card: block.firstElementChild,
      x: e.clientX, y: e.clientY,
      dx: 0, axis: null,
      wasOpen: block.classList.contains("is-open")
    };
  }, { passive: true });

  document.addEventListener("pointermove", function (e) {
    if (!drag) return;
    drag.dx = e.clientX - drag.x;
    var dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.abs(drag.dx) > 10 && Math.abs(drag.dx) > Math.abs(dy) * 1.3) drag.axis = "x";
      else if (Math.abs(dy) > 10) drag.axis = "y";
    }
    if (drag.axis !== "x") return;
    if (e.cancelable) e.preventDefault();
    /* 一旦确认是横滑，立刻关掉文本选择并清掉已经选中的内容。
     * 不处理的话：鼠标按下就落在正文里，浏览器从 pointerdown 那一刻
     * 已经在选字，后续 pointermove 拖的是选区而不是卡片——
     * 表现就是「卡片拖不动」。 */
    if (!drag.locked) {
      drag.locked = true;
      document.documentElement.style.userSelect = "none";
      if (window.getSelection) window.getSelection().removeAllRanges();
    }
    var base = drag.wasOpen ? -SHIFT : 0;
    var off = Math.max(-SHIFT, Math.min(0, base + drag.dx));
    drag.card.style.transition = "none";
    drag.card.style.transform = "translateX(" + off + "px)";
  }, { passive: false });

  function endDrag() {
    if (!drag) return;
    var d = drag;
    drag = null;
    document.documentElement.style.userSelect = "";
    if (d.axis !== "x") return;
    d.card.style.transition = "";
    d.card.style.transform = "";
    /* 左移超过一半 → 打开；已打开且右移超过一半 → 关闭 */
    var open = d.wasOpen ? (d.dx < SHIFT / 2) : (d.dx < -SHIFT / 2);
    if (open) {
      openBlock(d.block);
    } else {
      d.block.classList.remove("is-open");
      /* 拖回去之后必须抑制 hover！
       *
       * 松手时指针还停在卡片右缘 —— 也就是热区里。
       * 不加抑制的话，卡片刚滑回原位，热区 :hover 立刻把它又推出去，
       * 表现就是「推到底它又自动弹回来」。
       * 与「点完按钮」用的是同一套抑制，指针离开卡片才解除。 */
      suppress(d.block);
    }
  }
  document.addEventListener("pointerup", endDrag);

  /* ── 桌面/iPad：热区悬停展开（JS 驱动，不用 CSS :hover）──
   *
   * 为什么不用 CSS :hover：
   *   CSS 的 z-index 切换是瞬时的，而 transform 要跑 220ms。
   *   展开第一帧书签已经提到卡片之上、卡片还没开始让开 ——
   *   看起来就是「书签浮在卡片上面」。这是 z-index 方案的结构性缺陷。
   *
   * 交给 JS 之后只有一条状态路径（.is-open），与拖动/点击/键盘共用，
   * 不会出现「两套机制不同步」。
   */
  document.addEventListener("mouseover", function (e) {
    var hz = e.target.closest && e.target.closest(".hotzone");
    if (!hz) return;
    var w = hz.closest(".block");
    if (!w || w.classList.contains("just-closed")) return;
    if (!w.classList.contains("is-open")) openBlock(w);
  });

  /* 指针离开整张卡片就收起。
   * 漏了这条，hover 展开的卡片会一直挂着（实测「离开卡片 is-open 仍为 true」）。 */
  document.addEventListener("mouseout", function (e) {
    var w = e.target;
    if (!w || !w.classList || !w.classList.contains("block")) return;
    var to = e.relatedTarget;
    if (to && to.closest && to.closest(".block") === w) return;
    if (w.classList.contains("is-open")) w.classList.remove("is-open");
  }, true);

  /* 指针离开热区：只有真正离开整个 block 才收起。
   * 用 relatedTarget 判断去向 —— 「热区 → 书签」和「热区 → 卡片」
   * 都还在同一个 block 里，不能收。 */
  document.addEventListener("mouseout", function (e) {
    var hz = e.target.closest && e.target.closest(".hotzone");
    if (!hz) return;
    var w = hz.closest(".block");
    if (!w || w.classList.contains("just-closed")) return;
    var to = e.relatedTarget;
    if (to && to.closest && to.closest(".block") === w) return;
    w.classList.remove("is-open");
  });
  document.addEventListener("pointercancel", endDrag);

  /* 指针真正离开这张卡片 → 解除 just-closed，下次靠近可以正常展开。
   *
   * 两个细节：
   *  1. pointerleave 会在**每个**被离开的元素上触发（包括卡片内部的 p、div），
   *     所以必须只认「目标就是这个 block」那一次，否则在卡片内部挪一下鼠标
   *     就会把抑制解掉。
   *  2. 用 relatedTarget 判断去向：还在同一个 block 里就不算离开。 */
  document.addEventListener("pointerleave", function (e) {
    var w = e.target;
    if (!w || !w.classList || !w.classList.contains("block")) return;
    var to = e.relatedTarget;
    if (to && to.closest && to.closest(".block") === w) return;
    clearTimeout(w._jcTimer);
    w.classList.remove("just-closed");
  }, true);

  /* 点块外关闭；点书签本身不关（要按按钮） */
  document.addEventListener("click", function (e) {
    if (!(e.target.closest && e.target.closest(".block"))) closeAll(null);
  }, true);

  /* 滚开 160px 自动收：不然卡片会一直歪着 */
  window.addEventListener("scroll", function () {
    if (document.querySelector(".block.is-open") && Math.abs(window.scrollY - openY) > 160) closeAll(null);
  }, { passive: true });

  /* ── 键盘 ──
   * 只有按 Tab 走查才展开。鼠标点 <summary>「看答案」也会让它拿到焦点，
   * 若直接对 :focus 展开，点答案按钮书签就会自己弹出来——必须用显式状态。
   */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Tab") document.documentElement.classList.add("kb-nav");
    if (e.key === "Escape") closeAll(null);
  }, true);
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) {
    document.addEventListener(t, function () {
      document.documentElement.classList.remove("kb-nav");
    }, true);
  });

  window.addEventListener("resize", function () { readShift(); closeAll(null); });
})();