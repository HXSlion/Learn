import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildIndex, buildCase1, buildCase2 } from "./cases-a.mjs";
import { buildCase3, buildCase4, buildCase5 } from "./cases-b.mjs";
import { buildCase6 } from "./case-6-motion.mjs";
import { buildV2Index, buildCase7HomeConcepts, buildCoursePage } from "./v2-home.mjs";
import { buildCase8ExamArena, buildCase10AiCompanion } from "./v2-exam-ai.mjs";
import { buildCase11Harness } from "./v2-harness.mjs";
import { buildCase12Settings } from "./v2-settings.mjs";
import { buildPluginGuidePage } from "./v2-plugin-guide.mjs";
import { buildCase9 } from "./v2-part-b.mjs";

const OUT = path.dirname(fileURLToPath(import.meta.url));

const pages = [
  ["index.html", buildIndex()],
  ["case-1-scaffold-drill.html", buildCase1()],
  ["case-2-formula-anatomy.html", buildCase2()],
  ["case-3-flow-redsheet.html", buildCase3()],
  ["case-4-edge-margin.html", buildCase4()],
  ["case-5-tokens-multiview.html", buildCase5()],
  ["case-6-motion-studio.html", buildCase6()],
  ["v2-index.html", buildV2Index()],
  ["case-7-home-concepts.html", buildCase7HomeConcepts()],
  ["course-page.html", buildCoursePage()],
  ["case-8-exam-arena.html", buildCase8ExamArena()],
  ["case-9-living-figures.html", buildCase9()],
  ["case-10-ai-companion.html", buildCase10AiCompanion()],
  ["case-11-ai-studio.html", buildCase11Harness()],
  ["case-12-settings.html", buildCase12Settings()],
  ["plugin-guide.html", buildPluginGuidePage()],
];

let errors = 0;
function stripKatex(html) {
  return html
    .replace(/<annotation[^>]*>[\s\S]*?<\/annotation>/g, "")
    .replace(/<math[\s\S]*?<\/math>/g, "");
}

// Pass 1: write all HTML files first so cross-page link check sees newly added pages
for (const [file, html] of pages) {
  const dest = path.join(OUT, file);
  fs.writeFileSync(dest, html, "utf8");
}

// Pass 2: verify all pages
for (const [file, html] of pages) {
  const kb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);

  const fonts = (html.match(/data:font\/woff2/g) || []).length;
  if (fonts !== 20) {
    console.error(`✘ ${file}: fonts=${fonts} (expected 20)`);
    errors++;
  }

  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    try {
      new Function(m[1]);
    } catch (e) {
      console.error(`✘ ${file}: JS syntax error: ${e.message}`);
      errors++;
    }
  }

  const styleBlocks = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)];
  for (let si = 0; si < styleBlocks.length; si++) {
    const css = styleBlocks[si][1];
    const o = (css.match(/\{/g) || []).length;
    const c = (css.match(/\}/g) || []).length;
    if (o !== c) {
      console.error(`✘ ${file}: CSS brace mismatch ${o} vs ${c}`);
      errors++;
    }
    // Style blocks 2+ are LAB_CSS / MOTION_CSS / page extraCss (skip KATEX_CSS=0 & legacy BASE_CSS=1)
    if (si >= 2) {
      const badInv = css.match(/(--thumb-bg|background(?:-color)?)\s*:\s*var\(--ink\)/);
      if (badInv) {
        console.error(`✘ ${file}: forbidden inverted-ink style "${badInv[0]}" (use --accent / --accent-deep)`);
        errors++;
      }
    }
  }

  const htmlNoScript = html.replace(/<script[\s\S]*?<\/script>/g, "");
  const bodyHtmlNoScript = htmlNoScript.slice(htmlNoScript.indexOf("<body")).replace(/<svg[\s\S]*?<\/svg>/g, "");
  const badTitle = bodyHtmlNoScript.match(/\stitle="[^"]+"/);
  if (badTitle) {
    console.error(`✘ ${file}: forbidden native OS tooltip attribute ${badTitle[0].trim()} (use data-tip or aria-label)`);
    errors++;
  }
  for (const m of htmlNoScript.matchAll(/href="([^"]+)"/g)) {
    const href = m[1];
    if (href.startsWith("#") || href.startsWith("http")) continue;
    const tgt = path.resolve(OUT, href.split("#")[0].split("?")[0]);
    if (!fs.existsSync(tgt)) {
      console.error(`✘ ${file}: dead link ${href}`);
      errors++;
    }
  }

  const body = stripKatex(html.slice(html.indexOf("<body")))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, " ");
  if (/\$/.test(body)) {
    console.error(`✘ ${file}: bare $ ->`, body.match(/.{0,25}\$.{0,25}/)?.[0]);
    errors++;
  }
  if (/\\(int|frac|sin|cos|ln|arctan|sum)\b/.test(body)) {
    console.error(`✘ ${file}: bare LaTeX ->`, body.match(/.{0,25}\\[a-z]+.{0,25}/)?.[0]);
    errors++;
  }

  console.log(`✔ ${file} (${kb} KB)`);
}

if (errors) {
  console.error(`\n✘ Verification failed with ${errors} issue(s).`);
  process.exit(1);
} else {
  console.log(`\n✔ All ${pages.length} lab pages passed static checks (fonts=20, JS valid, CSS balanced, 0 inverted-ink pills, 0 native title tooltips, 0 dead links, 0 bare $).`);
}
