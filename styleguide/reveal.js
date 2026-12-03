/* ============================================
   Learn · 卡片书签交互
   构建时整段内嵌进页面，运行时不发额外请求。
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
  function closeAll(except) {
    var bs = document.querySelectorAll(".block.is-open");
    for (var i = 0; i < bs.length; i++) if (bs[i] !== except) bs[i].classList.remove("is-open");
  }

  function openBlock(w) {
    closeAll(w);
    w.classList.add("is-open");
    openY = window.scrollY;
  }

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
  });

  /* ── 桌面/iPad：书签所在的那块区域悬停即展开（CSS 负责，见 reveal.css）── */

  /* ── 手机：没有 hover，点书签开合 ──
   * 不再做「左滑打开」：那需要在 pointermove 里 preventDefault，
   * 而 pointermove 一旦拦截，卡片上的纵向滚动就断了——「卡片划不动」就是这个。
   * 书签露在外面 14px，点它是明确的动作，比滑动手势可靠得多。
   */
  function isMobile() { return window.matchMedia("(max-width:860px)").matches; }

  var openY = 0;

  document.addEventListener("click", function (e) {
    if (!isMobile()) return;
    var tabHit = e.target.closest && e.target.closest(".tray, .tray button");
    if (tabHit) {
      // 点书签本体：开合（动作按钮下面有单独的处理，这里只处理开合）
      if (e.target.closest(".tray button")) {
        var w0 = tabHit.closest(".block");
        if (w0 && !w0.classList.contains("is-open")) { openBlock(w0); return; }
        return;
      }
      var w = tabHit.closest(".block");
      if (!w) return;
      if (w.classList.contains("is-open")) w.classList.remove("is-open");
      else openBlock(w);
      return;
    }
    if (!(e.target.closest && e.target.closest(".block"))) closeAll(null);
  });

  /* 滚开 160px 自动收：不然卡片会一直挂着书签 */
  window.addEventListener("scroll", function () {
    if (document.querySelector(".block.is-open") && Math.abs(window.scrollY - openY) > 160) closeAll(null);
  }, { passive: true });

  /* ── 键盘 ──
   * 只有按 Tab 走查才展开。鼠标点 <summary>「看答案」也会让它拿到焦点，
   * 若直接对 :focus 展开，点答案按钮就会自己弹出来——必须用显式状态。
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

  window.addEventListener("resize", function () { closeAll(null); });
})();