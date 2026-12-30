// 只处理构建器生成的 HTML。保留原始文本和标签字节，不重排公式、属性或手工锚。
const stop = new Set(("set map list node key value class method state table field type line path base root head tail step link term " +
  "test sample example case string object time point number result function input output data system model order form first second new " +
  "answer question true false all one two other which following group change part general normal different level").split(" "));
const skip = new Set("script style svg pre code kbd button a math textarea template select".split(" "));
const empty = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));

function dictionary(items) {
  const entries = new Map();
  for (const item of items) {
    if (item.inlineZh && /^[\u4e00-\u9fff]{3,}$/.test(item.inlineZh)) {
      entries.set(item.inlineZh, { form: item.inlineZh, item });
    }
    for (const raw of [item.en, ...(item.aka || [])]) {
      const word = raw.trim().replace(/\s+/g, " ");
      if (!/^[A-Za-z][A-Za-z0-9 .'+’–-]*$/.test(word) || word.length < 2 || stop.has(word.toLowerCase())) continue;
      const strict = word.length <= 4 && /[A-Z]/.test(word);
      const forms = [word];
      if (!/s$/i.test(word) || strict) {
        forms.push(/[^aeiou]y$/i.test(word) && !strict ? word.slice(0,-1) + "ies" :
          /(?:ch|sh|x|z|s)$/i.test(word) && !strict ? word + "es" : word + "s");
      }
      for (const form of forms) {
        const key = form.toLowerCase();
        if (!entries.has(key) || raw === item.en && form === word) entries.set(key, { form, strict, item });
      }
    }
  }
  const words = [...entries.keys()].sort((a,b) => b.length - a.length)
    .map(word => word.replace(/[.+]/g, "\\$&").replaceAll(" ", "\\s+"));
  return { entries, pattern: new RegExp("(?<![A-Za-z0-9_])(?:" + words.join("|") + ")(?![A-Za-z0-9_])", "gi") };
}

function scan(html, visit) {
  // 整段消费 raw text。属性值里的尖括号不会被当作开关标签。
  const token = /<!--[\s\S]*?-->|<(script|style|textarea)\b(?:"[^"]*"|'[^']*'|[^'">])*?>[\s\S]*?<\/\1\s*>|<\/?[\w:-]+(?:"[^"]*"|'[^']*'|[^'">])*>|&(?:#x?[\da-f]+|\w+);|[^<&]+|[<&]/gi;
  const stack = [{}];
  for (const { 0: piece, index } of html.matchAll(token)) {
    const parent = stack.at(-1);
    if (piece.startsWith("<!--") || /^<(script|style|textarea)\b/i.test(piece)) continue;
    const tag = /^<(\/?)([\w:-]+)/.exec(piece);
    if (!tag) {
      if (!parent.skip && parent.scope && !piece.startsWith("&")) visit(piece, index, parent.scope);
      continue;
    }
    const name = tag[2].toLowerCase();
    if (tag[1]) {
      if (name === parent.name) stack.pop();
      continue;
    }
    if (empty.has(name) || piece.endsWith("/>")) continue;
    const frame = { ...parent, name, card: false };
    stack.push(frame);
    if (parent.skip || skip.has(name)) { frame.skip = true; continue; }
    for (const [, attr, value] of piece.matchAll(/\s+([^\s=/>]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/g)) {
      if (attr.toLowerCase() !== "class") continue;
      const classes = new Set(value.replace(/^["']|["']$/g, "").split(/\s+/));
      frame.skip = classes.has("katex");
      frame.card = classes.has("card");
      frame.list ||= classes.has("on-list") || classes.has("on-ulist");
      if (classes.has("drill-stem") || classes.has("drill-opt")) frame.scope = "drill";
      else if (classes.has("on-p")) frame.scope ||= "body";
    }
    if ((name === "p" && parent.card) || (name === "li" && parent.list)) frame.scope ||= "body";
  }
}

export function autoGlossary(html, items) {
  if (!items.length) return { html, terms: [] };
  const { entries, pattern } = dictionary(items);
  if (!entries.size) return { html, terms: [] };
  const hits = { body: [], drill: [] };
  scan(html, (text, offset, scope) => {
    for (const match of text.matchAll(pattern)) {
      const word = match[0].replace(/\s+/g, " ");
      const entry = entries.get(word.toLowerCase());
      if (!entry || (entry.strict && word !== entry.form)) continue;
      hits[scope].push({ start: offset + match.index, text: match[0], item: entry.item });
    }
  });
  const chosen = new Map();
  for (const [scope, limit] of [["body", 12], ["drill", 20]]) {
    let count = 0;
    for (const hit of hits[scope].sort((a,b) => Number(b.item.tier === "core") - Number(a.item.tier === "core"))) {
      const slug = hit.item.slug;
      if (chosen.has(slug) || !/^[a-z0-9_-]+$/i.test(slug)) continue;
      chosen.set(slug, hit);
      if (++count === limit) break;
    }
  }
  let pos = 0, out = "";
  const terms = [];
  for (const { start, text, item } of [...chosen.values()].sort((a,b) => a.start - b.start)) {
    const { slug, en, ph, zhHtml, defHtml, warnHtml } = item;
    terms.push({ slug, en, ph, zhHtml, defHtml, warnHtml });
    out += html.slice(pos,start) + '<button type="button" class="gl-anchor is-auto" data-gl-auto="' + slug +
      '" aria-expanded="false" aria-haspopup="dialog">' + text + '</button>';
    pos = start + text.length;
  }
  return { html: out + html.slice(pos), terms };
}
