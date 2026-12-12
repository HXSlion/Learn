/* ============================================================
   Learn · 统一状态与注册表（LearnStore）
   - 6 套 WCAG AA 护眼主题色盘（3 白昼 + 3 夜读）
   - 7 款可开关插件注册表（L1–L4 四层边界）
   - 运行时 window.LearnStore：统一读写偏好，100% 兼容旧版 learn.copyCfg / learn-theme
   ============================================================ */

export const EYE_PALETTES = [
  { id: "paper", name: "暖米宣纸", mode: "day", bg: "#FFF7E8", card: "#FFFFFF", accent: "#15776F", ink: "#1D1B3A", desc: "Learn 默认温润宣纸，高对比度日常精读" },
  { id: "sage", name: "豆沙护眼绿", mode: "day", bg: "#ECF4EC", card: "#F7FBF6", accent: "#1B6B53", ink: "#162B22", desc: "低蓝光 Kindle 护眼豆绿，久看推导最松弛" },
  { id: "sepia", name: "羊皮暖褐", mode: "day", bg: "#F4EAD5", card: "#FBF6EA", accent: "#8A4F1E", ink: "#332517", desc: "Apple Books / Solarized 暖纸，强光防眩光" },
  { id: "rose", name: "暮紫夜读", mode: "night", bg: "#12101A", card: "#221E2E", accent: "#B69BD9", ink: "#D8D1C0", desc: "Rosé Pine 柔紫暗夜，主站经典夜读方案" },
  { id: "nord", name: "极地蓝灰", mode: "night", bg: "#1A202B", card: "#242B39", accent: "#7EC3D6", ink: "#DCE2EE", desc: "Nord / Catppuccin 冷静石板蓝，理工夜间最舒适" },
  { id: "dusk", name: "暖炭琥珀", mode: "night", bg: "#181512", card: "#241F1B", accent: "#E0A463", ink: "#E2D8C8", desc: "极低蓝光暖炭黑 + 琥珀墨色，深夜关灯专享" },
];

export const PLUGINS_REGISTRY = [
  { id: "anatomy", layer: "L3", layerLabel: "需学案生成", name: "公式解剖", desc: "点击公式里的每个符号，高亮看清它在式子里的作用。" },
  { id: "figure", layer: "L3", layerLabel: "需学案生成", name: "活几何图", desc: "可拖动参数的动态数学插图，直观理解曲线变化。" },
  { id: "scaffold", layer: "L3", layerLabel: "需学案生成", name: "分步例题", desc: "按提示、步骤、详解逐层翻看，不提前剧透答案。" },
  { id: "redsheet", layer: "L2", layerLabel: "随时可用", name: "红板盲背", desc: "盖上红膜遮住重点，点一下逐条翻开自测记忆。" },
  { id: "scratch", layer: "L2", layerLabel: "随时可用", name: "草稿纸", desc: "在例题下方展开方格画布，随手手写演算。" },
  { id: "ask", layer: "L4", layerLabel: "同步记录", name: "AI 伴读", desc: "侧边打开省流卡与标注原对话，随时继续追问。" },
  { id: "triage", layer: "L3", layerLabel: "需学案生成", name: "判型速测", desc: "5 秒快速判断解题思路，错题自动记入薄弱清单。" },
];

export const PLUGIN_DETAILS = {
  anatomy: {
    needsGen: true,
    fallback: "本节未生成公式拆解时自动隐藏，保留原公式。",
    offline: "完全离线",
  },
  figure: {
    needsGen: true,
    fallback: "本节没有配图参数时自动隐藏，不留空白框。",
    offline: "完全离线",
  },
  scaffold: {
    needsGen: true,
    fallback: "旧学案未分步时自动退回普通折叠解析。",
    offline: "完全离线",
  },
  redsheet: {
    needsGen: false,
    fallback: "不依赖生成数据，新旧学案随时可用。",
    offline: "完全离线",
  },
  scratch: {
    needsGen: false,
    fallback: "不依赖生成数据，笔迹按章节存在本地。",
    offline: "完全离线",
  },
  ask: {
    needsGen: false,
    fallback: "历史省流卡离线可读；发起新追问需联网。",
    offline: "记录离线 / 追问联网",
  },
  triage: {
    needsGen: true,
    fallback: "本节未生成判型题时自动隐藏测验入口。",
    offline: "完全离线",
  },
};

export const STORE_RUNTIME_JS = `
(function(){
  var KEYS={
    theme:"learn-theme",
    palette:"learn-palette",
    lastDay:"learn-last-day",
    lastNight:"learn-last-night",
    reading:"learn-reading",
    motion:"learn-motion",
    motionPrefs:"learn-motion-prefs",
    plugins:"learn-plugins-v1",
    copyCfg:"learn.copyCfg",
    aiModel:"learn-ai-model"
  };
  var DEFAULTS={
    reading:{fs:"16px",w:"780px",lh:"1.85"},
    plugins:{anatomy:true,figure:true,scaffold:true,redsheet:true,scratch:true,ask:true,triage:false},
    copyCfg:{includeHead:true,intro:"",footer:"我的问题"},
    aiModel:"Gemini 2.5 Pro"
  };
  function readJson(key,fallback){
    var out=Object.assign({},fallback);
    try{
      var raw=localStorage.getItem(key);
      if(raw){
        var o=JSON.parse(raw);
        if(o && typeof o==="object"){
          for(var k in fallback){
            if(typeof o[k]===typeof fallback[k]) out[k]=o[k];
          }
        }
      }
    }catch(e){}
    return out;
  }
  function writeJson(key,val){
    try{localStorage.setItem(key,JSON.stringify(val));}catch(e){}
  }
  window.LearnStore={
    KEYS:KEYS,
    DEFAULTS:DEFAULTS,
    getReading:function(){return readJson(KEYS.reading,DEFAULTS.reading);},
    setReading:function(patch){
      var next=Object.assign(this.getReading(),patch||{});
      writeJson(KEYS.reading,next);
      return next;
    },
    getPlugins:function(){return readJson(KEYS.plugins,DEFAULTS.plugins);},
    setPlugins:function(st){
      var next=Object.assign({},DEFAULTS.plugins,st||{});
      writeJson(KEYS.plugins,next);
      return next;
    },
    getCopyCfg:function(){return readJson(KEYS.copyCfg,DEFAULTS.copyCfg);},
    setCopyCfg:function(c){
      var next=Object.assign({},DEFAULTS.copyCfg,c||{});
      writeJson(KEYS.copyCfg,next);
      return next;
    },
    getAiModel:function(){
      try{return localStorage.getItem(KEYS.aiModel)||DEFAULTS.aiModel;}catch(e){return DEFAULTS.aiModel;}
    },
    setAiModel:function(m){
      try{localStorage.setItem(KEYS.aiModel,String(m||DEFAULTS.aiModel));}catch(e){}
    }
  };
})();
`;
