/* ============================================================
   Learn · 客户端 BYOK AI 直连轻客户端（OpenAI Chat Completions 兼容）
   - API Key 仅读取本机浏览器 localStorage（LearnStore.getAiByok）
   - 离线或未配置 Key 时优雅降级，绝不阻断本地学习功能
   - Stage 1 供设置页连通性测试；Stage 2 复用给 CS 201 代码判题与 MATH 206/EAP 批改
   ============================================================ */

export const AI_CLIENT_RUNTIME_JS = `
(function(){
  function getCfg(){
    return window.LearnStore && window.LearnStore.getAiByok
      ? window.LearnStore.getAiByok()
      : {enabled:false,baseUrl:"",model:"",apiKey:""};
  }
  function endpointOf(baseUrl){
    var b=String(baseUrl||"").trim().replace(/\\/+$/,"");
    if(!b) return "";
    if(/\\/chat\\/completions$/i.test(b)) return b;
    return b+"/chat/completions";
  }
  async function chat(messages, opts){
    var cfg=Object.assign({},getCfg(),opts||{});
    var url=endpointOf(cfg.baseUrl);
    if(!url) throw new Error("请先填写接口地址（Base URL）");
    if(!cfg.apiKey || !String(cfg.apiKey).trim()) throw new Error("请先填入 API Key");
    if(!cfg.model || !String(cfg.model).trim()) throw new Error("请先填写模型名称");
    var t0=performance.now();
    var res=await fetch(url,{
      method:"POST",
      headers:{
        "Content-Type":"application/json",
        "Authorization":"Bearer "+String(cfg.apiKey).trim()
      },
      body:JSON.stringify({
        model:String(cfg.model).trim(),
        messages:messages,
        max_tokens:Number(cfg.maxTokens||480),
        temperature:cfg.temperature!==undefined?cfg.temperature:0.2
      })
    });
    var ms=Math.round(performance.now()-t0);
    if(!res.ok){
      var errTxt="";
      try{errTxt=await res.text();}catch(e){}
      throw new Error("HTTP "+res.status+(errTxt?" · "+errTxt.slice(0,120):""));
    }
    var data=await res.json();
    var text=(data&&data.choices&&data.choices[0]&&data.choices[0].message&&data.choices[0].message.content)||"";
    return {text:String(text).trim(),ms:ms,model:data.model||cfg.model};
  }
  window.LearnAI={
    isReady:function(){
      var c=getCfg();
      return !!(c.enabled && c.baseUrl && c.model && c.apiKey && String(c.apiKey).trim());
    },
    chat:chat,
    testConnection:function(overrideCfg){
      return chat([
        {role:"system",content:"Reply with exactly OK."},
        {role:"user",content:"Ping"}
      ],Object.assign({maxTokens:8,temperature:0},overrideCfg||{}));
    }
  };
})();
`;
