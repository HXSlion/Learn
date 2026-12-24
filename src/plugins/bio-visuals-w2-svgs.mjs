/* ============================================================
   Learn · BIOL 110 Wave 2（Week 5–7）高精度程序化双语矢量图库
   - 独立数据模块，避免 bio-visuals.mjs 膨胀；全部使用 sci-primitives 自适应盒与 sciMask 遮名自测
   - 100% 遵循分子极性（5'→3'、PAM 5'-NGG-3'、MHC I/II、Pr↔Pfr），自动纳入 verify-schema 几何零溢出门禁
   ============================================================ */

import { sciBox, sciPill, sciMask, sciMembraneBand } from "../core/svg-primitives.mjs";

/* ── 23. Ch16 DNA 复制叉精准极性与酶分工 + Meselson-Stahl 半保留证明（720×510） ── */
function svgDnaReplication() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="510" viewBox="0 0 720 510" role="img" aria-label="DNA 复制叉前导链与后随链极性分工及半保留复制证明">
    <rect x="10" y="10" width="700" height="316" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">DNA 复制叉（Replication Fork）：两条新链永远只沿 5' → 3' 合成</text>

    <!-- Parent duplex on right, fork opening to left -->
    <path d="M510,164 C555,144 590,184 635,164 C662,152 680,158 692,164" fill="none" stroke="var(--ink)" stroke-width="3.2"/>
    <path d="M510,188 C555,208 590,168 635,188 C662,200 680,194 692,188" fill="none" stroke="var(--ink2)" stroke-width="3.2"/>
    <!-- Fork opening branches -->
    <path d="M510,164 C465,126 420,108 36,108" fill="none" stroke="var(--ink)" stroke-width="3"/>
    <path d="M510,188 C465,226 420,248 36,248" fill="none" stroke="var(--ink2)" stroke-width="3"/>

    <!-- Polarity markers on template strands -->
    <text x="36" y="96" font-size="11.5" font-weight="800" fill="var(--ink)">模板 3'</text>
    <text x="454" y="100" font-size="11.5" font-weight="800" fill="var(--ink)">5' →</text>
    <text x="36" y="272" font-size="11.5" font-weight="800" fill="var(--ink2)">模板 5'</text>
    <text x="454" y="266" font-size="11.5" font-weight="800" fill="var(--ink2)">3' →</text>

    <!-- Leading strand (continuous 5' -> 3' into fork) -->
    <line x1="72" y1="126" x2="432" y2="126" stroke="var(--accent)" stroke-width="4.2" stroke-linecap="round"/>
    <polygon points="432,119 446,126 432,133" fill="var(--accent)"/>
    <text x="72" y="146" font-size="11.5" font-weight="800" fill="var(--accent)">5' 前导链 Leading Strand（连续合成 → 3'）</text>

    <!-- Lagging strand (Okazaki fragments synthesized 5' -> 3' away from fork) -->
    <line x1="422" y1="226" x2="318" y2="226" stroke="var(--primary)" stroke-width="4.2" stroke-linecap="round"/>
    <polygon points="318,219 304,226 318,233" fill="var(--primary)"/>
    <line x1="286" y1="226" x2="176" y2="226" stroke="var(--primary)" stroke-width="4.2" stroke-linecap="round"/>
    <polygon points="176,219 162,226 176,233" fill="var(--primary)"/>
    <line x1="146" y1="226" x2="64" y2="226" stroke="var(--primary)" stroke-width="4.2" stroke-linecap="round"/>
    <polygon points="64,219 50,226 64,233" fill="var(--primary)"/>
    <!-- RNA primers (short amber ticks at 5' start of each Okazaki) -->
    <line x1="422" y1="226" x2="404" y2="226" stroke="var(--sci-atp)" stroke-width="6" stroke-linecap="round"/>
    <line x1="286" y1="226" x2="268" y2="226" stroke="var(--sci-atp)" stroke-width="6" stroke-linecap="round"/>
    <text x="230" y="210" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--primary-ink)">← 3' 后随链冈崎片段 Okazaki Fragments（仍为 5' → 3'）</text>

    <!-- Key enzymes with sciMask -->
    ${sciMask("rep-heli", 448, 152, 118, 46, sciBox(507, 175, ["Helicase 解旋酶", "断氢键解开双链"], { fs: 12, subFs: 10.5, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 哪类酶解链")}
    ${sciMask("rep-topo", 568, 72, 128, 46, sciBox(632, 95, ["Topoisomerase", "解除前方超螺旋"], { fs: 11.5, subFs: 10.5, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" }), "? 解除扭转酶")}
    ${sciMask("rep-prim", 322, 274, 146, 42, sciBox(395, 295, ["Primase 合成 RNA 引物"], { fs: 11.5, fill: "var(--sci-atp-soft)", stroke: "var(--sci-atp)", textFill: "var(--sci-atp)" }), "? 提供 3'-OH")}
    ${sciMask("rep-lig", 118, 274, 158, 42, sciBox(197, 295, ["DNA Ligase 封口冈崎片段"], { fs: 11.5, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? 封口缺口酶")}
    ${sciPill(596, 250, "SSB 稳定单链防复合", { fs: 11, fill: "var(--lab-surface-2)", stroke: "var(--lab-border-soft)", textFill: "var(--ink2)" })}

    <!-- Bottom Panel: Meselson-Stahl 15N -> 14N -->
    <rect x="10" y="340" width="700" height="160" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="366" font-size="14.5" font-weight="800" fill="var(--accent)">Meselson-Stahl（¹⁵N → ¹⁴N）离心条带与端粒（Telomere）</text>
    ${sciBox(122, 434, ["亲代 0 代（¹⁵N）", "1 条纯重带（底部）", "全旧双链"], { fs: 12.5, subFs: 11, minW: 176, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
    ${sciMask("rep-ms1", 232, 392, 184, 84, sciBox(324, 434, ["第 1 代（¹⁴N）", "1 条纯杂合中带", "淘汰全保留模型！"], { fs: 12.5, subFs: 11, minW: 184, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 第 1 代条带")}
    ${sciMask("rep-ms2", 436, 392, 252, 84, sciBox(562, 434, ["第 2 代 & 端粒缩短", "50% 中带 + 50% 轻带 → 证半保留", "人类端粒 TTAGGG · 生殖细胞有端粒酶"], { fs: 12, subFs: 10.8, minW: 252, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? 第 2 代与端粒")}
  </svg>`;
}

/* ── 24. Ch17 真核转录加工（核内）→ 核糖体翻译 A/P/E 与 SRP 靶向（胞质）（720×500） ── */
function svgTranscriptionSplicing() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="500" viewBox="0 0 720 500" role="img" aria-label="真核基因表达：核内转录剪接加工与胞质核糖体翻译及SRP靶向">
    <!-- Top: Nucleus -->
    <rect x="10" y="10" width="700" height="224" rx="14" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="1.6"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">细胞核内：转录（无需引物，读模板 3'→5'，写 RNA 5'→3'）+ 三步加工</text>

    ${sciBox(118, 108, ["1. 转录起始", "TATA Box + 通用 TF", "+ RNA Pol II 启动"], { fs: 12.5, subFs: 11, minW: 180, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" })}
    <line x1="212" y1="108" x2="246" y2="108" stroke="var(--ink2)" stroke-width="2"/>
    <polygon points="246,103 256,108 246,113" fill="var(--ink2)"/>

    ${sciMask("tx-proc", 260, 62, 212, 92, sciBox(366, 108, ["2. 5' 加帽 & 3' 加尾", "5' 修饰 G 帽 + 3' Poly-A 尾", "护航出核 · 防降解 · 助结合核糖体"], { fs: 12, subFs: 10.5, minW: 212, fill: "var(--sci-atp-soft)", stroke: "var(--sci-atp)", textFill: "var(--sci-atp)" }), "? 两端加帽加尾功能")}
    <line x1="476" y1="108" x2="508" y2="108" stroke="var(--ink2)" stroke-width="2"/>
    <polygon points="508,103 518,108 508,113" fill="var(--ink2)"/>

    ${sciMask("tx-splice", 522, 62, 174, 92, sciBox(609, 108, ["3. 剪接体 Spliceosome", "切内含子 Introns", "连外显子 · 可变剪接"], { fs: 12, subFs: 10.5, minW: 174, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? 谁切内含子")}

    <!-- Pre-mRNA vs Mature mRNA bar -->
    <rect x="24" y="176" width="672" height="44" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="360" y="203" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--ink)">成熟 mRNA：5' Cap ─ [5' UTR] ─ AUG 起始 ─ Exons ─ UAA/UAG/UGA 终止 ─ [3' UTR] ─ Poly-A</text>

    <!-- Bottom: Cytoplasm Translation & SRP -->
    <rect x="10" y="252" width="700" height="238" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="278" font-size="15" font-weight="800" fill="var(--primary-ink)">细胞质：核糖体（rRNA 核酶）三槽翻译（N → C）与分泌蛋白 SRP 停靠</text>

    <!-- A, P, E sites -->
    ${sciBox(122, 360, ["E 位（Exit）", "空载 tRNA 离场", "退出核糖体"], { fs: 12.5, subFs: 11, minW: 158, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
    ${sciMask("tl-p", 216, 314, 166, 92, sciBox(299, 360, ["P 位（Peptidyl）", "挂着生长中的多肽链", "起始 Met-tRNA 直落此处"], { fs: 12, subFs: 10.5, minW: 166, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 肽链驻留槽位")}
    ${sciMask("tl-a", 394, 314, 168, 92, sciBox(478, 360, ["A 位（Aminoacyl）", "迎新氨酰 tRNA（耗 GTP）", "遇终止码迎释放因子水解"], { fs: 12, subFs: 10.5, minW: 168, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? 迎新与终止槽位")}
    ${sciBox(634, 360, ["SRP 靶向", "认 20aa 信号肽", "停靠粗面内质网"], { fs: 12, subFs: 10.5, minW: 120, fill: "var(--sci-bio-soft)", stroke: "var(--sci-bio)", textFill: "var(--sci-bio)" })}

    <rect x="24" y="428" width="672" height="46" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="360" y="456" text-anchor="middle" font-size="11.4" font-weight="700" fill="var(--ink2)">核糖体沿 mRNA 5'→3' 移动 · 氨酰 tRNA 合成酶耗 ATP 精准配对 · 游离与附着核糖体结构完全相同</text>
  </svg>`;
}

/* ── 25. Ch18 真核五层表达调控 + 原癌基因 vs 抑癌基因（720×510） ── */
function svgEukRegulationCancer() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="510" viewBox="0 0 720 510" role="img" aria-label="真核基因表达五层调控阶梯及原癌基因与抑癌基因对比">
    <rect x="10" y="10" width="700" height="278" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">真核基因表达 5 层调控阶梯（不改 DNA 序列，决定细胞分化命运）</text>

    ${sciMask("euk-1", 24, 56, 326, 62, sciBox(187, 87, ["1. 染色质重塑与表观遗传（Epigenetics）", "组蛋白乙酰化→松开↑ · DNA 甲基化→长期沉默↓"], { fs: 12.2, subFs: 10.8, minW: 326, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 乙酰化 vs 甲基化方向")}
    ${sciBox(531, 87, ["2. 转录起始（最核心关卡！）", "增强子 Enhancer + 激活子 + DNA 弯折 + 中介体"], { fs: 12.2, subFs: 10.8, minW: 326, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" })}

    ${sciBox(187, 166, ["3. RNA 剪接加工（>90% 人类基因）", "可变剪接：1 个基因 → 多种组织专属蛋白"], { fs: 12.2, subFs: 10.8, minW: 326, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
    ${sciMask("euk-4", 368, 135, 326, 62, sciBox(531, 166, ["4. 非编码 RNA 与翻译寿命（3' UTR）", "miRNA 局部匹配阻翻译 · siRNA 完美匹配 RNAi 降解"], { fs: 12, subFs: 10.5, minW: 326, fill: "var(--sci-atp-soft)", stroke: "var(--sci-atp)", textFill: "var(--sci-atp)" }), "? miRNA vs siRNA 机制")}

    ${sciMask("euk-5", 130, 214, 460, 56, sciBox(360, 242, ["5. 翻译后修饰与定向销毁：泛素（Ubiquitin）贴标 → 蛋白酶体（Proteasome）拆解"], { fs: 12.2, minW: 460, fill: "var(--sci-bio-soft)", stroke: "var(--sci-bio)", textFill: "var(--sci-bio)" }), "? 蛋白贴标与拆解机器")}

    <!-- Bottom: Cancer Proto-oncogene vs Tumor Suppressor -->
    <rect x="10" y="304" width="700" height="196" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="330" font-size="15" font-weight="800" fill="var(--primary-ink)">癌症多步突变模型：油门卡死（Oncogene）vs 刹车双失灵（Tumor Suppressor）</text>

    ${sciBox(186, 416, ["原癌基因 → 癌基因（如 ras）", "获得性功能突变 Gain-of-Function", "单等位突变即可加速 · 扩增/易位/点突变", "好比汽车油门踏板卡死到底"], { fs: 12.8, subFs: 11, minW: 324, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" })}
    ${sciMask("euk-ts", 372, 350, 324, 132, sciBox(534, 416, ["抑癌基因（p53 / BRCA1 / BRCA2 / APC）", "功能丧失突变 Loss-of-Function", "通常需两个等位基因全失活才出事", "p53 管修复/阻滞/凋亡（大象有 20 份拷贝！）"], { fs: 12.2, subFs: 10.8, minW: 324, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? BRCA1/p53 属于哪类基因")}
  </svg>`;
}

/* ── 26. Lab 4 乳糖酶 ONPG 显色反应 + 双对照 + 竞争性抑制剂 Z 动力学（720×500） ── */
function svgLactaseOnpg() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="500" viewBox="0 0 720 500" role="img" aria-label="Lab 4 乳糖酶 ONPG 比色测定原理、双对照设计与竞争性抑制曲线">
    <!-- Top: ONPG Reaction & Controls -->
    <rect x="10" y="10" width="700" height="218" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">Lab 4 反应原理：无色 ONPG → 黄色 o-nitrophenol（1 M Na₂CO₃ 终止显色）</text>

    ${sciBox(112, 102, ["无色底物 ONPG", "乳糖化学类似物", "420/450 nm 无吸收"], { fs: 12.2, subFs: 10.8, minW: 164, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
    <line x1="200" y1="102" x2="292" y2="102" stroke="var(--accent)" stroke-width="2.4"/>
    <polygon points="292,96 304,102 292,108" fill="var(--accent)"/>
    <text x="248" y="88" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--accent)">Lactase 乳糖酶</text>
    <text x="248" y="122" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink2)">37 °C · 30–120 s</text>

    ${sciMask("l4-prod", 310, 58, 198, 88, sciBox(409, 102, ["Galactose + o-nitrophenol", "加 1 M Na₂CO₃ 提 pH 终止", "同时稳定亮黄色阴离子测 A"], { fs: 12, subFs: 10.5, minW: 198, fill: "var(--sci-atp-soft)", stroke: "var(--sci-atp)", textFill: "var(--sci-atp)" }), "? 产物与 Na2CO3 双重作用")}
    ${sciBox(606, 102, ["速率单位规范", "斜率 ΔA/s 或 ΔA/min", "缺标准曲线禁写 mol/min"], { fs: 12, subFs: 10.5, minW: 166, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" })}

    ${sciBox(190, 188, ["对照 A（无酶：仅 ONPG + 缓冲液）→ 测底物自发水解背景"], { fs: 11.5, minW: 332, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" })}
    ${sciBox(534, 188, ["对照 B（无 ONPG：仅酶液 + 缓冲液）→ 测酶液本底色浊度"], { fs: 11.5, minW: 324, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}

    <!-- Bottom: Competitive Inhibition Curve (Exam Scientific Analysis) -->
    <rect x="10" y="244" width="700" height="246" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="270" font-size="15" font-weight="800" fill="var(--primary-ink)">期末 10 分科学分析高频图：竞争性抑制剂 Z（Vmax 不变，表观 Km 升高）</text>

    <!-- Axes -->
    <line x1="70" y1="450" x2="380" y2="450" stroke="var(--ink)" stroke-width="2"/>
    <line x1="70" y1="450" x2="70" y2="294" stroke="var(--ink)" stroke-width="2"/>
    <text x="225" y="476" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink2)">底物浓度 [ONPG] (mM)</text>
    <text x="72" y="288" font-size="11.5" font-weight="800" fill="var(--ink2)">↑ 初速率 ΔA/min</text>

    <!-- Vmax dashed line -->
    <line x1="70" y1="318" x2="375" y2="318" stroke="var(--ink2)" stroke-width="1.4" stroke-dasharray="5 4"/>
    <text x="372" y="310" text-anchor="end" font-size="11" font-weight="800" fill="var(--ink2)">Vmax ≈ 0.36（高底物浓度下汇聚！）</text>

    <!-- Normal curve (no inhibitor) -->
    <path d="M70,450 C96,356 155,326 370,320" fill="none" stroke="var(--accent)" stroke-width="3"/>
    <text x="155" y="348" font-size="11.5" font-weight="800" fill="var(--accent)">无抑制剂</text>
    <!-- Competitive inhibitor Z curve -->
    <path d="M70,450 C130,418 220,350 370,326" fill="none" stroke="var(--primary)" stroke-width="3" stroke-dasharray="7 4"/>
    <text x="236" y="396" font-size="11.5" font-weight="800" fill="var(--primary-ink)">+ 竞争性抑制剂 Z</text>

    ${sciMask("l4-inh", 404, 294, 290, 174, sciBox(549, 381, ["竞争性抑制剂判定三要素", "1. 抢活性位点 → 低底物速率腰斩", "2. 提高 [ONPG] 可挤走 Z → Vmax 不变", "3. 达半最大速率需更多底物 → Km ↑", "对照验证：换淀粉酶 + 换天然乳糖底物"], { fs: 12.2, subFs: 11, minW: 290, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? 竞争性抑制 Vmax 与 Km 变化")}
  </svg>`;
}

/* ── 27. Ch19(上) 限制酶黏性末端 + PCR 三温控循环 + 凝胶电泳分子筛（720×500） ── */
function svgPcrGel() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="500" viewBox="0 0 720 500" role="img" aria-label="PCR三步热循环指数扩增与琼脂糖凝胶电泳按大小分离机制">
    <!-- Top: PCR 3-step thermal cycle -->
    <rect x="10" y="10" width="700" height="222" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">PCR 体外指数扩增（2ⁿ）：每轮 3 步温控 + 耐热 Taq 聚合酶 + 正反引物</text>

    ${sciBox(122, 118, ["1. 变性 Denaturation", "~95 °C 高温", "打断氢键解成单链"], { fs: 12.5, subFs: 11, minW: 176, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" })}
    <line x1="214" y1="118" x2="246" y2="118" stroke="var(--ink2)" stroke-width="2.2"/>
    <polygon points="246,112 258,118 246,124" fill="var(--ink2)"/>

    ${sciMask("pcr-ann", 262, 74, 196, 88, sciBox(360, 118, ["2. 退火 Annealing", "~50–65 °C 降温", "双引物配对定边界+供 3'-OH"], { fs: 12.2, subFs: 10.8, minW: 196, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 第 2 步温度与引物作用")}
    <line x1="462" y1="118" x2="494" y2="118" stroke="var(--ink2)" stroke-width="2.2"/>
    <polygon points="494,112 506,118 494,124" fill="var(--ink2)"/>

    ${sciMask("pcr-ext", 510, 74, 184, 88, sciBox(602, 118, ["3. 延伸 Extension", "~72 °C（Taq 最适）", "沿 5'→3' 补齐新链"], { fs: 12.2, subFs: 10.8, minW: 184, fill: "var(--sci-bio-soft)", stroke: "var(--sci-bio)", textFill: "var(--sci-bio)" }), "? 第 3 步酶与方向")}

    <rect x="24" y="178" width="672" height="38" rx="9" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="360" y="202" text-anchor="middle" font-size="11.4" font-weight="700" fill="var(--ink2)">限制酶切回文位点产黏性末端 → DNA Ligase 封口 → 真核基因进细菌须用无内含子 cDNA</text>

    <!-- Bottom: Gel Electrophoresis -->
    <rect x="10" y="248" width="700" height="242" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="274" font-size="15" font-weight="800" fill="var(--accent)">琼脂糖凝胶电泳：DNA 带负电向正极（+）迁移，越短跑得越远！</text>

    <!-- Gel Slab -->
    <rect x="36" y="294" width="320" height="176" rx="10" fill="var(--lab-surface-2)" stroke="var(--ink2)" stroke-width="1.6"/>
    <text x="64" y="314" font-size="11.5" font-weight="800" fill="var(--primary-ink)">负极 (−) 加样孔</text>
    <text x="342" y="314" text-anchor="end" font-size="11.5" font-weight="800" fill="var(--accent)">正极 (+) →</text>
    <!-- Wells -->
    <rect x="52" y="328" width="12" height="28" rx="2" fill="var(--ink)" opacity="0.7"/>
    <rect x="52" y="376" width="12" height="28" rx="2" fill="var(--ink)" opacity="0.7"/>
    <rect x="52" y="424" width="12" height="28" rx="2" fill="var(--ink)" opacity="0.7"/>
    <!-- Bands: 3.0 kb (near well), 1.2 kb (middle), 0.4 kb (far right) -->
    <rect x="106" y="330" width="9" height="24" rx="2" fill="var(--primary)"/>
    <text x="110" y="370" text-anchor="middle" font-size="11" font-weight="800" fill="var(--primary-ink)">3.0 kb</text>
    <rect x="206" y="378" width="9" height="24" rx="2" fill="var(--accent)"/>
    <text x="210" y="418" text-anchor="middle" font-size="11" font-weight="800" fill="var(--accent)">1.2 kb</text>
    <rect x="304" y="426" width="9" height="24" rx="2" fill="var(--sci-bio)"/>
    <text x="308" y="464" text-anchor="middle" font-size="11" font-weight="800" fill="var(--sci-bio)">0.4 kb</text>

    ${sciMask("gel-rule", 384, 302, 306, 158, sciBox(537, 381, ["电泳三大必考判据", "1. 磷酸骨架带负电 → 永远从 (−) 跑向 (+)", "2. 凝胶网格分子筛 → 大片段受阻留孔旁", "3. 例：3.0 kb 最靠近孔，0.4 kb 跑最远", "注意：条带大小正确 ≠ 序列无突变（需测序）"], { fs: 12.2, subFs: 11, minW: 306, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 电泳方向与大小排序")}
  </svg>`;
}

/* ── 28. Ch19(下) CRISPR-Cas9 vs RNAi + Sanger ddNTP + F10 cDNA 克隆引物方向（720×500） ── */
function svgCrisprSanger() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="500" viewBox="0 0 720 500" role="img" aria-label="CRISPR-Cas9 基因编辑与 RNAi 对比及 Sanger 测序与克隆引物方向">
    <!-- Top: CRISPR vs RNAi -->
    <rect x="10" y="10" width="700" height="232" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">基因功能研究双雄：CRISPR-Cas9（DNA 永久编辑）vs RNAi（mRNA 瞬时沉默）</text>

    ${sciMask("cr-cas", 24, 54, 336, 170, sciBox(192, 139, ["CRISPR-Cas9（可遗传 DNA 层面！）", "1. 引导 RNA（sgRNA）配对目标基因序列", "2. Cas9 核酸酶识别 PAM 并在 DNA 双链切割", "3. 易错修复 → 移码敲除；给模板 → 精准修正", "效果：永久改变 DNA，可随分裂/配子遗传"], { fs: 12.2, subFs: 11, minW: 336, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? CRISPR 作用层面与遗传性")}
    ${sciBox(534, 139, ["RNAi（仅瞬时干扰 mRNA！）", "1. 导入合成双链 siRNA / miRNA", "2. 与目标 mRNA 互补配对", "3. 降解 mRNA 或阻断核糖体翻译", "效果：DNA 原封不动，撤药后表达恢复"], { fs: 12.2, subFs: 11, minW: 322, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" })}

    <!-- Bottom: Sanger ddNTP & Assignment 3 Primer Direction -->
    <rect x="10" y="258" width="700" height="232" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="284" font-size="15" font-weight="800" fill="var(--primary-ink)">Sanger 双脱氧测序原理 &amp; Assignment 3（F10 克隆）正反引物方向铁规</text>

    ${sciMask("cr-ddntp", 24, 304, 316, 166, sciBox(182, 387, ["Sanger 链终止 vs NGS", "关键分子：荧光标记 ddNTP 缺 3'-OH", "一旦掺入立即卡死延伸 → 按长度电泳读色", "NGS：边合成边测序，海量并行高通量低价", "表达定量：qRT-PCR（单基因）/ RNA-seq（全组）"], { fs: 12, subFs: 10.6, minW: 316, fill: "var(--sci-atp-soft)", stroke: "var(--sci-atp)", textFill: "var(--sci-atp)" }), "? ddNTP 缺哪个基团")}

    ${sciBox(528, 387, ["克隆引物设计（以 F10 CDS 1467 bp 为例）", "两条引物一律按 5' → 3' 书写（20–25 nt）！", "正向引物 = 编码链起始段（ATG...）", "反向引物 = 末端序列的「反向互补」", "蛋白长度 = 1467 ÷ 3 − 1（去终止码）= 488 aa"], { fs: 12, subFs: 10.6, minW: 336, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
  </svg>`;
}

/* ── 29. Lab 5 pUC19 质粒结构与四平板蓝白斑排错全景（720×510） ── */
function svgPuc19Plates() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="510" viewBox="0 0 720 510" role="img" aria-label="Lab 5 pUC19 质粒转化筛选机制与四平板对照诊断矩阵">
    <!-- Top: pUC19 Plasmid + Selection Logic -->
    <rect x="10" y="10" width="700" height="206" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">Lab 5 · pUC19 载体三要素 &amp; 期末 10 分实验分析原题核心</text>

    <!-- Plasmid Ring -->
    <circle cx="136" cy="126" r="62" fill="none" stroke="var(--ink2)" stroke-width="8"/>
    <path d="M136,64 A62,62 0 0,1 198,126" fill="none" stroke="var(--primary)" stroke-width="10"/>
    <path d="M136,188 A62,62 0 0,1 74,126" fill="none" stroke="var(--accent)" stroke-width="10"/>
    <text x="136" y="122" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--ink)">pUC19</text>
    <text x="136" y="140" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink2)">ori 复制起点</text>
    <text x="210" y="96" font-size="11.5" font-weight="800" fill="var(--primary-ink)">Ampᴿ</text>
    <text x="48" y="170" font-size="11.5" font-weight="800" fill="var(--accent)">lacZα</text>

    ${sciMask("l5-amp", 252, 54, 212, 144, sciBox(358, 126, ["抗生素筛选（活 / 死）", "Ampᴿ 编码 β-lactamase", "水解氨苄青霉素 → 保护细胞壁", "42 °C 45 s 热激增膜通透性", "（注：DH5α 事先已是感受态）"], { fs: 12, subFs: 10.6, minW: 212, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? AmpR 编码什么酶")}
    ${sciMask("l5-xgal", 476, 54, 218, 144, sciBox(585, 126, ["蓝白斑筛选（空载 vs 重组）", "IPTG 诱导 lacZ → β-半乳糖苷酶", "切无色 X-gal → 不溶蓝色产物", "蓝菌 = 完整空 pUC19", "白菌 = 外源插入打断 MCS/lacZα"], { fs: 12, subFs: 10.6, minW: 218, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 蓝白斑各代表什么")}

    <!-- Bottom: 4-Plate Diagnostic Matrix -->
    <rect x="10" y="232" width="700" height="268" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="258" font-size="15" font-weight="800" fill="var(--primary-ink)">四平板对照矩阵（模拟卷 10 分原题：Plate D 若长满菌怎么排查？）</text>

    ${sciBox(102, 344, ["Plate A：LB + pUC19", "满屏密集群落（菌苔）", "转化与未转化菌全活", "阳性活性对照"], { fs: 11.8, subFs: 10.4, minW: 158, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
    ${sciBox(274, 344, ["Plate B：LB − pUC19", "满屏白色菌苔（绝无蓝菌）", "证明 DH5α 菌株存活", "无质粒故无 lacZ"], { fs: 11.8, subFs: 10.4, minW: 158, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
    ${sciMask("l5-pc", 366, 282, 160, 124, sciBox(446, 344, ["Plate C：LB/Amp +", "稀疏离散「蓝色」单菌落", "仅成功转入 pUC19 者存活", "转化成功实证！"], { fs: 11.8, subFs: 10.4, minW: 160, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? Plate C 现象")}
    ${sciMask("l5-pd", 536, 282, 160, 124, sciBox(616, 344, ["Plate D：LB/Amp −", "预期：0 菌落（完全无生长）", "阴性筛选对照", "证 Amp 有效杀灭未转化菌"], { fs: 11.8, subFs: 10.4, minW: 160, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? Plate D 预期结果")}

    <rect x="24" y="426" width="672" height="58" rx="10" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.3"/>
    <text x="360" y="450" text-anchor="middle" font-size="12.2" font-weight="800" fill="var(--primary-ink)">异常排错满分答法：Plate D 竟长满菌 → ① 漏加/失效 Amp、杂菌污染或贴错标签；</text>
    <text x="360" y="472" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">② 挑菌划线到「新配 LB/Amp 平板」复测：仍长 = 污染/抗性；不长 = 原平板 Amp 失效！</text>
  </svg>`;
}

/* ── 30. Ch26 噬菌体裂解/溶原双循环 + HIV 逆转录 + 病毒/类病毒/朊病毒对比（720×500） ── */
function svgViralCycles() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="500" viewBox="0 0 720 500" role="img" aria-label="噬菌体裂解与溶原循环、HIV 逆转录路径及病毒与朊病毒对比">
    <rect x="10" y="10" width="700" height="252" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">噬菌体双循环（Lytic vs Lysogenic）与 HIV 逆转录病毒（Retrovirus）</text>

    ${sciBox(128, 148, ["裂解循环 Lytic Cycle", "烈性噬菌体（Virulent）", "立即劫持宿主复制组装", "直接裂解杀死宿主释放新毒"], { fs: 12.2, subFs: 10.8, minW: 204, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" })}
    ${sciMask("vir-lyso", 248, 66, 224, 164, sciBox(360, 148, ["溶原循环 Lysogenic Cycle", "温和噬菌体（如 λ 噬菌体）", "整合进细菌染色体 = Prophage", "随宿主安静分裂不杀宿主", "遇 UV/DNA 损伤 → 切出转裂解！"], { fs: 12.2, subFs: 10.8, minW: 224, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 前噬菌体与诱发切出")}
    ${sciMask("vir-hiv", 488, 66, 206, 164, sciBox(591, 148, ["逆转录病毒（HIV）", "ssRNA → 逆转录酶 → dsDNA", "永久整合宿主核 = Provirus", "（永不切出，区别于 Prophage！）", "出芽获宿主膜形成包膜"], { fs: 12.2, subFs: 10.8, minW: 206, fill: "var(--sci-atp-soft)", stroke: "var(--sci-atp)", textFill: "var(--sci-atp)" }), "? HIV 逆转录与前病毒")}

    <!-- Bottom: Virus vs Viroid vs Prion + Bacterial Defenses -->
    <rect x="10" y="278" width="700" height="212" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="304" font-size="15" font-weight="800" fill="var(--primary-ink)">三大非细胞致病体速辨 &amp; 细菌反制噬菌体三道防线</text>

    ${sciBox(126, 386, ["病毒 Virus", "核酸（DNA或RNA）+ 蛋白衣壳", "± 脂质包膜 · 抗生素完全无效", "疫苗建记忆细胞预防"], { fs: 12, subFs: 10.6, minW: 200, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
    ${sciBox(348, 386, ["类病毒 Viroid", "极小环状裸露 ssRNA", "无蛋白衣壳 · 专染植物", "干扰植物基因调控"], { fs: 12, subFs: 10.6, minW: 200, fill: "var(--sci-bio-soft)", stroke: "var(--sci-bio)", textFill: "var(--sci-bio)" })}
    ${sciMask("vir-prion", 468, 326, 224, 120, sciBox(580, 386, ["朊病毒 Prion（无核酸！）", "错误折叠的传染性蛋白质", "耐高温/常规消毒剂", "疯牛病 / 羊瘙痒 / CJD"], { fs: 12.2, subFs: 10.8, minW: 224, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? 无 DNA/RNA 耐高温致病体")}

    <text x="360" y="474" text-anchor="middle" font-size="11.8" font-weight="700" fill="var(--ink2)">细菌三防线：① 受体突变拒结合 · ② 限制酶切外源 DNA（甲基化护自身）· ③ CRISPR-Cas 免疫记忆切割</text>
  </svg>`;
}

/* ── 31. Ch27 革兰氏阳性 vs 阴性细胞壁 + 原核水平基因转移三途径（720×500） ── */
function svgProkaryoteHgt() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="500" viewBox="0 0 720 500" role="img" aria-label="革兰氏阳性与阴性细菌细胞壁结构及原核水平基因转移三途径">
    <!-- Top: Gram+ vs Gram- -->
    <rect x="10" y="10" width="700" height="226" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">革兰氏染色（Gram Stain）：为什么革兰氏阴性菌更耐抗生素？</text>

    <!-- Gram+ diagram -->
    <rect x="26" y="54" width="324" height="164" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="188" y="80" text-anchor="middle" font-size="14" font-weight="800" fill="var(--accent)">革兰氏阳性菌（Gram-Positive · 紫色）</text>
    <rect x="50" y="96" width="276" height="44" rx="6" fill="var(--accent)" opacity="0.28" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="188" y="123" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">极厚肽聚糖层（Peptidoglycan）</text>
    <rect x="50" y="148" width="276" height="22" rx="5" fill="var(--lab-surface)" stroke="var(--ink2)"/>
    <text x="188" y="164" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink2)">细胞质膜（无外膜 · 青霉素易直达）</text>
    <text x="188" y="198" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--accent)">对干扰肽聚糖的抗生素较敏感</text>

    <!-- Gram- diagram -->
    <rect x="370" y="54" width="324" height="164" rx="12" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.5"/>
    <text x="532" y="80" text-anchor="middle" font-size="14" font-weight="800" fill="var(--primary-ink)">革兰氏阴性菌（Gram-Negative · 粉红）</text>
    ${sciMask("prok-lps", 394, 92, 276, 36, sciBox(532, 110, ["外膜含脂多糖 LPS（内毒素 + 挡药盾！）"], { fs: 11.8, minW: 276, fill: "var(--primary)", stroke: "var(--primary)", textFill: "#fff" }), "? 阴性菌耐药外膜成分")}
    <rect x="394" y="134" width="276" height="18" rx="4" fill="var(--accent)" opacity="0.25" stroke="var(--accent)"/>
    <text x="532" y="147" text-anchor="middle" font-size="10.8" font-weight="800" fill="var(--ink)">薄肽聚糖层</text>
    <rect x="394" y="158" width="276" height="20" rx="5" fill="var(--lab-surface)" stroke="var(--ink2)"/>
    <text x="532" y="172" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink2)">细胞质膜</text>
    <text x="532" y="200" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--primary-ink)">外膜阻挡药物进入 → 更难治疗、毒性更强</text>

    <!-- Bottom: 3 HGT Mechanisms -->
    <rect x="10" y="252" width="700" height="238" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="278" font-size="15" font-weight="800" fill="var(--accent)">水平基因转移（Horizontal Gene Transfer）：单向供体 → 受体三途径</text>

    ${sciMask("prok-trf", 24, 298, 212, 134, sciBox(130, 365, ["1. 转化 Transformation", "摄取环境「游离裸 DNA」", "需感受态细胞 Competent", "加 DNase 即被彻底阻断！", "无需细胞接触"], { fs: 12, subFs: 10.6, minW: 212, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 游离DNA+DNase阻断")}
    ${sciBox(360, 365, ["2. 转导 Transduction", "噬菌体打包失误作快递员", "误装宿主细菌 DNA 片段", "注入下一菌体发生重组", "DNase 无法破坏壳内 DNA"], { fs: 12, subFs: 10.6, minW: 212, fill: "var(--sci-atp-soft)", stroke: "var(--sci-atp)", textFill: "var(--sci-atp)" })}
    ${sciMask("prok-conj", 484, 298, 212, 134, sciBox(590, 365, ["3. 接合 Conjugation", "性菌毛 Pilus 回缩建接合桥", "F⁺ 供体 → F⁻ 受体单向转移", "F 质粒传完使 F⁻ 变 F⁺", "R 质粒传播多重耐药性！"], { fs: 12, subFs: 10.6, minW: 212, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? 性菌毛与 F/R 质粒")}

    <text x="360" y="468" text-anchor="middle" font-size="11.2" font-weight="700" fill="var(--ink2)">避坑：古菌无肽聚糖 · 芽孢（Endospore）是休眠抗逆非繁殖（1→1）· 抗生素仅筛选耐药株</text>
  </svg>`;
}

/* ── 32. Ch39 生长素酸生长假说 + 光敏色素 Pr↔Pfr 与临界夜长开花实验（720×510） ── */
function svgPlantPhotoperiod() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="510" viewBox="0 0 720 510" role="img" aria-label="植物酸生长假说、光敏色素红光远红光开关与短日照长日照临界夜长实验">
    <!-- Top: Acid Growth & Hormone Ratios -->
    <rect x="10" y="10" width="700" height="196" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">生长素「酸生长假说」与五大激素高频速记锚点</text>

    ${sciBox(108, 102, ["Auxin 生长素", "背光侧浓度更高", "激活质膜 H⁺ 泵"], { fs: 12, subFs: 10.6, minW: 152, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" })}
    <line x1="188" y1="102" x2="216" y2="102" stroke="var(--ink2)" stroke-width="2"/>
    <polygon points="216,97 226,102 216,107" fill="var(--ink2)"/>

    ${sciMask("pl-acid", 230, 62, 224, 80, sciBox(342, 102, ["细胞壁酸化（pH ↓）", "激活扩展蛋白 Expansins", "松解纤维素氢键 → 膨压伸长"], { fs: 12, subFs: 10.6, minW: 224, fill: "var(--sci-bio-soft)", stroke: "var(--sci-bio)", textFill: "var(--sci-bio)" }), "? 酸化后谁松解细胞壁")}
    <line x1="458" y1="102" x2="486" y2="102" stroke="var(--ink2)" stroke-width="2"/>
    <polygon points="486,97 496,102 486,107" fill="var(--ink2)"/>

    ${sciBox(596, 102, ["易混激素拆雷", "ABA：休眠+抗旱关气孔", "乙烯（唯一气体）：落叶+催熟"], { fs: 12, subFs: 10.6, minW: 188, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" })}

    <text x="360" y="182" text-anchor="middle" font-size="11.8" font-weight="700" fill="var(--ink2)">组培看比例（Auxin:CK）：高 CK 长芽、高 Auxin 长根、等比长愈伤 · 隐花色素（蓝光）抑制下胚轴伸长！</text>

    <!-- Bottom: Critical Night Length & Pr <-> Pfr -->
    <rect x="10" y="222" width="700" height="278" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="248" font-size="15" font-weight="800" fill="var(--primary-ink)">光周期开花「临界夜长决定论」&amp; 红光/远红光末次闪光胜出（Mock Q16）</text>

    <!-- Phytochrome toggle strip -->
    <rect x="24" y="264" width="672" height="44" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="360" y="291" text-anchor="middle" font-size="11.4" font-weight="800" fill="var(--ink)">光敏色素：Pr ─[红光 660 nm]→ Pfr（活性，促萌发/破长夜）─[远红光 730 nm]→ Pr（末次闪光胜出）</text>

    <!-- 3 photoperiod bars for Short-Day (Long-Night) Plant, critical night = 12h -->
    <text x="32" y="344" font-size="12" font-weight="800" fill="var(--ink)">短日照植物</text>
    <text x="32" y="360" font-size="10.8" font-weight="700" fill="var(--ink2)">（实为长夜植物）</text>

    <!-- Row 1: 11h day + 13h uninterrupted night -> FLOWERS -->
    <rect x="148" y="326" width="152" height="28" rx="4" fill="#F2C96B"/>
    <rect x="300" y="326" width="190" height="28" rx="4" fill="#2A3441"/>
    <text x="224" y="344" text-anchor="middle" font-size="11" font-weight="800" fill="#18202A">11 h 光照</text>
    <text x="395" y="344" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">13 h 连续黑夜 ≥ 临界夜长</text>
    ${sciPill(596, 340, "✓ 正常开花（Mock Q16 答案）", { fs: 11.2, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" })}

    <!-- Row 2: 8h day + 16h night interrupted by 1 min Red/White flash -> NO FLOWER -->
    <rect x="148" y="370" width="114" height="28" rx="4" fill="#F2C96B"/>
    <rect x="262" y="370" width="108" height="28" rx="4" fill="#2A3441"/>
    <rect x="370" y="370" width="10" height="28" fill="#E05246"/>
    <rect x="380" y="370" width="110" height="28" rx="4" fill="#2A3441"/>
    <text x="375" y="414" text-anchor="middle" font-size="10.5" font-weight="800" fill="#E05246">↑ 1 min 红/白光闪断长夜！</text>
    ${sciMask("pl-flash", 502, 368, 188, 32, sciPill(596, 384, "✕ 不开花（连续暗期不足）", { fs: 11.2, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? 闪红光后开不开花")}

    <!-- Row 3: R -> FR cancels flash -> FLOWERS again -->
    <rect x="148" y="432" width="114" height="28" rx="4" fill="#F2C96B"/>
    <rect x="262" y="432" width="104" height="28" rx="4" fill="#2A3441"/>
    <rect x="366" y="432" width="8" height="28" fill="#E05246"/>
    <rect x="374" y="432" width="8" height="28" fill="#8B3A62"/>
    <rect x="382" y="432" width="108" height="28" rx="4" fill="#2A3441"/>
    <text x="374" y="476" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink2)">↑ R 后立即追 FR 抵消</text>
    ${sciPill(596, 446, "✓ 恢复开花 · 成花素 FT 经韧皮部运至芽", { fs: 11, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" })}
  </svg>`;
}

/* ── 33. Ch47 固有免疫 → 适应性双轨免疫（MHC II 体液 vs MHC I 细胞）+ 二次应答曲线（720×510） ── */
function svgAdaptiveImmunity() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="510" viewBox="0 0 720 510" role="img" aria-label="固有免疫桥接适应性免疫双轨（体液免疫与细胞免疫）及初次与二次免疫应答曲线">
    <!-- Top: Dual-Track Adaptive Immunity -->
    <rect x="10" y="10" width="700" height="278" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="15" font-weight="800" fill="var(--accent)">适应性免疫双轨协同：MHC II（胞外→体液）vs MHC I（胞内→杀伤）</text>

    ${sciBox(112, 162, ["固有免疫防线", "中性粒/巨噬/树突状细胞", "肥大细胞放组胺致炎", "树突细胞搬抗原入淋巴结"], { fs: 12, subFs: 10.6, minW: 174, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
    <line x1="204" y1="126" x2="240" y2="112" stroke="var(--accent)" stroke-width="2.2"/>
    <polygon points="238,106 250,108 242,118" fill="var(--accent)"/>
    <line x1="204" y1="196" x2="240" y2="212" stroke="var(--primary)" stroke-width="2.2"/>
    <polygon points="242,206 250,216 238,218" fill="var(--primary)"/>

    <!-- Upper Track: Humoral (MHC II -> Helper T -> B Cell) -->
    ${sciMask("im-mhc2", 252, 56, 206, 102, sciBox(355, 107, ["APC · Class II MHC", "仅树突/巨噬/B 细胞拥有", "激活辅助 T 细胞（Helper T）", "（HIV 摧毁此总开关！）"], { fs: 12, subFs: 10.6, minW: 206, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" }), "? 谁配 Class II MHC")}
    <line x1="462" y1="107" x2="486" y2="107" stroke="var(--accent)" stroke-width="2.2"/>
    <polygon points="486,102 496,107 486,112" fill="var(--accent)"/>
    ${sciBox(596, 107, ["体液免疫（B 细胞）", "克隆选择→浆细胞产抗体", "+ 记忆 B 细胞（骨髓成熟）", "中和 · 调理 · 激活补体"], { fs: 12, subFs: 10.6, minW: 194, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" })}

    <!-- Lower Track: Cell-Mediated (MHC I -> Cytotoxic T) -->
    ${sciMask("im-mhc1", 252, 174, 206, 98, sciBox(355, 223, ["所有有核细胞 · Class I MHC", "展示胞内病毒/肿瘤肽段", "（不需吞噬，直接亮内源抗原）"], { fs: 12, subFs: 10.6, minW: 206, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" }), "? 感染细胞用哪类 MHC")}
    <line x1="462" y1="223" x2="486" y2="223" stroke="var(--primary)" stroke-width="2.2"/>
    <polygon points="486,218 496,223 486,228" fill="var(--primary)"/>
    ${sciBox(596, 223, ["细胞免疫（杀伤 T 细胞）", "胸腺成熟 · 需 Helper T 助力", "打孔蛋白+诱导靶细胞凋亡", "专门清除胞内病毒与癌细胞"], { fs: 12, subFs: 10.6, minW: 194, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)" })}

    <!-- Bottom: Primary vs Secondary Response Curve -->
    <rect x="10" y="302" width="700" height="198" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="328" font-size="14.5" font-weight="800" fill="var(--primary-ink)">免疫记忆曲线（疫苗原理）：初次应答 vs 二次应答（Mock Q17）</text>

    <line x1="68" y1="466" x2="380" y2="466" stroke="var(--ink)" stroke-width="2"/>
    <line x1="68" y1="466" x2="68" y2="346" stroke="var(--ink)" stroke-width="2"/>
    <text x="224" y="488" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink2)">时间（天）</text>
    <text x="72" y="346" font-size="11" font-weight="800" fill="var(--ink2)">↑ 抗体浓度</text>

    <!-- Primary peak -->
    <path d="M84,466 L108,466 Q142,400 174,442 Q196,462 224,464" fill="none" stroke="var(--accent)" stroke-width="2.8"/>
    <text x="148" y="396" text-anchor="middle" font-size="11.2" font-weight="800" fill="var(--accent)">初次应答（慢、峰低）</text>
    <!-- Secondary peak -->
    <path d="M236,464 Q256,348 292,356 Q336,368 372,412" fill="none" stroke="var(--primary)" stroke-width="3.2"/>
    <text x="310" y="346" text-anchor="middle" font-size="11.2" font-weight="800" fill="var(--primary-ink)">二次应答（快、峰高、持久！）</text>

    ${sciBox(546, 412, ["三大高频考官陷阱", "1. 克隆选择：抗原「选中」既有克隆，非现场学", "2. 抗体不直接杀菌，靠中和/调理/激活补体", "3. 5 类 Ig：IgG 过胎盘 · IgM 早期 · IgE 过敏"], { fs: 12, subFs: 10.8, minW: 292, fill: "var(--lab-surface-2)", stroke: "var(--ink2)" })}
  </svg>`;
}

export const W2_SVG_PRESETS = {
  "bio-dna-replication": svgDnaReplication,
  "bio-transcription-splicing": svgTranscriptionSplicing,
  "bio-euk-regulation-cancer": svgEukRegulationCancer,
  "bio-lactase-onpg": svgLactaseOnpg,
  "bio-pcr-gel": svgPcrGel,
  "bio-crispr-sanger": svgCrisprSanger,
  "bio-puc19-plates": svgPuc19Plates,
  "bio-viral-cycles": svgViralCycles,
  "bio-prokaryote-hgt": svgProkaryoteHgt,
  "bio-plant-photoperiod": svgPlantPhotoperiod,
  "bio-adaptive-immunity": svgAdaptiveImmunity,
};
