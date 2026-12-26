/* ============================================================
   Learn · 静态专属课程主页（courses/<id>/index.html）
   - 纯相对路径（无 ?course= 路由），100% file:// 离线兼容
   - 动态数学画布 Hero + 单焦点续读卡 + 实时掌握度环
   - 纵向居中对称 S 弯漫游图谱（章节头留白 >= 26px，手机居中对称）↔ 极简学习清单
   - 右栏：章节掌握度分布 + 与 LearnStore 实时联动的插件坞 + 考前冲刺入口
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { siteTopbar } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { PLUGINS_REGISTRY } from "../core/store.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { LIVING_CANVAS_JS } from "../core/living-canvas.mjs";
import { PAN_ZOOM_CSS, PAN_ZOOM_JS } from "../core/pan-zoom.mjs";
import { NODE_MASTERY_JS } from "../core/node-mastery.mjs";
import { SKILL_MAP_CSS, SKILL_MAP_JS } from "../core/skill-map.mjs";

const REL = "../../";

const COURSE_PAGE_CSS = `
.cp-wrap{max-width:1180px;margin:0 auto;padding:24px 24px 88px}
.atlas-hero{
  position:relative;overflow:hidden;
  border:2px solid var(--line);border-radius:24px;
  background:var(--lab-surface);box-shadow:var(--shadow);margin-bottom:24px;
}
.atlas-hero canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.atlas-scrim{
  position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(100deg, var(--lab-surface) 0%, var(--lab-surface) 44%, color-mix(in srgb,var(--lab-surface) 72%,transparent) 66%, transparent 92%);
}
.ah-top{
  position:relative;z-index:2;
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:13px 20px;border-bottom:1.5px dashed var(--lab-border-soft);
}
.ah-switch{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;min-width:0;max-width:100%}
.ah-folder-lbl{
  display:inline-flex;align-items:center;gap:5px;
  font:800 11.5px var(--sans);color:var(--ink2);white-space:nowrap;
  padding:4px 9px;border-radius:8px;background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);
}
.ah-sw{
  flex:0 0 auto;white-space:nowrap;
  padding:5px 10px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--bg);color:var(--ink2);font:800 11.5px var(--sans);
  cursor:pointer;text-decoration:none;transition:all var(--dur-fast);
}
.ah-sw:hover{background:var(--primary-bg);color:var(--ink)}
.ah-sw.is-on{background:var(--accent);color:var(--on-accent);box-shadow:2px 2px 0 var(--line)}
.xa-night .ah-sw.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}

.ah-body{
  position:relative;z-index:2;padding:24px 26px 26px;
  display:grid;grid-template-columns:minmax(0,1.25fr) auto;gap:22px;align-items:end;
}
.ah-kicker{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font:800 11.5px ui-monospace,monospace;color:var(--accent);letter-spacing:.1em;margin-bottom:6px}
.ah-title-line{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap}
.ah-title-line h1{margin:0;font:800 clamp(30px,4vw,46px)/1.1 var(--round);letter-spacing:-.035em;color:var(--ink)}
.ah-title-line span{font:800 12px ui-monospace,monospace;letter-spacing:.15em;color:var(--ink2)}
.ah-blurb{margin:10px 0 16px;font-size:14.5px;line-height:1.8;color:var(--ink2);max-width:44em}
.ah-cta-row{display:flex;align-items:stretch;gap:12px;flex-wrap:wrap}
.ah-resume-card{
  display:inline-flex;align-items:center;gap:15px;flex-wrap:wrap;max-width:100%;box-sizing:border-box;
  padding:12px 17px;border:2px solid var(--line);border-radius:15px;
  background:var(--accent);color:var(--on-accent);text-decoration:none;box-shadow:4px 4px 0 var(--line);
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.ah-exam-card{
  display:inline-flex;align-items:center;gap:12px;max-width:100%;box-sizing:border-box;
  padding:12px 16px;border:2px solid var(--line);border-radius:15px;
  background:var(--lab-surface-2);color:var(--ink);text-decoration:none;box-shadow:4px 4px 0 var(--line);
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast),background var(--dur-fast);
}
.ah-exam-card:hover{background:var(--primary-bg);transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--line)}
.ah-exam-card small{display:block;font:800 11px var(--sans);color:var(--accent)}
.ah-exam-card b{display:block;font:800 14.5px/1.3 var(--round);color:var(--ink)}
.xa-night .ah-resume-card{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.ah-resume-card:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--line)}
.ah-resume-card small{display:block;font:800 11px var(--sans);opacity:.85}
.ah-resume-card b{display:block;font:800 15.5px/1.3 var(--round)}
.ah-resume-go{width:32px;height:32px;border-radius:50%;border:2px solid currentColor;display:grid;place-items:center;font:800 14px var(--round)}

.ah-gauge{
  background:var(--bg);border:2px solid var(--line);border-radius:18px;
  box-shadow:4px 4px 0 var(--line);padding:15px 17px;
  display:flex;flex-direction:column;align-items:center;gap:8px;min-width:148px;text-align:center;
}
.ah-ring{position:relative;width:82px;height:82px}
.ah-ring svg{width:82px;height:82px;transform:rotate(-90deg)}
.ah-ring .r-bg{fill:none;stroke:var(--lab-border-soft);stroke-width:7}
.ah-ring .r-fg{fill:none;stroke:var(--accent);stroke-width:7;stroke-linecap:round;transition:stroke-dashoffset 320ms var(--ease-apple)}
.ah-ring b{position:absolute;inset:0;display:grid;place-items:center;font:800 17px ui-monospace,monospace;color:var(--ink)}
.ah-gauge small{font:800 11.5px var(--sans);color:var(--ink2)}

/* ── 主体不对称布局 ── */
.atlas-grid{display:grid;grid-template-columns:minmax(0,1fr) 296px;gap:24px;align-items:start}
.atlas-ctrl-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.atlas-mode{
  display:inline-flex;padding:3px;gap:2px;border:2px solid var(--line);border-radius:10px;
  background:var(--lab-surface);--thumb-bg:var(--accent);--thumb-r:7px;
}
.xa-night .atlas-mode{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.atlas-mode button{border:0;border-radius:7px;background:transparent;color:var(--ink2);font:800 12px var(--sans);padding:5px 11px;cursor:pointer}
.atlas-mode button.is-on{color:var(--on-accent)}

.mode-pane{display:none}
.mode-pane.is-on{display:block;animation:lab-swap-in var(--dur-swap,200ms) var(--ease-apple) both}

/* ── 模式 1：纵向自适应 S 形知识星轨 ── */
.vmap-shell{
  border:2px solid var(--line);border-radius:20px;
  background:var(--lab-surface);box-shadow:var(--shadow);
}
.vmap-top{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:11px 16px;border-bottom:1.5px dashed var(--lab-border-soft);
  background:var(--lab-surface-2);border-radius:18px 18px 0 0;
}
.vmap-jumps{
  display:flex;gap:5px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;
  min-width:0;flex:1;padding:6px 8px 6px 6px;margin:-3px 0 -3px -4px;
}
.vmap-jumps::-webkit-scrollbar{display:none}
.vmap-j{
  flex:0 0 auto;white-space:nowrap;
  padding:4px 9px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 11px ui-monospace,monospace;cursor:pointer;
}
.vmap-j:hover{background:var(--primary-bg);color:var(--ink)}
.vmap-j.is-cur{background:var(--accent);color:var(--on-accent)}
.xa-night .vmap-j.is-cur{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}

.vmap-board{
  position:relative;width:100%;overflow:hidden;
  background-color:var(--bg);
  background-image:
    repeating-linear-gradient(to right,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to bottom,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to right,var(--xa-grid) 0 1px,transparent 1px 28px),
    repeating-linear-gradient(to bottom,var(--xa-grid) 0 1px,transparent 1px 28px);
}
.vmap-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block}
.vm-zone{fill:var(--lab-surface);fill-opacity:.56;stroke:var(--lab-border-soft);stroke-width:1.5;stroke-dasharray:5 5}
.xa-night .vm-zone{fill-opacity:.32}
.vm-edge{fill:none;stroke:var(--lab-border-soft);stroke-width:2.4;transition:stroke 220ms,stroke-width 220ms}
.vm-edge.is-done{stroke:var(--accent);opacity:.72}
.vm-edge.is-path{stroke:var(--primary);stroke-width:3.2;opacity:1;stroke-dasharray:8 5;animation:edge-flow 1.3s linear infinite}
.vm-bridge-stem{fill:none;stroke:var(--lab-border-soft);stroke-width:2;stroke-linecap:round;transition:stroke 220ms}
.vm-bridge-stem.is-done{stroke:var(--accent);opacity:.78}
.vm-bridge-stem.is-path{stroke:var(--primary);stroke-width:2.6}
.vm-chev{fill:none;stroke:var(--lab-border-soft);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:stroke 220ms}
.vm-chev.is-done{stroke:var(--accent);opacity:.85}
.vm-chev.is-path{stroke:var(--primary);stroke-width:2.5}
@keyframes edge-flow{from{stroke-dashoffset:26}to{stroke-dashoffset:0}}

.vm-chap-hd{
  position:absolute;left:18px;right:18px;
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:7px 12px;border-radius:12px;border:1.5px solid var(--line);
  background:var(--lab-surface);cursor:pointer;z-index:4;
  transition:background var(--dur-fast),box-shadow var(--dur-fast);
}
.vm-chap-hd:hover{background:var(--primary-bg);box-shadow:2px 2px 0 var(--line)}
.vm-chap-hd.is-collapsed{box-shadow:3px 3px 0 var(--line);background:var(--lab-surface)}
.vm-chap-hd.is-done{border-color:var(--accent)}
.vm-ch-l{display:flex;align-items:center;gap:9px;min-width:0}
.vm-ch-no{
  font:800 11px/1 ui-monospace,monospace;padding:4px 7px;border-radius:6px;flex:0 0 auto;
  background:var(--accent);color:var(--on-accent);
}
.xa-night .vm-ch-no{background:var(--night-pill-bg,var(--accent-deep))}
.vm-ch-title{font:800 14px/1.25 var(--round);color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vm-ch-r{display:flex;align-items:center;gap:8px;flex:0 0 auto;font:800 11.5px ui-monospace,monospace;color:var(--ink2)}

.vm-exam-bar{
  position:absolute;left:18px;right:18px;height:56px;box-sizing:border-box;
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:8px 14px;border-radius:14px;border:2px solid var(--accent);
  background:var(--accent-soft);color:var(--ink);text-decoration:none;
  box-shadow:3px 3px 0 var(--line);z-index:6;
  transition:transform var(--dur-fast),box-shadow var(--dur-fast),background var(--dur-fast);
}
.vm-exam-bar:hover{transform:translate(-1px,-1px);box-shadow:4px 4px 0 var(--line);background:var(--primary-bg)}
.xa-night .vm-exam-bar{background:color-mix(in srgb,var(--accent) 16%,var(--lab-surface));border-color:var(--accent)}
.xa-night .vm-exam-bar:hover{background:color-mix(in srgb,var(--accent) 26%,var(--lab-surface))}
.vm-ex-l{display:flex;align-items:center;gap:10px;min-width:0}
.vm-ex-tag{
  display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;white-space:nowrap;
  font:800 11px/1 var(--sans);padding:5px 8px;border-radius:8px;
  background:var(--accent);color:var(--on-accent);
}
.xa-night .vm-ex-tag{background:var(--night-pill-bg,var(--accent-deep));border:1px solid var(--accent)}
.vm-ex-txt{display:flex;flex-direction:column;gap:2px;min-width:0}
.vm-ex-txt b{font:800 14px/1.25 var(--round);color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vm-ex-txt small{font:700 11.5px/1.2 var(--sans);color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vm-ex-go{font:800 12.5px var(--sans);color:var(--accent);white-space:nowrap;flex:0 0 auto}
.vmap-j.is-exam{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.xa-night .vmap-j.is-exam{background:color-mix(in srgb,var(--accent) 18%,var(--lab-surface))}

.vm-node{
  position:absolute;transform:translate(-50%,-50%);
  border:0;background:transparent;padding:0;cursor:pointer;
  display:flex;flex-direction:column;align-items:center;gap:5px;z-index:5;
  transition:transform 220ms var(--ease-spring);
}
.vm-node:hover{z-index:9;transform:translate(-50%,-50%) scale(1.1)}
.vm-node.is-sel{z-index:10;transform:translate(-50%,-50%) scale(1.12)}

.vm-node.is-mobile{
  transform:translate(-50%,0);
  flex-direction:column;align-items:center;gap:6px;
}
.vm-node.is-mobile:hover{z-index:9;transform:translate(-50%,0) scale(1.06)}
.vm-node.is-mobile.is-sel{z-index:10;transform:translate(-50%,0) scale(1.08)}
.vm-node.is-mobile .vm-orb{flex:0 0 auto}
.vm-node.is-mobile .vm-tag{
  max-width:144px;white-space:normal;text-align:center;
  padding:4px 8px;border-radius:8px;font-size:11.5px;line-height:1.32;
  overflow:visible;text-overflow:clip;
}
.vm-orb{
  width:36px;height:36px;border-radius:50%;
  border:2.5px solid var(--line);background:var(--lab-surface);
  display:grid;place-items:center;font:800 11px/1 ui-monospace,monospace;color:var(--ink);
  box-shadow:2px 2px 0 var(--line);
}
.vm-node.st-done .vm-orb{background:var(--accent);color:var(--on-accent)}
.xa-night .vm-node.st-done .vm-orb{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.vm-node.st-cur .vm-orb{
  background:var(--primary);color:var(--on-primary,#fff);width:40px;height:40px;font-size:11.5px;
  box-shadow:0 0 0 5px rgba(255,106,61,.26), 2px 2px 0 var(--line);
  animation:orb-pulse 2.2s ease-in-out infinite;
}
.vm-node.st-todo .vm-orb{border-style:dashed;background:var(--lab-surface-2);color:var(--ink2);box-shadow:none}
.vm-node.is-sel .vm-orb{box-shadow:0 0 0 4px var(--accent), 3px 3px 0 var(--line)}
@keyframes orb-pulse{0%,100%{box-shadow:0 0 0 4px rgba(255,106,61,.25),2px 2px 0 var(--line)}50%{box-shadow:0 0 0 10px rgba(255,106,61,.08),2px 2px 0 var(--line)}}

.vm-tag{
  font:800 11.5px/1.25 var(--sans);color:var(--ink);
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  padding:3px 8px;border-radius:7px;white-space:nowrap;max-width:152px;
  overflow:hidden;text-overflow:ellipsis;
}
.vm-node.is-sel .vm-tag{border-color:var(--line);background:var(--primary-bg);color:var(--primary-ink)}
.vm-sat{
  position:absolute;top:-8px;left:calc(50% + 14px);
  font:800 9.5px/1 var(--sans);padding:2px 6px;border-radius:999px;
  background:var(--primary);color:var(--on-primary,#fff);border:1.5px solid var(--line);white-space:nowrap;
}

.const-inspector{
  position:sticky;bottom:10px;z-index:20;
  padding:14px 18px;border-top:2px solid var(--line);background:var(--lab-surface);
  border-radius:0 0 18px 18px;
  box-shadow:0 -6px 18px rgba(29,27,58,.08);
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
}
.ci-meta{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}
.ci-lineage{font:800 11px ui-monospace,monospace;color:var(--accent);letter-spacing:.05em}
.ci-title{margin:0;font:800 16.5px/1.3 var(--round);color:var(--ink)}
.ci-sub{font-size:12.5px;color:var(--ink2)}
.ci-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

/* ── 模式 2：极简清单 ── */
.ledger-shell{border:2px solid var(--line);border-radius:20px;background:var(--lab-surface);box-shadow:var(--shadow);overflow:hidden}
.ledger-bar{padding:12px 16px;border-bottom:2px solid var(--line);background:var(--lab-surface-2);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ledger-filters{display:flex;gap:6px;flex-wrap:wrap}
.l-pill{padding:5px 11px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface);color:var(--ink2);font:800 12px var(--sans);cursor:pointer}
.l-pill.is-on{background:var(--accent);color:var(--on-accent)}
.xa-night .l-pill.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.ledger-search{display:flex;align-items:center;gap:7px;flex:1;min-width:180px;max-width:280px;padding:5px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--lab-surface)}
.ledger-search input{border:0;background:transparent;color:var(--ink);font:700 13px var(--sans);width:100%;outline:none}

.ledger-groups{display:flex;flex-direction:column}
.l-group{border-bottom:1.5px solid var(--lab-border-soft)}
.l-group:last-child{border-bottom:0}
.l-group summary{list-style:none;cursor:pointer;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:var(--bg)}
.l-group summary::-webkit-details-marker{display:none}
.l-group summary:hover{background:var(--lab-surface-2)}
.lg-l{display:flex;align-items:center;gap:10px}
.lg-no{font:800 11px ui-monospace,monospace;padding:3px 7px;border-radius:6px;border:1.5px solid var(--line);background:var(--lab-surface);color:var(--accent)}
.lg-t{font:800 15px var(--round);color:var(--ink)}
.lg-r{display:flex;align-items:center;gap:10px;font:800 12px ui-monospace,monospace;color:var(--ink2)}
.lg-mini-bar{width:64px;height:6px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface);overflow:hidden}
.lg-mini-bar i{display:block;height:100%;background:var(--accent);transition:width 280ms var(--ease-apple)}

.l-row{display:grid;grid-template-columns:30px 58px minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:10px 18px;border-top:1px solid var(--line-hair);background:var(--lab-surface)}
.l-row:hover{background:var(--primary-bg)}
.l-row.is-done .l-title{color:var(--ink2)}
.l-chk{width:22px;height:22px;border-radius:7px;border:2px solid var(--line);background:var(--lab-surface-2);color:transparent;font:800 12px/1 var(--sans);cursor:pointer;display:grid;place-items:center}
.l-chk.is-done{background:var(--accent);color:var(--on-accent)}
.xa-night .l-chk.is-done{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.l-sec{font:800 12px ui-monospace,monospace;color:var(--accent)}
.l-title{font:700 14px/1.35 var(--sans);color:var(--ink);text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.l-badge{font:800 10.5px var(--sans);padding:2px 7px;border-radius:999px;border:1.5px solid var(--line);background:var(--lab-surface-2);color:var(--primary-ink)}
.l-go{font:800 12px var(--sans);color:var(--accent);text-decoration:none;padding:4px 9px;border-radius:8px;white-space:nowrap}
.l-exam-row{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:12px 18px;border-bottom:1.5px solid var(--lab-border-soft);
  background:var(--accent-soft);text-decoration:none;color:var(--ink);
  transition:background var(--dur-fast);
}
.l-exam-row:last-child{border-bottom:0}
.l-exam-row:hover{background:var(--primary-bg)}
.xa-night .l-exam-row{background:color-mix(in srgb,var(--accent) 14%,var(--lab-surface))}
.xa-night .l-exam-row:hover{background:color-mix(in srgb,var(--accent) 24%,var(--lab-surface))}
.l-exam-l{display:flex;align-items:center;gap:10px;min-width:0}
.l-exam-pill{
  display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;white-space:nowrap;
  padding:3px 8px;border-radius:7px;background:var(--accent);color:var(--on-accent);
  font:800 11px/1.1 var(--sans);
}
.xa-night .l-exam-pill{background:var(--night-pill-bg,var(--accent-deep));border:1px solid var(--accent)}
.l-exam-title{font:800 14px/1.35 var(--round);color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.l-exam-meta{font:700 12px var(--sans);color:var(--ink2);white-space:nowrap;flex:0 0 auto}
.l-empty{padding:28px;text-align:center;color:var(--ink2);font-size:13.5px}

/* ── 右侧悬浮伴读工作台（留足右/底阴影安全距） ── */
.atlas-rail{
  position:sticky;top:70px;display:flex;flex-direction:column;gap:12px;
  max-height:calc(100vh - 76px);overflow-y:auto;scrollbar-width:thin;
  padding:3px 9px 16px 3px;
}
.rail-card{background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;box-shadow:3px 3px 0 var(--line);padding:13px 15px}
.rail-card h3{margin:0 0 9px;font:800 14.5px/1.3 var(--round);color:var(--ink)}
.dist-list{
  display:flex;flex-direction:column;gap:7px;
  max-height:224px;overflow-y:auto;scrollbar-width:thin;padding:2px 6px 4px 2px;
}
.dist-row{display:flex;flex-direction:column;gap:4px}
.dist-top{display:flex;justify-content:space-between;gap:8px;font:700 12px var(--sans);color:var(--ink2)}
.dist-top span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dist-bar{height:7px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);overflow:hidden}
.dist-bar i{display:block;height:100%;background:var(--accent);border-radius:999px;transition:width 280ms var(--ease-apple)}

.r-pl-list{
  display:flex;flex-direction:column;gap:6px;
  max-height:210px;overflow-y:auto;scrollbar-width:thin;padding:2px 6px 5px 2px;
}
.r-pl-list.is-expanded{max-height:460px}
.r-pl-more{
  margin-top:8px;width:100%;padding:6px 10px;border:1.5px dashed var(--line-hair);border-radius:10px;
  background:transparent;color:var(--ink2);font:800 12px var(--sans);cursor:pointer;
}
.r-pl-more:hover{border-style:solid;border-color:var(--line);background:var(--primary-bg);color:var(--ink)}
.r-pl{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border:1.5px solid var(--lab-border-soft);border-radius:10px;background:var(--lab-surface-2);font:700 12.5px var(--sans);color:var(--ink);cursor:pointer;text-align:left}
.r-pl.is-on{background:var(--lab-surface);border-color:var(--accent)}
.r-pl.is-base{cursor:default;opacity:.88}
.r-dot{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--line);font:800 11px var(--sans);background:var(--lab-surface-3);color:var(--ink2);flex:0 0 auto}
.r-pl.is-on .r-dot{background:var(--accent);color:var(--on-accent)}
.xa-night .r-pl.is-on .r-dot{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}

.rail-links{display:flex;flex-direction:column;gap:6px}
.rail-link{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 11px;border:2px solid var(--line);border-radius:11px;background:var(--lab-surface-2);text-decoration:none;color:var(--ink);font:800 12.5px var(--sans)}
.rail-link:hover{background:var(--primary-bg)}

@media (max-width:980px){
  .atlas-grid{grid-template-columns:minmax(0,1fr)}
  .atlas-rail{position:static;max-height:none;overflow:visible}
  .dist-list,.r-pl-list{max-height:none;overflow:visible}
}
@media (max-width:720px){
  .cp-wrap{padding:14px 14px 72px}
  .ah-folder-lbl{display:none}
  .ah-body{grid-template-columns:minmax(0,1fr);padding:18px 16px 20px}
  .ah-gauge{flex-direction:row;justify-content:flex-start;text-align:left;justify-self:start;width:auto}
  .const-inspector{
    flex-direction:row;align-items:center;flex-wrap:nowrap;
    padding:9px 12px;gap:8px;bottom:6px;
  }
  .ci-lineage,.ci-sub{display:none}
  .ci-title{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ci-acts{flex:0 0 auto;flex-wrap:nowrap;gap:6px}
  .ci-acts .lab-btn{padding:5px 9px;font-size:11.5px}
  .l-row{grid-template-columns:26px 48px minmax(0,1fr) auto;padding:9px 12px}
  .l-badge,.l-badge-empty{display:none}
  .l-exam-row{padding:11px 12px}
  .l-exam-meta,.vm-ex-txt small{display:none}
  .vm-exam-bar{left:12px;right:12px;padding:8px 11px}
  .atlas-scrim{background:linear-gradient(180deg, color-mix(in srgb,var(--lab-surface) 94%,transparent) 0%, color-mix(in srgb,var(--lab-surface) 80%,transparent) 70%, color-mix(in srgb,var(--lab-surface) 58%,transparent) 100%)}
}
`;

const GRAPH_SHELL_CSS = `
.atlas-grid.has-map{grid-template-columns:minmax(0,1fr)}
.has-map .atlas-rail{
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;
  position:static;max-height:none;overflow:visible;padding:0;
}
.has-map .atlas-mode,.has-map .ledger-filters{padding:5px}
.has-map .atlas-mode button{padding:7px 14px;font-size:13px}
#skill-map-host{--skill-map-height:clamp(480px,76svh,900px)}
#skill-map-launch{display:none}
#skill-map-dialog{
  box-sizing:border-box;position:fixed;inset:0;width:100vw;height:100%;height:100dvh;
  max-width:none;max-height:none;margin:0;border:0;border-radius:0;overflow:hidden;
  padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
  background:var(--lab-surface);color:var(--ink);--skill-map-height:100%;
}
#skill-map-dialog[open]{display:flex;flex-direction:column}
#skill-map-dialog header{display:flex;align-items:center;justify-content:space-between;padding:6px 12px;font:800 15px var(--sans)}
#skill-map-close{min-height:40px}
#skill-map-mobile{min-height:0;flex:1}
#skill-map-mobile .sm-map{border:0;border-top:var(--sm-edge);border-radius:0}
@media(max-width:980px){
  .has-map .atlas-rail{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:720px){
  .has-map .atlas-mode{flex:1}
  .has-map .atlas-mode button{flex:1;min-height:36px}
  .has-map #atlas-mode-hint{display:none}
  #skill-map-launch{display:flex;width:100%;min-height:48px;justify-content:center;align-items:center;margin-bottom:14px}
}
`;

// 内联到离线课程页。相机只在可见的宿主中挂载，切换视图时先保存再释放。
function installCourseGraph(graphData, courseBridges) {
  const { courseId, schemaVersion } = graphData;
  const store = window.LearnStore;
  const stateKey = `learn.skillmap.state.${courseId}.v${schemaVersion}`;
  const litKey = "learn.skillmap.justLit." + courseId;
  const mobile = matchMedia("(max-width: 720px)");
  const tabs = document.getElementById("atlas-mode");
  const atlas = document.getElementById("pane-atlas");
  const ledger = document.getElementById("pane-ledger");
  const host = document.getElementById("skill-map-host");
  const dialog = document.getElementById("skill-map-dialog");
  const fullHost = document.getElementById("skill-map-mobile");
  const launch = document.getElementById("skill-map-launch");
  let skillMapCtrl, opener, saveTimer, mountFrame;
  let showBridges;
  let state = {};
  const drafts = new Map();

  function save() {
    clearTimeout(saveTimer);
    if (skillMapCtrl) state.camera = skillMapCtrl.getCameraState();
    state.fullscreen = dialog.open;
    try { sessionStorage.setItem(stateKey, JSON.stringify(state)); } catch {}
  }
  function unmount() {
    cancelAnimationFrame(mountFrame);
    clearTimeout(saveTimer);
    skillMapCtrl?.destroy();
    skillMapCtrl = null;
  }
  function mastery() {
    const notesMap = store.getNotesMap();
    return window.__labNodeMastery.compute(graphData, {
      nodesMap: store.getNodeMap(), ledgerMap: store.getLedger(),
      memoryMap: store.getMemoryMap(), notesMap, now: Date.now(),
    });
  }
  function refresh() {
    skillMapCtrl?.updateMastery(mastery());
  }
  function syncBridges() {
    const enabled = store.getPlugins().crossbridge !== false;
    if (enabled === showBridges) return;
    showBridges = enabled;
    skillMapCtrl?.setBridges(courseBridges, showBridges);
  }
  function currentOverlay() {
    const overlay = store.getCourseOverlay(courseId);
    if (!overlay.updatedAt && state.layoutMode === "tree") overlay.layoutMode = "tree";
    return overlay;
  }
  function syncOverlay(event) {
    if (!skillMapCtrl || (event?.detail?.courseIds && !event.detail.courseIds.includes(courseId))) return;
    const overlay = currentOverlay();
    state.layoutMode = overlay.layoutMode;
    skillMapCtrl.setOverlay(overlay);
  }
  function mount(target, justLitId) {
    if (skillMapCtrl) return;
    const overlay = currentOverlay();
    showBridges = store.getPlugins().crossbridge !== false;
    skillMapCtrl = window.__labSkillMap.mount(target, graphData, {
      masteryMap: mastery(), fog: state.fog, examFilter: state.examFilter,
      activeId: state.activeId, justLitId,
      overlay, drafts, layoutMode: overlay.layoutMode, bridges: courseBridges, showBridges,
      onOverlayChange(patch) {
        const result = store.saveCourseOverlay(courseId, patch);
        if (!result.ok) window.__labToast(result.error?.name === "QuotaExceededError"
          ? "画布布局或便签未保存，存储空间不足。请先复制便签，清理空间后重试"
          : "画布布局或便签未保存。请先复制便签，检查本地数据格式和存储权限");
        else save();
        return result;
      },
      onSelectNode(node) { state.activeId = node.id; save(); },
      onToggleFog(fog) { state.fog = fog; save(); },
      onExamFilterChange(filter) { state.examFilter = filter; save(); },
      onCameraChange() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(save, 160);
      },
    });
    if (state.camera) skillMapCtrl.restoreCameraState(state.camera);
    if (justLitId) {
      state.activeId = justLitId;
      skillMapCtrl.focusNode(justLitId, true);
      try { sessionStorage.removeItem(litKey); } catch {}
      if (target === host) {
        requestAnimationFrame(() => window.__labScrollTo(Math.max(0, host.getBoundingClientRect().top + scrollY - 84)));
      }
    }
    save();
  }

  function showView(atlasOn) {
    if (!atlasOn && skillMapCtrl && !dialog.open) {
      save();
      unmount();
    }
    atlas.classList.toggle("is-on", atlasOn);
    ledger.classList.toggle("is-on", !atlasOn);
    for (const tab of tabs.querySelectorAll("[data-am]")) {
      const on = (tab.dataset.am === "atlas") === atlasOn;
      tab.classList.toggle("is-on", on);
      tab.setAttribute("aria-selected", String(on));
    }
    window.__labSyncSlider(tabs);
    document.getElementById("atlas-mode-hint").textContent = atlasOn
      ? "拖动画布，滚轮缩放，点击节点查看概念块" : "搜索章节，筛选学案或标记精读进度";
    if (!atlasOn) window.__labSyncSlider(document.getElementById("ledger-filters"), true);
  }
  function fullscreen(trigger, justLitId) {
    opener = trigger;
    window.__labOpenDialog(dialog);
    mountFrame = requestAnimationFrame(() => {
      if (dialog.open && mobile.matches && fullHost.clientHeight) mount(fullHost, justLitId);
    });
  }
  function desktop(justLitId) {
    const atlasOn = !!justLitId || state.mode !== "compact";
    showView(atlasOn);
    if (atlasOn) mount(host, justLitId);
  }
  function restore() {
    unmount();
    let lit;
    try {
      const saved = JSON.parse(sessionStorage.getItem(stateKey));
      if (saved && typeof saved === "object") state = saved;
      lit = sessionStorage.getItem(litKey);
    } catch {}
    const justLitId = graphData.nodes.find(n => n.id === lit || n.nodeId === lit || n.storageKey === lit)?.id;
    if (mobile.matches) {
      showView(false);
      if (justLitId || state.fullscreen || dialog.open) fullscreen(launch, justLitId);
    } else if (dialog.open) window.__labCloseDialog(dialog);
    else desktop(justLitId);
  }

  tabs.addEventListener("click", event => {
    const tab = event.target.closest("button[data-am]");
    if (!tab) return;
    if (mobile.matches) {
      if (tab.dataset.am === "atlas") fullscreen(tab);
      return;
    }
    state.mode = tab.dataset.am;
    desktop();
    save();
  });
  launch.addEventListener("click", () => fullscreen(launch));
  const close = () => window.__labCloseDialog(dialog);
  document.getElementById("skill-map-close").addEventListener("click", close);
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }, true);
  dialog.addEventListener("close", () => {
    save();
    unmount();
    if (!mobile.matches) desktop();
    const focus = opener?.offsetWidth ? opener : tabs.querySelector(".is-on");
    focus?.focus({ preventScroll: true });
  });
  mobile.addEventListener("change", () => {
    if (dialog.open) close();
    else if (mobile.matches) showView(false);
    else desktop();
  });
  matchMedia("(orientation: portrait)").addEventListener("change", close);

  // 在引擎开始景深推镜前保存。引擎负责减弱动效与 ?node= 深链导航。
  for (const target of [host, fullHost]) {
    target.addEventListener("click", event => {
      if (event.target.closest(".sm-open,.sm-link,.sm-bridge")) save();
    }, true);
  }
  for (const type of ["learn:nodes", "learn:ledger", "learn:memory", "learn:notes"]) {
    window.addEventListener(type, refresh, true);
  }
  window.addEventListener("learn:plugins", syncBridges);
  window.addEventListener("learn:overlay", syncOverlay);
  window.addEventListener("storage", event => {
    if (!event.key || event.key === store.KEYS.plugins) syncBridges();
    if (!event.key) { syncOverlay(); refresh(); return; }
    const { overlay, ledger, memory, notes, nodes } = store.KEYS;
    if (![overlay, ledger, memory, notes, nodes].includes(event.key)) return;
    try {
      const pick = raw => Object.entries(JSON.parse(raw || "{}")).filter(([id]) =>
        id === courseId || id.startsWith(courseId + "/") || id.startsWith(courseId + "::"));
      if (JSON.stringify(pick(event.oldValue)) === JSON.stringify(pick(event.newValue))) return;
    } catch { /* Re-read through the store if a tab repaired malformed JSON. */ }
    if (event.key === overlay) syncOverlay();
    else refresh();
  });
  window.addEventListener("pagehide", save);
  window.addEventListener("pageshow", event => {
    if (event.persisted) restore();
    else {
      refresh();
      syncBridges();
      syncOverlay();
    }
  });
  restore();
  return refresh;
}

export function buildCoursePage({
  course,
  allCourses,
  sectionMetaById,
  examFilename,
  examMeta,
  examsList,
  glossaryMeta,
  graphData = null,
  courseBridges = [],
  katexCss,
  baseCss,
  probesHtml,
}) {
  const ex = examMeta || (examFilename ? { file: examFilename, shortTitle: "考前冲刺与判型", title: "考前冲刺与判型" } : null);
  const exams = Array.isArray(examsList) && examsList.length ? examsList : (ex ? [ex] : []);
  const code = String(course.code || course.id).toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2");
  const chapters = course.chapters.map((ch) => ({
    id: ch.id,
    no: String(ch.id).toUpperCase().replace(/^CH(\d)/, "CH 0$1").replace(/^CH 0(\d{2})/, "CH $1"),
    title: String(ch.title || "").replace(/^第\s*\d+\s*章\s*/, "").trim() || ch.title,
    sections: ch.sections.map((s) => {
      const extra = sectionMetaById.get(s.id) || {};
      return {
        sec: s.id,
        title: s.title,
        href: `${ch.id}/${s.id}/index.html`,
        badge: extra.badge || "",
        kw: extra.kw || "",
        minutes: s.minutes || 60,
        status: s.status || "published",
      };
    }),
  }));

  const allSecs = chapters.flatMap((ch) => ch.sections);
  const defaultResume =
    (course.id === "math105" && allSecs.find((s) => s.sec === "7.1")) ||
    allSecs.find((s) => s.status === "published") ||
    allSecs[0] ||
    { sec: "1.1", title: "开始学习", href: "#" };

  const inferFolderInfo = (c) => {
    if (c && c.folder && c.folder.id) return c.folder;
    if (c && c.archetype === "math") return { id: "math", name: "数学核心" };
    const s = `${c?.id || ""} ${c?.title || ""} ${c?.titleEn || ""}`.toLowerCase();
    if ((c && c.archetype === "cs") || /\b(cs\d*|compsci|computer|algo|algorithm|java)\b|计算机|数据结构/.test(s)) {
      return { id: "cs", name: "计算机科学" };
    }
    if ((c && c.archetype === "bio") || /\b(phys|physics|chem|chemistry|bio|biol\d*|biology)\b|物理|化学|生物/.test(s)) {
      return { id: "sci", name: "自然科学" };
    }
    return { id: "math", name: "数学核心" };
  };
  const myFolder = inferFolderInfo(course);

  const courseData = {
    id: course.id,
    code,
    folderName: myFolder.name,
    name: course.title,
    en: String(course.titleEn || "").toUpperCase(),
    term: course.term || "",
    color: course.color || "#15776F",
    nightColor: course.nightColor || "#3D325D",
    canvasMode: course.canvasMode || "calculus",
    blurb:
      course.blurb ||
      `共 ${chapters.length} 大章、${chapters.reduce((a, ch) => a + ch.sections.length, 0)} 节离线精读学案。可在${graphData ? "星图画布和章节目录" : "漫游图谱和极简清单"}之间切换，按需开关 ${PLUGINS_REGISTRY.length} 款学习插件。`,
    defaultLastSecId: defaultResume.sec,
    defaultLastSec: `§${defaultResume.sec} ${defaultResume.title}`,
    defaultLastHref: defaultResume.href,
    exam: exams[0] || null,
    exams,
    chapters,
  };

  const siblings = (allCourses || [course])
    .filter((c) => inferFolderInfo(c).id === myFolder.id)
    .map((c) => ({
      id: c.id,
      code: String(c.code || c.id).toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2"),
      href: `../${c.id}/index.html`,
    }));

  const mapBridges = courseBridges.map(bridge => {
    const target = allCourses?.find(c => c.id === bridge.targetCourseId);
    const targetCourseTitle = target ? [target.code, target.title].filter(Boolean).join(" · ") : bridge.targetCourseTitle;
    return { ...bridge, targetCourseTitle };
  });

  const courseJs = `
(function(){
  ${LIVING_CANVAS_JS}
  var COURSE=${JSON.stringify(courseData)};
  var SIBLINGS=${JSON.stringify(siblings)};
  var PLUGINS=${JSON.stringify(PLUGINS_REGISTRY.map((p) => ({ id: p.id, name: p.name })))};
  var DONE_KEY="learn.course.done."+COURSE.id;
  var CIRC=2*Math.PI*34;
  var canvasCtrl=null;
  var collapsedChaps={};
  var selectedNodeKey=null;
  var ledgerFilter="all";
  var ledgerQuery="";
  var plExpanded=false;

  function getDoneMap(){
    try{
      var saved=JSON.parse(localStorage.getItem(DONE_KEY)||"null");
      if(saved && typeof saved==="object") return saved;
    }catch(e){}
    return {};
  }
  function saveDoneMap(m){try{localStorage.setItem(DONE_KEY,JSON.stringify(m));}catch(e){}}

  function getLastSection(){
    try{
      var ls=JSON.parse(localStorage.getItem("learn.lastSection")||"null");
      if(ls && ls.courseId===COURSE.id){
        var match=COURSE.chapters.flatMap(function(ch){return ch.sections;}).find(function(s){
          return s.status==="published" && s.sec===ls.sec && s.href===ls.courseRelHref;
        });
        if(match) return {sec:match.sec,label:"§"+match.sec+" "+match.title,href:match.href};
      }
    }catch(e){}
    return {sec:COURSE.defaultLastSecId||"1.1",label:COURSE.defaultLastSec,href:COURSE.defaultLastHref};
  }

  function computeStats(doneMap){
    var total=0, done=0;
    COURSE.chapters.forEach(function(ch){
      ch.sections.forEach(function(s){total++;if(doneMap[s.sec]) done++;});
    });
    return {total:total,done:done,pct:Math.round(done/Math.max(1,total)*100)};
  }

  ${graphData ? `const refreshSkillMap= (${installCourseGraph.toString()})(${JSON.stringify(graphData).replace(/</g, "\\u003c")}, ${JSON.stringify(mapBridges).replace(/</g, "\\u003c")});` : `function renderVerticalMap(doneMap){
    var board=document.getElementById("vmap-board");
    var W=Math.max(300, Math.floor(board.clientWidth || 760));
    var isMob=W < 540;
    var last=getLastSection();

    var allNodes=[], prevAll=null;
    COURSE.chapters.forEach(function(ch){
      ch.sections.forEach(function(s){
        var st=doneMap[s.sec]?"done":(s.sec===last.sec?"cur":"todo");
        var nd={key:s.sec,sec:s.sec,title:s.title,href:s.href,badge:s.badge||"",chId:ch.id,chNo:ch.no,chTitle:ch.title,st:st,prev:prevAll?prevAll.key:null};
        allNodes.push(nd);
        prevAll=nd;
      });
    });

    if(!selectedNodeKey || !allNodes.some(function(n){return n.key===selectedNodeKey;})){
      var curN=allNodes.find(function(n){return n.st==="cur";})||allNodes[0];
      selectedNodeKey=curN?curN.key:null;
    }
    var byKey={};allNodes.forEach(function(n){byKey[n.key]=n;});
    var ancSet={}, ancChain=[];
    var walk=byKey[selectedNodeKey];
    while(walk){ancSet[walk.key]=true;ancChain.unshift("§"+walk.sec);walk=walk.prev?byKey[walk.prev]:null;}

    var y=18;
    var zones=[], headers=[], examBars=[], visibleNodes=[], edges=[], bridges=[];
    var prevChapMeta=null;
    var examsByAfter={};
    var lastChId=(COURSE.chapters[COURSE.chapters.length-1]||{}).id||"";
    (COURSE.exams||[]).forEach(function(exItem){
      var k=(exItem.afterChapter && COURSE.chapters.some(function(c){return c.id===exItem.afterChapter;})) ? exItem.afterChapter : lastChId;
      if(!examsByAfter[k]) examsByAfter[k]=[];
      examsByAfter[k].push(exItem);
    });
    function examMetaLine(exItem){
      if(exItem.hasGraded && exItem.hasCoding) return "考点墙 · "+exItem.sprintSec+" 秒判型 · "+exItem.codingCount+" 写码 + "+exItem.gradedCount+" 盲测";
      if(exItem.hasGraded) return "公式墙 · "+exItem.sprintSec+" 秒判型 · L1–L3 分级盲测 ("+exItem.gradedCount+" 题)";
      if(exItem.hasCoding) return "考点墙 · "+exItem.sprintSec+" 秒判型 · 站内写码 ("+exItem.codingCount+" 题)";
      return "高频公式墙 · 易混拆雷 · "+exItem.sprintSec+" 秒判型";
    }
    function appendChapterExams(chId, chAllDone, chInPath){
      var list=examsByAfter[chId]||[];
      list.forEach(function(exItem){
        if(prevChapMeta){
          bridges.push({x:W/2,y1:prevChapMeta.bottomY,y2:y,onPath:prevChapMeta.inPath && chInPath,done:prevChapMeta.allDone && chAllDone});
        }
        var ey=y;
        examBars.push({ex:exItem,y:ey,meta:examMetaLine(exItem)});
        prevChapMeta={bottomY:ey+56,allDone:chAllDone,inPath:chInPath};
        y=ey+56+32;
      });
    }

    COURSE.chapters.forEach(function(ch){
      var chDone=ch.sections.filter(function(s){return !!doneMap[s.sec];}).length;
      var allDone=chDone>=ch.sections.length;
      var isFolded=!!collapsedChaps[ch.id];
      var chInPath=ch.sections.some(function(s){return !!ancSet[s.sec];});

      if(prevChapMeta){
        bridges.push({x:W/2,y1:prevChapMeta.bottomY,y2:y,onPath:prevChapMeta.inPath && chInPath,done:prevChapMeta.allDone && allDone});
      }

      if(isFolded){
        var fy=y;
        headers.push({ch:ch,y:fy,done:chDone,allDone:allDone,folded:true});
        prevChapMeta={bottomY:fy+44,allDone:allDone,inPath:chInPath};
        y=fy+44+30;
        appendChapterExams(ch.id, allDone, chInPath);
        return;
      }

      var zTop=y;
      headers.push({ch:ch,y:zTop+10,done:chDone,allDone:allDone,folded:false});
      var startY=zTop+110;
      var secs=ch.sections;
      var prevInChap=null;

      if(isMob){
        var leftX=W*0.28, rightX=W*0.72, mobGap=90;
        var mobStartY=zTop+100;
        secs.forEach(function(s,si){
          var nd=byKey[s.sec];
          var nx=secs.length===1 ? W*0.5 : (si%2===0 ? leftX : rightX);
          var ny=mobStartY + si*mobGap;
          var pt={x:nx,y:ny,node:nd,mobile:true,inPath:!!ancSet[nd.key],done:nd.st==="done"};
          visibleNodes.push(pt);
          if(prevInChap){
            edges.push({from:prevInChap,to:pt,onPath:prevInChap.inPath && pt.inPath,done:prevInChap.done && pt.done});
          }
          prevInChap=pt;
        });
        var zH=100 + Math.max(0,secs.length-1)*mobGap + 74;
        zones.push({x:12,y:zTop,w:W-24,h:zH,ch:ch});
        prevChapMeta={bottomY:zTop+zH,allDone:allDone,inPath:chInPath};
        y=zTop+zH+32;
      }else{
        var perRow=3;
        var rows=Math.ceil(secs.length/perRow);
        var padX=Math.max(108, W*0.17);
        var spanX=Math.max(40, W-padX*2);
        var rowGap=100;

        secs.forEach(function(s,si){
          var nd=byKey[s.sec];
          var rIdx=Math.floor(si/perRow);
          var inRowCount=Math.min(perRow, secs.length - rIdx*perRow);
          var posInRow=si%perRow;
          var rtl=(rIdx%2)===1;
          var colSlot=rtl ? (inRowCount-1-posInRow) : posInRow;
          var frac=inRowCount===1 ? 0.5 : (inRowCount===2 ? (colSlot===0 ? 0.16 : 0.84) : (colSlot/(inRowCount-1)));
          var nx=padX + frac*spanX;
          var waveY=(inRowCount===3 && colSlot===1) ? -12 : 6;
          var ny=startY + rIdx*rowGap + waveY + 14;
          var pt={x:nx,y:ny,node:nd,mobile:false,inPath:!!ancSet[nd.key],done:nd.st==="done"};
          visibleNodes.push(pt);
          if(prevInChap){
            edges.push({from:prevInChap,to:pt,onPath:prevInChap.inPath && pt.inPath,done:prevInChap.done && pt.done});
          }
          prevInChap=pt;
        });
        var zH=106 + rows*rowGap + 24;
        zones.push({x:14,y:zTop,w:W-28,h:zH,ch:ch});
        prevChapMeta={bottomY:zTop+zH,allDone:allDone,inPath:chInPath};
        y=zTop+zH+34;
      }
      appendChapterExams(ch.id, allDone, chInPath);
    });

    var totalH=Math.max(240, y-8);
    board.style.height=totalH+"px";

    var svgParts=[];
    zones.forEach(function(z){
      svgParts.push('<rect class="vm-zone" x="'+z.x+'" y="'+z.y+'" width="'+z.w+'" height="'+z.h+'" rx="16"></rect>');
    });
    bridges.forEach(function(br){
      var stCls=br.onPath?" is-path":(br.done?" is-done":"");
      var yStart=br.y1+5, yTip=br.y2-5;
      if(yTip<=yStart+6) return;
      svgParts.push(
        '<line class="vm-bridge-stem'+stCls+'" x1="'+br.x.toFixed(1)+'" y1="'+yStart.toFixed(1)+'" x2="'+br.x.toFixed(1)+'" y2="'+yTip.toFixed(1)+'"></line>'+
        '<polyline class="vm-chev'+stCls+'" points="'+(br.x-5).toFixed(1)+','+(yTip-5.5).toFixed(1)+' '+br.x.toFixed(1)+','+yTip.toFixed(1)+' '+(br.x+5).toFixed(1)+','+(yTip-5.5).toFixed(1)+'"></polyline>'
      );
    });
    edges.forEach(function(e){
      var a=e.from, b=e.to;
      var cls="vm-edge"+(e.onPath?" is-path":(e.done?" is-done":""));
      var d="";
      if(Math.abs(a.y-b.y)<36){
        var midX=(a.x+b.x)/2;
        d="M "+a.x.toFixed(1)+" "+a.y.toFixed(1)+" Q "+midX.toFixed(1)+" "+(Math.min(a.y,b.y)-14).toFixed(1)+", "+b.x.toFixed(1)+" "+b.y.toFixed(1);
      }else{
        var midY=(a.y+b.y)/2;
        d="M "+a.x.toFixed(1)+" "+a.y.toFixed(1)+" C "+a.x.toFixed(1)+" "+midY.toFixed(1)+", "+b.x.toFixed(1)+" "+midY.toFixed(1)+", "+b.x.toFixed(1)+" "+b.y.toFixed(1);
      }
      svgParts.push('<path class="'+cls+'" d="'+d+'"></path>');
    });

    var hdrHtml=headers.map(function(h){
      return '<button type="button" class="vm-chap-hd'+(h.folded?" is-collapsed":"")+(h.allDone?" is-done":"")+'" id="vch-'+h.ch.id+'" data-fold-ch="'+h.ch.id+'" style="top:'+h.y+'px">'+
        '<div class="vm-ch-l"><span class="vm-ch-no">'+h.ch.no+'</span><span class="vm-ch-title">'+escH(h.ch.title)+'</span></div>'+
        '<div class="vm-ch-r"><span>'+h.done+'/'+h.ch.sections.length+(h.allDone?" 已通关":"")+'</span><span>'+(h.folded?"展开 ▾":"收起 ▴")+'</span></div>'+
      '</button>';
    }).join("");

    var nodesHtml=visibleNodes.map(function(pt){
      var n=pt.node;
      var sel=n.key===selectedNodeKey;
      var cls="vm-node st-"+n.st+(sel?" is-sel":"")+(pt.mobile?" is-mobile":"");
      if(pt.mobile){
        var orbR=n.st==="cur"?20:18;
        return '<button type="button" class="'+cls+'" data-nkey="'+n.key+'" style="left:'+pt.x.toFixed(1)+'px;top:'+(pt.y-orbR).toFixed(1)+'px">'+
          (n.badge?'<span class="vm-sat">'+escH(n.badge)+'</span>':'')+
          '<span class="vm-orb">'+(n.st==="done"?"✓":n.sec)+'</span>'+
          '<span class="vm-tag">§'+n.sec+' '+escH(n.title)+'</span>'+
        '</button>';
      }
      return '<button type="button" class="'+cls+'" data-nkey="'+n.key+'" style="left:'+pt.x.toFixed(1)+'px;top:'+pt.y.toFixed(1)+'px">'+
        (n.badge?'<span class="vm-sat">'+escH(n.badge)+'</span>':'')+
        '<span class="vm-orb">'+(n.st==="done"?"✓":n.sec)+'</span>'+
        '<span class="vm-tag">'+escH(n.title)+'</span>'+
      '</button>';
    }).join("");

    var examBarsHtml=examBars.map(function(eb){
      return '<a class="vm-exam-bar" id="vex-'+eb.ex.id+'" href="'+eb.ex.file+'" style="top:'+eb.y+'px">'+
        '<div class="vm-ex-l">'+
          '<span class="vm-ex-tag">'+window.__labIcon("zap")+' 阶段冲刺</span>'+
          '<div class="vm-ex-txt"><b>'+eb.ex.shortTitle+'</b><small>'+eb.meta+'</small></div>'+
        '</div>'+
        '<span class="vm-ex-go">进入冲刺 →</span>'+
      '</a>';
    }).join("");

    board.innerHTML='<svg class="vmap-svg" viewBox="0 0 '+W+' '+totalH+'" aria-hidden="true">'+svgParts.join("")+'</svg>'+hdrHtml+examBarsHtml+nodesHtml;

    var jumpParts=[];
    COURSE.chapters.forEach(function(ch){
      var hasSel=ch.sections.some(function(s){return s.sec===selectedNodeKey;});
      jumpParts.push('<button type="button" class="vmap-j'+(hasSel?" is-cur":"")+'" data-jump-ch="'+ch.id+'">'+ch.no+'</button>');
      (examsByAfter[ch.id]||[]).forEach(function(exItem){
        var shortTag=/final|期末/i.test(exItem.id+exItem.shortTitle) ? "期末冲刺" : (/midterm|期中/i.test(exItem.id+exItem.shortTitle) ? "期中冲刺" : "冲刺");
        jumpParts.push('<button type="button" class="vmap-j is-exam" data-jump-ex="'+exItem.id+'">'+shortTag+'</button>');
      });
    });
    document.getElementById("vmap-jumps").innerHTML=jumpParts.join("");

    var doneChaps=COURSE.chapters.filter(function(ch){return ch.sections.every(function(s){return !!doneMap[s.sec];});});
    var allDoneFolded=doneChaps.length>0 && doneChaps.every(function(ch){return !!collapsedChaps[ch.id];});
    document.getElementById("btn-fold-done").textContent=allDoneFolded?"展开全部 "+COURSE.chapters.length+" 章":"收起已通关章";

    var cur=byKey[selectedNodeKey]||allNodes[0];
    if(cur){
      var isDone=!!doneMap[cur.sec];
      var lineageTxt=ancChain.length>4
        ? ancChain[0]+" → … → "+ancChain.slice(-3).join(" → ")
        : ancChain.join(" → ");
      document.getElementById("const-inspector").innerHTML=
        '<div class="ci-meta">'+
          '<span class="ci-lineage">前置路径：'+escH(lineageTxt)+'</span>'+
          '<h3 class="ci-title">§'+cur.sec+' '+escH(cur.title)+(cur.badge?' · <span style="color:var(--primary-ink);font-size:12.5px">'+escH(cur.badge)+'</span>':'')+'</h3>'+
          '<div class="ci-sub">'+cur.chNo+' '+escH(cur.chTitle)+' · 状态：<b>'+(isDone?"已精读 ✓":(cur.st==="cur"?"上次读到":"待开启"))+'</b></div>'+
        '</div>'+
        '<div class="ci-acts">'+
          '<button type="button" class="lab-btn is-ghost" id="ci-toggle-done" data-sec="'+cur.sec+'">'+(isDone?"↺ 标为未学":"✓ 标为已精读")+'</button>'+
          '<a class="lab-btn is-accent" href="'+cur.href+'">翻开本节学案 →</a>'+
        '</div>';
    }
  }`}

  function renderLedger(doneMap){
    var q=ledgerQuery.trim().toLowerCase();
    var examsByAfter={};
    var lastChId=(COURSE.chapters[COURSE.chapters.length-1]||{}).id||"";
    (COURSE.exams||[]).forEach(function(exItem){
      var k=(exItem.afterChapter && COURSE.chapters.some(function(c){return c.id===exItem.afterChapter;})) ? exItem.afterChapter : lastChId;
      if(!examsByAfter[k]) examsByAfter[k]=[];
      examsByAfter[k].push(exItem);
    });
    var parts=[];
    COURSE.chapters.forEach(function(ch){
      if(ledgerFilter!=="exam"){
        var chDone=ch.sections.filter(function(s){return !!doneMap[s.sec];}).length;
        var chPct=Math.round(chDone/Math.max(1,ch.sections.length)*100);
        var rows=ch.sections.filter(function(s){
          var isDone=!!doneMap[s.sec];
          if(ledgerFilter==="done" && !isDone) return false;
          if(ledgerFilter==="todo" && isDone) return false;
          if(ledgerFilter==="focus" && !s.badge) return false;
          if(q && (s.sec+" "+s.title+" "+(s.badge||"")+" "+(s.kw||"")).toLowerCase().indexOf(q)<0) return false;
          return true;
        });
        if(rows.length){
          parts.push('<details class="l-group" open>'+
            '<summary>'+
              '<div class="lg-l"><span class="lg-no">'+ch.no+'</span><span class="lg-t">'+ch.title+'</span></div>'+
              '<div class="lg-r"><span>'+chDone+'/'+ch.sections.length+'</span><span class="lg-mini-bar"><i style="width:'+chPct+'%"></i></span></div>'+
            '</summary>'+
            '<div class="l-rows">'+
              rows.map(function(s){
                var isDone=!!doneMap[s.sec];
                return '<div class="l-row'+(isDone?" is-done":"")+'">'+
                  '<button type="button" class="l-chk'+(isDone?" is-done":"")+'" data-toggle-sec="'+s.sec+'" aria-pressed="'+(isDone?"true":"false")+'">'+(isDone?"✓":"")+'</button>'+
                  '<span class="l-sec">§'+s.sec+'</span>'+
                  '<a class="l-title" href="'+s.href+'">'+escH(s.title)+'</a>'+
                  (s.badge?'<span class="l-badge">'+s.badge+'</span>':'<span class="l-badge-empty"></span>')+
                  '<a class="l-go" href="'+s.href+'">打开 →</a>'+
                '</div>';
              }).join("")+
            '</div>'+
          '</details>');
        }
      }
      if(ledgerFilter==="all" || ledgerFilter==="exam"){
        (examsByAfter[ch.id]||[]).forEach(function(exItem){
          if(q && (exItem.shortTitle+" "+exItem.title+" 考前冲刺 期中 期末").toLowerCase().indexOf(q)<0) return;
          var metaTxt=(exItem.hasGraded && exItem.hasCoding)
            ? ("考点墙 · "+exItem.sprintSec+"s 判型 · "+exItem.codingCount+" 写码 + "+exItem.gradedCount+" 盲测")
            : exItem.hasGraded
            ? ("公式墙 · "+exItem.sprintSec+"s 判型 · "+exItem.gradedCount+" 题分级盲测")
            : (exItem.hasCoding ? ("考点墙 · "+exItem.sprintSec+"s 判型 · "+exItem.codingCount+" 题写码") : ("高频公式墙 · "+exItem.sprintSec+"s 判型"));
          parts.push('<a class="l-exam-row" href="'+exItem.file+'">'+
            '<div class="l-exam-l">'+
              '<span class="l-exam-pill">'+window.__labIcon("zap")+' 阶段冲刺</span>'+
              '<span class="l-exam-title">'+exItem.shortTitle+'</span>'+
            '</div>'+
            '<div style="display:flex;align-items:center;gap:10px;flex:0 0 auto">'+
              '<span class="l-exam-meta">'+metaTxt+'</span>'+
              '<span class="l-go">进入冲刺 →</span>'+
            '</div>'+
          '</a>');
        });
      }
    });
    document.getElementById("ledger-groups").innerHTML=parts.join("") || '<div class="l-empty">当前筛选下暂无匹配小节。</div>';
  }

  function escH(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
  function renderAll(){
    var doneMap=getDoneMap();
    var stats=computeStats(doneMap);
    var last=getLastSection();

    document.getElementById("ah-switch").innerHTML=
      '<span class="ah-folder-lbl">'+window.__labIcon("folder")+' '+COURSE.folderName+'</span>'+
      SIBLINGS.map(function(x){
        return '<a class="ah-sw'+(x.id===COURSE.id?" is-on":"")+'" href="'+x.href+'">'+x.code+'</a>';
      }).join("");

    var offset=CIRC*(1-stats.pct/100);
    var vtCourseId=String(COURSE.id||"").replace(/[^a-zA-Z0-9_-]/g,"-");
    document.getElementById("ah-body").innerHTML=
      '<div>'+
        '<div class="ah-kicker"><span>'+COURSE.code+'</span>'+(COURSE.term?'<span>·</span><span>'+COURSE.term+'</span>':'')+'</div>'+
        '<div class="ah-title-line"><h1 style="view-transition-name:vt-ct-'+vtCourseId+'">'+escH(COURSE.name)+'</h1><span>'+escH(COURSE.en)+'</span></div>'+
        '<p class="ah-blurb">'+escH(COURSE.blurb)+'</p>'+
        '<div class="ah-cta-row">'+
          '<a class="ah-resume-card">'+
            '<div><small>上次学习书签 · 1 秒继续</small><b></b></div>'+
            '<span class="ah-resume-go">→</span>'+
          '</a>'+
        '</div>'+
      '</div>'+
      '<div class="ah-gauge">'+
        '<div class="ah-ring">'+
          '<svg viewBox="0 0 82 82" aria-hidden="true">'+
            '<circle class="r-bg" cx="41" cy="41" r="34"></circle>'+
            '<circle class="r-fg" cx="41" cy="41" r="34" stroke-dasharray="'+CIRC.toFixed(1)+'" stroke-dashoffset="'+offset.toFixed(1)+'"></circle>'+
          '</svg>'+
          '<b>'+stats.pct+'%</b>'+
        '</div>'+
        '<small>已精读 '+stats.done+' / '+stats.total+' 节</small>'+
      '</div>';

    var resume=document.querySelector("#ah-body .ah-resume-card");
    resume.href=last.href;
    resume.querySelector("b").textContent=last.label;
    ${graphData ? "refreshSkillMap();" : "renderVerticalMap(doneMap);"}
    renderLedger(doneMap);

    document.getElementById("dist-list").innerHTML=COURSE.chapters.map(function(ch){
      var d=ch.sections.filter(function(s){return !!doneMap[s.sec];}).length;
      var p=Math.round((d/Math.max(1,ch.sections.length))*100);
      return '<div class="dist-row">'+
        '<div class="dist-top"><span>'+ch.no+' '+ch.title+'</span><b>'+p+'%</b></div>'+
        '<div class="dist-bar"><i style="width:'+p+'%"></i></div>'+
      '</div>';
    }).join("");

    renderPluginDock();
    if(canvasCtrl) canvasCtrl.redraw();
  }

  function renderPluginDock(){
    var st=window.LearnStore?window.LearnStore.getPlugins():{};
    var onCnt=PLUGINS.filter(function(p){return !!st[p.id];}).length;
    document.getElementById("r-pl-cnt").textContent=onCnt+"/"+PLUGINS.length;
    var showPl=plExpanded?PLUGINS:PLUGINS.slice(0,4);
    var plList=document.getElementById("r-pl-list");
    plList.classList.toggle("is-expanded",plExpanded);
    plList.innerHTML=
      '<div class="r-pl is-base"><span>'+window.__labIcon("lock")+' 基础阅读（L1）</span><span class="r-dot">✓</span></div>'+
      showPl.map(function(p){
        var on=!!st[p.id];
        return '<button type="button" class="r-pl'+(on?" is-on":"")+'" data-pl="'+p.id+'" aria-pressed="'+(on?"true":"false")+'">'+
          '<span>'+p.name+'</span><span class="r-dot">'+(on?"✓":"+")+'</span>'+
        '</button>';
      }).join("");
    var moreBtn=document.getElementById("r-pl-more");
    if(PLUGINS.length>4){
      moreBtn.style.display="block";
      moreBtn.textContent=plExpanded?"收起插件列表 ▴":"展开其余 "+(PLUGINS.length-4)+" 个插件 ▾";
    }else{
      moreBtn.style.display="none";
    }
  }
  window.addEventListener("learn:plugins",renderPluginDock);
  window.addEventListener("storage",function(e){if(!e.key || e.key===window.LearnStore.KEYS.plugins) renderPluginDock();});
  window.addEventListener("pageshow",function(e){if(e.persisted) renderPluginDock();});

  function toggleSectionDone(sec, anchorEl){
    var br=anchorEl&&anchorEl.getBoundingClientRect?anchorEl.getBoundingClientRect():null;
    var m=getDoneMap();
    m[sec]=!m[sec];
    saveDoneMap(m);
    renderAll();
    if(m[sec] && br && (br.width||br.height) && window.__labBurst){
      window.__labBurst(br.left+br.width/2,br.top+br.height/2);
    }
    if(window.__labToast) window.__labToast("§"+sec+(m[sec]?" 已标为精读 ✓":" 已取消精读"));
  }

  document.getElementById("r-pl-more").addEventListener("click",function(){
    plExpanded=!plExpanded;
    var plList=document.getElementById("r-pl-list");
    if(window.__labSwap) window.__labSwap(plList,function(){renderAll();});
    else renderAll();
  });

${graphData ? "" : `  document.getElementById("atlas-mode").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-am]");
    if(!b) return;
    var mode=b.getAttribute("data-am");
    var isAtlasNow=document.getElementById("pane-atlas").classList.contains("is-on");
    if((mode==="atlas" && isAtlasNow) || (mode==="compact" && !isAtlasNow)) return;
    document.querySelectorAll("#atlas-mode button").forEach(function(x){
      var on=x===b;x.classList.toggle("is-on",on);x.setAttribute("aria-selected",on?"true":"false");
    });
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    document.getElementById("pane-atlas").classList.toggle("is-on",mode==="atlas");
    document.getElementById("pane-ledger").classList.toggle("is-on",mode==="compact");
    document.getElementById("atlas-mode-hint").textContent=mode==="atlas"
      ? "✦ 纵向 S 弯图谱：点击章头可折叠已学章节"
      : "☰ 极简清单：快速筛选、搜索与打勾记录进度";
    if(mode==="atlas") renderVerticalMap(getDoneMap());
  });

  document.getElementById("vmap-board").addEventListener("click",function(e){
    var fh=e.target.closest&&e.target.closest("[data-fold-ch]");
    if(fh){
      var chId=fh.getAttribute("data-fold-ch");
      var boardEl=document.getElementById("vmap-board");
      var runFold=function(){
        collapsedChaps[chId]=!collapsedChaps[chId];
        renderVerticalMap(getDoneMap());
      };
      if(window.__labSwap) window.__labSwap(boardEl,runFold,{dy:3});
      else runFold();
      return;
    }
    var n=e.target.closest&&e.target.closest("[data-nkey]");
    if(n){
      selectedNodeKey=n.getAttribute("data-nkey");
      renderVerticalMap(getDoneMap());
      var insp=document.getElementById("const-inspector");
      if(insp && window.__labSwap) window.__labSwap(insp,{dy:3});
    }
  });
  document.getElementById("vmap-jumps").addEventListener("click",function(e){
    var exBtn=e.target.closest&&e.target.closest("[data-jump-ex]");
    if(exBtn){
      var exEl=document.getElementById("vex-"+exBtn.getAttribute("data-jump-ex"));
      if(exEl){
        var tyEx=Math.max(0,exEl.getBoundingClientRect().top+window.scrollY-96);
        if(window.__labScrollTo) window.__labScrollTo(tyEx);
        else exEl.scrollIntoView({behavior:"smooth",block:"center"});
      }
      return;
    }
    var b=e.target.closest&&e.target.closest("[data-jump-ch]");
    if(!b) return;
    var chId=b.getAttribute("data-jump-ch");
    collapsedChaps[chId]=false;
    renderVerticalMap(getDoneMap());
    var el=document.getElementById("vch-"+chId);
    if(el){
      var ty=Math.max(0,el.getBoundingClientRect().top+window.scrollY-84);
      if(window.__labScrollTo) window.__labScrollTo(ty);
      else el.scrollIntoView({behavior:"smooth",block:"center"});
    }
  });
  document.getElementById("btn-fold-done").addEventListener("click",function(){
    var dm=getDoneMap();
    var doneChaps=COURSE.chapters.filter(function(ch){return ch.sections.every(function(s){return !!dm[s.sec];});});
    var allFolded=doneChaps.length>0 && doneChaps.every(function(ch){return !!collapsedChaps[ch.id];});
    var boardEl=document.getElementById("vmap-board");
    var runBatch=function(){
      if(allFolded){collapsedChaps={};}
      else{doneChaps.forEach(function(ch){collapsedChaps[ch.id]=true;});}
      renderVerticalMap(dm);
    };
    if(window.__labSwap) window.__labSwap(boardEl,runBatch,{dy:3});
    else runBatch();
  });
  document.getElementById("const-inspector").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("#ci-toggle-done");
    if(b) toggleSectionDone(b.getAttribute("data-sec"),b);
  });`}

  document.getElementById("ledger-filters").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-lf]");
    if(!b) return;
    ledgerFilter=b.getAttribute("data-lf");
    document.querySelectorAll("#ledger-filters button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    var lg=document.getElementById("ledger-groups");
    if(window.__labSwap) window.__labSwap(lg,function(){renderLedger(getDoneMap());});
    else renderLedger(getDoneMap());
  });
  document.getElementById("ledger-q").addEventListener("input",function(e){
    ledgerQuery=e.target.value||"";
    renderLedger(getDoneMap());
  });
  document.getElementById("ledger-groups").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-toggle-sec]");
    if(b) toggleSectionDone(b.getAttribute("data-toggle-sec"),b);
  });
  document.getElementById("r-pl-list").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-pl]");
    if(!b || !window.LearnStore) return;
    var pid=b.getAttribute("data-pl");
    var st=window.LearnStore.getPlugins();
    st=window.LearnStore.setPlugins({[pid]:!st[pid]});
    if(st.ok===false){
      window.__labToast("插件设置未保存，请检查浏览器存储空间或权限");
      return;
    }
    if(window.__labToast) window.__labToast((st[pid]?"已开启插件：":"已关闭插件：")+b.querySelector("span").textContent);
  });

${graphData ? "" : `  window.addEventListener("resize",function(){renderVerticalMap(getDoneMap());});`}
  canvasCtrl=createLivingMathCanvas(document.getElementById("ah-canvas"),function(){return {course:COURSE};});
  renderAll();
  (function syncCourseReviewBadge(){
    var b=document.getElementById("cp-rev-badge");
    if(!b || !window.LearnStore || !window.LearnStore.getLedgerStats) return;
    var st=window.LearnStore.getLedgerStats(COURSE.id);
    b.textContent=st.dueNow>0?("到期 "+st.dueNow+" →"):(st.total>0?(st.total+" 题 →"):"→");
  })();
})();
`;

  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${course.title} · 课程主页 · Learn</title>
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${COURSE_PAGE_CSS}${graphData ? PAN_ZOOM_CSS + SKILL_MAP_CSS + GRAPH_SHELL_CSS : ""}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, ctx: course.title })}
<div class="cp-wrap">
  <section class="atlas-hero">
    <canvas id="ah-canvas" aria-hidden="true"></canvas>
    <div class="atlas-scrim" aria-hidden="true"></div>
    <div class="ah-top">
      <a class="lab-btn" href="${REL}index.html" style="padding:5px 12px">← 返回学习空间</a>
      <div class="ah-switch" id="ah-switch" aria-label="本组课程"></div>
    </div>
    <div class="ah-body" id="ah-body"></div>
  </section>

  <div class="atlas-grid${graphData ? " has-map" : ""}">
    <main>
      <div class="atlas-ctrl-bar">
        <div style="font:800 13px var(--sans);color:var(--ink2)" id="atlas-mode-hint">${graphData ? "" : "✦ 纵向 S 弯图谱：点击章头可折叠已学章节"}</div>
        <div class="atlas-mode" id="atlas-mode" data-slide-group role="tablist" aria-label="${graphData ? "切换星图画布或章节目录" : "切换星轨图谱或实用清单"}">
          <button type="button" class="is-on" data-am="atlas" role="tab" aria-selected="true">${graphData ? "星图画布" : "✦ 漫游图谱"}</button>
          <button type="button" data-am="compact" role="tab" aria-selected="false">${graphData ? "章节目录" : "☰ 极简清单"}</button>
        </div>
      </div>

      <div class="mode-pane is-on" id="pane-atlas">
        ${graphData ? '<div id="skill-map-host"></div>' : `<section class="vmap-shell">
          <div class="vmap-top">
            <div class="vmap-jumps" id="vmap-jumps" data-drag-scroll data-scroll-fade></div>
            <button type="button" class="lab-btn is-ghost" id="btn-fold-done" style="padding:4px 10px;font-size:11.5px">收起已通关章</button>
          </div>
          <div class="vmap-board" id="vmap-board"></div>
          <div class="const-inspector" id="const-inspector"></div>
        </section>`}
      </div>

      <div class="mode-pane" id="pane-ledger">${graphData ? `
        <button type="button" class="lab-btn is-accent" id="skill-map-launch" aria-haspopup="dialog" aria-controls="skill-map-dialog">打开全屏知识星图</button>` : ""}
        <section class="ledger-shell">
          <div class="ledger-bar">
            <div class="ledger-filters" id="ledger-filters" data-slide-group data-slide-clip>
              <button type="button" class="l-pill is-on" data-lf="all">全部</button>
              <button type="button" class="l-pill" data-lf="todo">未完成</button>
              <button type="button" class="l-pill" data-lf="focus">含互动·伴读</button>
              <button type="button" class="l-pill" data-lf="exam">考前冲刺</button>
              <button type="button" class="l-pill" data-lf="done">已精读</button>
            </div>
            <div class="ledger-search">
              <span style="color:var(--ink2)">⌕</span>
              <input type="search" id="ledger-q" placeholder="快速筛章节标题或编号…">
            </div>
          </div>
          <div class="ledger-groups" id="ledger-groups"></div>
        </section>
      </div>
    </main>

    <aside class="atlas-rail" aria-label="课程仪表与插件坞">
      <div class="rail-card">
        <h3>章节掌握度分布</h3>
        <div class="dist-list" id="dist-list"></div>
      </div>
      <div class="rail-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
          <h3 style="margin:0">全局插件开关 <small id="r-pl-cnt" style="font:700 11.5px ui-monospace,monospace;color:var(--accent)"></small></h3>
          <a href="${REL}settings.html" data-open-settings style="font:800 11.5px var(--sans);color:var(--accent);text-decoration:none">设置 →</a>
        </div>
        <div class="r-pl-list" id="r-pl-list"></div>
        <button type="button" class="r-pl-more" id="r-pl-more"></button>
      </div>
      <div class="rail-card">
        <h3>关联学习入口</h3>
        <div class="rail-links">
          <a class="rail-link" href="${REL}review.html?course=${course.id}"><span>${IC("target")} 本课薄弱点与间隔复盘</span><span id="cp-rev-badge">→</span></a>
          ${[
            glossaryMeta && `<a class="rail-link" href="${glossaryMeta.file}"><span>${IC("book")} 本课双语术语词典（${glossaryMeta.total} 词）</span><span>→</span></a>`,
            ...exams.map((exItem) => `<a class="rail-link" href="${exItem.file}"><span>${IC("zap")} ${exItem.shortTitle}</span><span>→</span></a>`),
          ].filter(Boolean).join("\n          ")}
          <a class="rail-link" href="${REL}plugin-guide.html"><span>${IC("puzzle")} 插件分级与注意事项</span><span>→</span></a>
          <a class="rail-link" href="${REL}settings.html" data-open-settings><span>${IC("settings")} 主题、字号与动效设置</span><span>→</span></a>
        </div>
      </div>
    </aside>
  </div>
</div>
${graphData ? `<dialog id="skill-map-dialog" aria-labelledby="skill-map-title">
  <header><span id="skill-map-title">知识星图</span><button type="button" class="lab-btn" id="skill-map-close" autofocus>关闭</button></header>
  <div id="skill-map-mobile"></div>
</dialog>
` : ""}${siteSearchMount(REL)}
${probesHtml}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>${graphData ? `
<script>${PAN_ZOOM_JS}</script>
<script>${NODE_MASTERY_JS}</script>
<script>${SKILL_MAP_JS}</script>` : ""}
<script>${courseJs}</script>
</body></html>`;
}
