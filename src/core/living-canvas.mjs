/* ============================================================
   Learn · 实时数学艺术画布引擎（纯原生 Canvas 2D · 零依赖）
   - 供多课程首页（学科展台）与课程主页（Hero 封面）共享
   - 自动响应 6 套白昼/夜读主题与三档动效开关（data-motion="off" 时静帧省电）
   ============================================================ */

export const LIVING_CANVAS_JS = `
function createLivingMathCanvas(canvas, getState){
  if(!canvas) return {redraw:function(){}};
  var ctx=canvas.getContext("2d");
  var host=canvas.parentElement;
  var mx=0.5, my=0.5, tx=0.5, ty=0.5;
  var t=0, raf=null, lastTs=null;
  var inView=!window.IntersectionObserver, pageActive=true;
  var LW=450, LH=240;
  var dim=null, colors=null, dpr=0;

  function palette(){
    var night=document.body.classList.contains("xa-night");
    var cs=getComputedStyle(document.body);
    var accent=cs.getPropertyValue("--accent").trim()||(night?"#B69BD9":"#15776F");
    var primary=cs.getPropertyValue("--primary").trim()||(night?"#F6C177":"#FF6A3D");
    return {
      night:night,
      accent:primary,
      ink:cs.getPropertyValue("--ink").trim()||(night?"#E6DFCE":"#1D1B3A"),
      ink2:cs.getPropertyValue("--ink2").trim()||(night?"#9C93AE":"#5D5A82"),
      hi:accent
    };
  }

  function resize(rect){
    var w=rect.width, h=rect.height, scale=Math.min(w/LW,h/LH);
    dim={w:w,h:h,scale:scale,x:(w-LW*scale)/2,y:(h-LH*scale)/2};
    redraw();
  }

  function drawCalculus(w,h,p,time){
    var ox=w*0.06, aw=w*0.88, cy=h*0.54;
    ctx.lineWidth=1.25;
    for(var gx=ox;gx<=ox+aw;gx+=28){
      for(var gy=26;gy<h-26;gy+=28){
        var nx=(gx-ox)/Math.max(1,aw)*4.2;
        var ny=(cy-gy)/Math.max(1,h)*3.2;
        var slope=Math.cos(nx+time*0.45)*0.95 - ny*0.32 + (mx-0.5)*0.4;
        var ang=Math.atan(slope);
        var len=7.5;
        var dx=Math.cos(ang)*len, dy=-Math.sin(ang)*len;
        ctx.strokeStyle=p.ink2;
        ctx.globalAlpha=p.night?0.24:0.20;
        ctx.beginPath();ctx.moveTo(gx-dx,gy-dy);ctx.lineTo(gx+dx,gy+dy);ctx.stroke();
      }
    }
    var curveY=function(u){
      return cy - Math.sin(u*3.6 + time*0.65)*h*0.19 - Math.cos(u*1.8 - time*0.3)*h*0.08;
    };
    var baseY=h*0.76;
    var cols=16, cw=aw/cols;
    for(var i=0;i<cols;i++){
      var u=(i+0.5)/cols;
      var yv=curveY(u);
      var rx=ox+i*cw;
      ctx.fillStyle=p.hi;ctx.globalAlpha=p.night?0.13:0.10;
      ctx.fillRect(rx+2,Math.min(yv,baseY),cw-4,Math.abs(baseY-yv));
      ctx.strokeStyle=p.hi;ctx.globalAlpha=p.night?0.34:0.26;ctx.lineWidth=1;
      ctx.strokeRect(rx+2,Math.min(yv,baseY),cw-4,Math.abs(baseY-yv));
    }
    ctx.globalAlpha=0.92;ctx.strokeStyle=p.hi;ctx.lineWidth=3;
    ctx.beginPath();
    for(var s=0;s<=1.01;s+=0.015){
      var px=ox+s*aw, py=curveY(s);
      if(s===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.stroke();
    var tu=Math.max(0.12,Math.min(0.88,0.22+mx*0.58));
    var tpx=ox+tu*aw, tpy=curveY(tu);
    var du=0.01;
    var dy=(curveY(tu+du)-curveY(tu-du))/(2*du*aw);
    var tlen=Math.min(68, 84/Math.sqrt(1+dy*dy));
    ctx.strokeStyle=p.accent;ctx.lineWidth=2.2;ctx.globalAlpha=0.9;
    ctx.beginPath();ctx.moveTo(tpx-tlen,tpy-dy*tlen);ctx.lineTo(tpx+tlen,tpy+dy*tlen);ctx.stroke();
    ctx.fillStyle=p.accent;ctx.strokeStyle=p.ink;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(tpx,tpy,5.5,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.globalAlpha=1;
  }

  function drawLinalg(w,h,p,time){
    var cx=w*0.5, cy=h*0.52;
    var shear=0.38*Math.sin(time*0.7)+(mx-0.5)*0.42;
    var stretch=1.18+0.14*Math.cos(time*0.6)+(my-0.5)*0.2;
    var unit=Math.min(w,h)*0.11;
    var xf=function(x,y){
      return {x:cx+(x*stretch+y*shear)*unit, y:cy-(x*shear*0.7+y*(1/stretch+0.15))*unit};
    };
    ctx.lineWidth=1.15;
    for(var i=-4;i<=4;i++){
      ctx.strokeStyle=i===0?p.ink:p.hi;
      ctx.globalAlpha=i===0?(p.night?0.45:0.35):(p.night?0.22:0.18);
      var a=xf(i,-4), b=xf(i,4);
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      var c1=xf(-4,i), d1=xf(4,i);
      ctx.beginPath();ctx.moveTo(c1.x,c1.y);ctx.lineTo(d1.x,d1.y);ctx.stroke();
    }
    ctx.strokeStyle=p.hi;ctx.lineWidth=2.4;ctx.globalAlpha=0.85;
    ctx.beginPath();
    for(var ang=0;ang<=Math.PI*2+0.08;ang+=0.08){
      var pt=xf(Math.cos(ang)*1.8,Math.sin(ang)*1.8);
      if(ang===0) ctx.moveTo(pt.x,pt.y); else ctx.lineTo(pt.x,pt.y);
    }
    ctx.closePath();ctx.stroke();
    var e1=xf(2.4,0.4), e2=xf(-0.4,2.2);
    function vec(end,col){
      ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=3;ctx.globalAlpha=0.95;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(end.x,end.y);ctx.stroke();
      ctx.beginPath();ctx.arc(end.x,end.y,5,0,Math.PI*2);ctx.fill();
    }
    vec(e1,p.accent);vec(e2,p.hi);
    ctx.globalAlpha=1;
  }

  function drawProb(w,h,p,time){
    var ox=w*0.06, aw=w*0.88, baseY=h*0.78;
    var curves=[
      {mu:0.36+Math.sin(time*0.5)*0.04, sig:0.13, amp:0.46, col:p.hi, fill:0.15},
      {mu:0.56+(mx-0.5)*0.12, sig:0.16, amp:0.38, col:p.accent, fill:0.14},
      {mu:0.72-Math.cos(time*0.4)*0.03, sig:0.11, amp:0.30, col:p.ink2, fill:0.08}
    ];
    ctx.strokeStyle=p.ink2;ctx.globalAlpha=0.3;ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(ox,baseY);ctx.lineTo(ox+aw,baseY);ctx.stroke();
    curves.forEach(function(cv){
      ctx.beginPath();ctx.moveTo(ox,baseY);
      for(var s=0;s<=1.01;s+=0.012){
        var z=(s-cv.mu)/cv.sig;
        var y=baseY - Math.exp(-0.5*z*z)*h*cv.amp;
        ctx.lineTo(ox+s*aw,y);
      }
      ctx.lineTo(ox+aw,baseY);ctx.closePath();
      ctx.fillStyle=cv.col;ctx.globalAlpha=p.night?cv.fill*1.35:cv.fill;ctx.fill();
      ctx.strokeStyle=cv.col;ctx.globalAlpha=0.88;ctx.lineWidth=2.5;ctx.stroke();
    });
    ctx.globalAlpha=1;
  }

  function drawAlgo(w,h,p,time){
    var ox=0, aw=w;
    var nodes=[
      {x:0.50,y:0.18},{x:0.26,y:0.42},{x:0.74,y:0.40},
      {x:0.14,y:0.72},{x:0.40,y:0.70},{x:0.62,y:0.74},{x:0.88,y:0.68},
      {x:0.50,y:0.50}
    ].map(function(n,i){
      return {
        x:ox+n.x*aw + Math.sin(time*0.7+i)*4 + (mx-0.5)*10*(i%2?1:-1),
        y:h*n.y + Math.cos(time*0.6+i)*4 + (my-0.5)*8
      };
    });
    var edges=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6],[1,7],[7,2],[7,4],[7,5],[4,5]];
    var path=[0,1,7,5];
    ctx.strokeStyle=p.ink2;ctx.lineWidth=1.6;ctx.globalAlpha=p.night?0.36:0.28;
    edges.forEach(function(e){
      ctx.beginPath();ctx.moveTo(nodes[e[0]].x,nodes[e[0]].y);ctx.lineTo(nodes[e[1]].x,nodes[e[1]].y);ctx.stroke();
    });
    ctx.strokeStyle=p.hi;ctx.lineWidth=2.8;ctx.globalAlpha=0.88;
    for(var i=0;i<path.length-1;i++){
      var a=nodes[path[i]], b=nodes[path[i+1]];
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    var segCount=path.length-1;
    var prog=(time*0.55)%segCount;
    var si=Math.floor(prog), frac=prog-si;
    var pa=nodes[path[si]], pb=nodes[path[si+1]];
    var lx=pa.x+(pb.x-pa.x)*frac, ly=pa.y+(pb.y-pa.y)*frac;
    ctx.fillStyle=p.accent;ctx.globalAlpha=0.95;
    ctx.beginPath();ctx.arc(lx,ly,5.5,0,Math.PI*2);ctx.fill();
    nodes.forEach(function(n,idx){
      var onPath=path.indexOf(idx)>=0;
      ctx.fillStyle=p.night?"#221E2E":"#FFF7E8";
      ctx.strokeStyle=onPath?p.hi:p.ink2;
      ctx.lineWidth=onPath?2.6:1.8;ctx.globalAlpha=1;
      ctx.beginPath();ctx.arc(n.x,n.y,onPath?8:6,0,Math.PI*2);ctx.fill();ctx.stroke();
    });
  }

  function drawBio(w,h,p,time){
    var ox=w*0.06, aw=w*0.88, cy=h*0.50;
    var amp=Math.min(h*0.24,78);
    var freq=Math.PI*2.35;
    var phase=time*0.75+(mx-0.5)*1.15;
    var tilt=(my-0.5)*h*0.09;
    var ves=[
      {u:0.14,v:0.22,r:16,sp:0.5},{u:0.84,v:0.20,r:12,sp:0.7},
      {u:0.22,v:0.82,r:11,sp:0.6},{u:0.78,v:0.80,r:18,sp:0.45}
    ];
    ves.forEach(function(vs,idx){
      var vx=ox+vs.u*aw+Math.sin(time*vs.sp+idx*1.7)*7;
      var vy=h*vs.v+Math.cos(time*vs.sp*0.9+idx)*6;
      ctx.strokeStyle=idx%2?p.accent:p.hi;
      ctx.fillStyle=idx%2?p.accent:p.hi;
      ctx.globalAlpha=p.night?0.10:0.08;
      ctx.beginPath();ctx.arc(vx,vy,vs.r,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=p.night?0.30:0.24;ctx.lineWidth=1.4;
      ctx.beginPath();ctx.arc(vx,vy,vs.r,0,Math.PI*2);ctx.stroke();
      ctx.beginPath();ctx.arc(vx,vy,vs.r*0.34,0,Math.PI*2);ctx.fill();
    });
    var rungs=16;
    for(var i=0;i<=rungs;i++){
      var u=i/rungs;
      var x=ox+u*aw;
      var ang=u*freq+phase;
      var s1=Math.sin(ang), c1=Math.cos(ang);
      var y1=cy+tilt*(u-0.5)+s1*amp;
      var y2=cy+tilt*(u-0.5)-s1*amp;
      var mid=(y1+y2)*0.5;
      ctx.lineWidth=1.8;
      ctx.strokeStyle=p.hi;
      ctx.globalAlpha=(p.night?0.24:0.20)+0.22*Math.abs(c1);
      ctx.beginPath();ctx.moveTo(x,y1);ctx.lineTo(x,mid);ctx.stroke();
      ctx.strokeStyle=p.accent;
      ctx.beginPath();ctx.moveTo(x,mid);ctx.lineTo(x,y2);ctx.stroke();
      if(Math.abs(y1-y2)>14){
        ctx.fillStyle=p.ink2;ctx.globalAlpha=p.night?0.36:0.26;
        ctx.beginPath();ctx.arc(x,mid,2.1,0,Math.PI*2);ctx.fill();
      }
    }
    function drawStrand(sign,col,alpha){
      ctx.strokeStyle=col;ctx.lineWidth=3;ctx.globalAlpha=alpha;
      ctx.beginPath();
      for(var s=0;s<=1.01;s+=0.015){
        var px=ox+s*aw;
        var py=cy+tilt*(s-0.5)+Math.sin(s*freq+phase)*amp*sign;
        if(s===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
      }
      ctx.stroke();
    }
    drawStrand(-1,p.accent,p.night?0.78:0.72);
    drawStrand(1,p.hi,0.92);
    for(var j=0;j<=rungs;j++){
      var uj=j/rungs;
      var xj=ox+uj*aw;
      var aj=uj*freq+phase;
      var ya=cy+tilt*(uj-0.5)+Math.sin(aj)*amp;
      var yb=cy+tilt*(uj-0.5)-Math.sin(aj)*amp;
      var front=Math.cos(aj)>=0;
      ctx.globalAlpha=1;
      ctx.fillStyle=p.night?"#1C2421":"#FFFDF7";
      ctx.strokeStyle=p.hi;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(xj,ya,front?4.6:3.4,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle=p.accent;
      ctx.beginPath();ctx.arc(xj,yb,front?3.4:4.6,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    ctx.globalAlpha=1;
  }

  function frame(dt){
    var st=getState();
    // 抵消物理位图像素取整。清空整张位图，再以同一逻辑比例居中绘制所有学科。
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.scale(canvas.width/dim.w,canvas.height/dim.h);
    ctx.translate(dim.x,dim.y);
    ctx.scale(dim.scale,dim.scale);
    var k=1-Math.exp(-5*dt);
    mx+=(tx-mx)*k;my+=(ty-my)*k;
    var p=colors;
    var m=(st.course&&st.course.canvasMode)||"calculus";
    if(m==="linalg") drawLinalg(LW,LH,p,t);
    else if(m==="prob") drawProb(LW,LH,p,t);
    else if(m==="algo") drawAlgo(LW,LH,p,t);
    else if(m==="bio") drawBio(LW,LH,p,t);
    else drawCalculus(LW,LH,p,t);
  }

  function stop(){
    if(raf!==null) cancelAnimationFrame(raf);
    raf=null;
    lastTs=null;
  }
  function visible(){
    return pageActive && !document.hidden && inView && dim && dim.w>0 && dim.h>0;
  }
  function loop(now){
    raf=null;
    if(!visible()){stop();return;}
    var dt=lastTs===null?0:Math.min(0.05,Math.max(0,(now-lastTs)/1000));
    lastTs=now;
    t+=dt;
    frame(dt);
    raf=requestAnimationFrame(loop);
  }

  // 尺寸、调色板和偏好只在事件中更新。离屏时只记失效，恢复后再分配位图。
  function redraw(){
    if(!visible()){stop();return;}
    var ratio=Math.min(window.devicePixelRatio||1,2);
    var w=Math.floor(dim.w*ratio), h=Math.floor(dim.h*ratio);
    if(canvas.width!==w || canvas.height!==h || dpr!==ratio){
      if(canvas.width!==w) canvas.width=w;
      if(canvas.height!==h) canvas.height=h;
      dpr=ratio;
    }
    if(!colors) colors=palette();
    var reduced=(window.__labMotionMode && window.__labMotionMode()==="off") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches);
    if(reduced) stop();
    frame(0);
    if(!reduced && raf===null) raf=requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange",redraw);
  window.addEventListener("pagehide",function(){pageActive=false;stop();});
  window.addEventListener("pageshow",function(){pageActive=true;redraw();});
  document.addEventListener("lab:motion",redraw);
  document.addEventListener("lab:theme",function(){colors=null;redraw();});
  if(window.IntersectionObserver){
    new IntersectionObserver(function(entries){
      inView=entries[entries.length-1].isIntersecting;
      redraw();
    }).observe(canvas);
  }
  if(window.ResizeObserver){
    new ResizeObserver(function(entries){resize(entries[0].contentRect);}).observe(canvas);
  }else{
    resize((host||canvas).getBoundingClientRect());
  }
  window.addEventListener("resize",function(){
    if(!window.ResizeObserver) resize((host||canvas).getBoundingClientRect());
    else if(dpr!==Math.min(window.devicePixelRatio||1,2)) redraw();
  });

  if(host){
    host.addEventListener("pointermove",function(e){
      if(!dim || !dim.scale) return;
      var r=canvas.getBoundingClientRect();
      if(!r.width || !r.height) return;
      tx=Math.max(0,Math.min(1,((e.clientX-r.left)*dim.w/r.width-dim.x)/(dim.scale*LW)));
      ty=Math.max(0,Math.min(1,((e.clientY-r.top)*dim.h/r.height-dim.y)/(dim.scale*LH)));
    });
    host.addEventListener("pointerleave",function(){tx=0.5;ty=0.5;});
  }
  return {redraw:redraw};
}
`;
