/* 酷兒派對頁（genres.json 裡 "skin":"qparty"）的第一屏：動物合集放大在正中央、派對 88×31 按鈕、
   旗子顏色、愛心、disco 球。只動這一頁；prefers-reduced-motion 時全部靜止。
   之後有海報或照片：左上角（disco 球那一區）是留給它們的位置。 */
(function(){
  const RM=matchMedia("(prefers-reduced-motion: reduce)");
  const PARTIES=[["Putivuelta","波哥大","putivuelta"],["House of Tupamaras","波哥大","house-of-tupamaras"],["Grilleo","麥德林","grilleo"],["Mami Slut","墨西哥城","mami-slut"],["Cumbiatón L.A.","洛杉磯","cumbiaton-l-a"],["Hyperperreo","邁阿密","hyperperreo"],["Trakata","紐約","trakata"],["Exilio","倫敦","exilio"],["2CPerrea","倫敦","2cperrea"],["Suzio","倫敦","suzio"],["Latineo","巴塞隆納","latineo"],["Neowarras","瓦倫西亞","neowarras"],["Puticlub","柏林","puticlub"]];
  let sky=null,fx=[],offs=[];
  const pop=(x,y,n,big)=>{/* 小愛心／彩紙從一點噴出來，1.6 秒後自己消失 */
    const cs=["#d9534f","#e8913a","#e0bd57","#5fa36a","#4a7fb5","#8a5a9e","#8fc9e8","#f2a9c0","#f4efe6"];
    for(let i=0;i<n;i++){const c=el("i","qp-bit",big?(i%3?"":"♥"):"♥");const a=Math.random()*Math.PI*2,d=(big?120:40)+Math.random()*(big?260:50);
      c.style.left=x+"px";c.style.top=y+"px";c.style.color=c.style.background=big&&i%3?cs[i%9]:"transparent";if(!(big&&i%3))c.style.color=cs[i%9];
      c.style.setProperty("--dx",Math.cos(a)*d+"px");c.style.setProperty("--dy",(Math.sin(a)*d-(big?80:30))+"px");c.style.setProperty("--r",(Math.random()*720-360)+"deg");
      if(big&&i%3)c.className="qp-bit sq";document.body.appendChild(c);setTimeout(()=>c.remove(),1700)}};
  const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
  const disco=s=>{let t="";for(let y=-30;y<=30;y+=6)for(let x=-60;x<=60;x+=6){const v=((x*7+y*13)%5+5)%5;t+=`<rect x="${x}" y="${y}" width="5" height="5" fill="${["#cfd3d8","#9aa1aa","#eef0f2","#b8a6c8","#f2c4d3"][v]}"/>`}
    return `<svg class="qp-disco" width="${s}" height="${s*1.35}" viewBox="-36 -48 72 97" aria-hidden="true"><line x1="0" y1="-48" x2="0" y2="-31" stroke="#eee5d3" stroke-width="1.2"/><defs><clipPath id="qpb"><circle r="30"/></clipPath><radialGradient id="qpg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a1714" stop-opacity=".55"/></radialGradient></defs>
      <g clip-path="url(#qpb)"><rect x="-30" y="-30" width="60" height="60" fill="#8d939b"/><g class="tiles">${t}</g><circle r="30" fill="url(#qpg)"/></g><circle r="30" fill="none" stroke="#1a1714" stroke-width="1.5"/>
      <g fill="#fff"><path class="glint" d="M-12-14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path class="glint" style="animation-delay:-1.3s" d="M16 8l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g></svg>`};
  const flag=(w,h)=>{/* 進步驕傲旗：六條彩虹 + 左邊的箭頭 */const st=["--r1","--r2","--r3","--r4","--r5","--r6"].map((c,i)=>`<rect y="${i*h/6}" width="${w}" height="${h/6+.5}" fill="var(${c})"/>`).join("");
    const ch=[["#1a1714",.5],["var(--br)",.42],["var(--tb)",.34],["var(--tp)",.26],["var(--tw)",.18]].map(([c,k])=>`<path d="M0 ${-h*.1} L${w*k} ${h/2} L0 ${h*1.1}Z" fill="${c}"/>`).join("");
    return `<svg class="qp-flag" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${st}${ch}</svg>`};

  function layout(g){
    const box=document.getElementById("collage");if(!box)return;
    box.querySelectorAll(".qp-x").forEach(e=>e.remove());
    const W=box.clientWidth,H=box.clientHeight,mob=innerWidth<1000;
    const t=box.querySelector(".pc.title"),h2=t&&t.querySelector("h2"),tia=box.querySelector(".pc.tias"),nx=box.querySelector(".pc.stk.nx"),cue=box.querySelector(".scrollcue");
    const add=(html,l,tp,extra)=>{const w=el("div","qp-x",html).firstElementChild||el("div","qp-x",html);w.classList.add("qp-x");if(l!=null){w.style.left=l+"px";w.style.top=tp+"px"}if(extra)Object.assign(w.style,extra);box.appendChild(w);return w};
    /* 88×31 按鈕 */
    const btns=el("nav","qp-88 qp-x"+(mob?" m":""));btns.setAttribute("aria-label","派對");
    btns.innerHTML=`<h3>派對按鈕<small>點了進各自的頁面</small></h3><div class="g">${PARTIES.map((p,i)=>`<a class="c${i%6}${p[0].length>14?" long":""}" href="#artist-${p[2]}">${p[0]}<small>${p[1]}</small></a>`).join("")}</div>`;
    /* 「延伸加場」不放第一屏，移到下面文字區、緊接在「酷兒場景」標籤旁邊 */
    if(nx){const tg=document.querySelector("#page .tags");if(tg&&!tg.querySelector(".qp-ext")){const a=el("a","tag qp-ext",nx.textContent.trim());a.href=nx.dataset.href;tg.appendChild(a)}nx.remove()}
    if(cue)cue.style.bottom="";
    const cueTop=cue?cue.offsetTop:H-40;
    if(box.classList.contains("mcol")){/* 手機：標題 → 派對按鈕 → 動物（.tiarow），照順序往下排 */
      btns.style.setProperty("--bw",Math.min(150,Math.floor((innerWidth-32-18)/3))+"px");box.appendChild(btns);
      const fig=document.querySelector("#page .tiarow .pc,#page .tiarow [data-tia]");if(fig&&!RM.matches&&!fig.dataset.qp){fig.dataset.qp=1;fig.addEventListener("click",e=>pop(e.clientX,e.clientY,36,true))}
      return}
    if(mob){/* 手機：動物在拼貼下面（.tiarow），按鈕放在標題上方 */
      const bw=Math.min(120,Math.floor((W-48)/2.2));btns.style.setProperty("--bw",bw+"px");btns.style.left="12px";btns.style.right="12px";btns.style.top="14px";box.appendChild(btns);
      if(t){t.style.top=Math.max(btns.offsetTop+btns.offsetHeight+16,cueTop-t.offsetHeight-10)+"px"}
      return}
    /* 桌機：標題縮到左邊一欄，動物合集在正中央盡量放大 */
    if(h2){let fs=parseFloat(getComputedStyle(h2).fontSize);const maxW=W*.27;while(t.offsetWidth>maxW&&fs>48){fs-=4;h2.style.fontSize=fs+"px"}
      t.style.transform="rotate(-2deg)";t.style.left=Math.round(W*.03)+"px";t.style.top=(cueTop-t.offsetHeight-12)+"px"}
    if(tia){tia.style.transform="none";tia.style.width="300px";const r=(tia.offsetHeight)/300;
      const avail=cueTop-28-14,tw=Math.round(Math.min(W*.34,avail/r));tia.style.width=tw+"px";
      tia.style.left=Math.round((W-tw)/2)+"px";tia.style.top=Math.max(14,Math.round((cueTop-14-tia.offsetHeight)/2))+"px"}
    const tl=tia?parseFloat(tia.style.left):W*.33,tr=tia?tl+tia.offsetWidth+30:W*.67,ttop=t?parseFloat(t.style.top):H*.6;
    /* 右欄：按鈕 */
    const colW=W-tr-Math.round(W*.03),bw=Math.max(104,Math.min(150,Math.floor((colW-10)/2)));btns.style.setProperty("--bw",bw+"px");
    box.appendChild(btns);btns.style.left=(tr+Math.max(0,(colW-btns.offsetWidth)/2))+"px";btns.style.top=Math.max(20,Math.round((H-btns.offsetHeight)/2-50))+"px";
    /* 左欄：disco 球、旗子、愛心、貼紙（之後的海報也放這一區） */
    if(!RM.matches){btns.querySelectorAll("a").forEach(a=>a.addEventListener("pointerenter",()=>{const r=a.getBoundingClientRect();pop(r.left+r.width/2,r.top+r.height/2,7,false)}));
      if(tia&&!tia.dataset.qp){tia.dataset.qp=1;tia.style.cursor="pointer";tia.title="點我灑彩紙";tia.addEventListener("click",e=>pop(e.clientX,e.clientY,60,true))}}
    const lc=tl-Math.round(W*.03),ds=Math.min(150,lc*.5,ttop*.4);
    add(disco(ds),Math.round(W*.03+lc*.5-ds/2),0);
    add(flag(Math.round(Math.min(120,lc*.4)),Math.round(Math.min(120,lc*.4)*.62)),Math.round(W*.04),Math.round(ds*1.35+30),{transform:"rotate(-6deg)"});
    const s1=add(`<div class="qp-stk a">¡perreo para todes!</div>`,0,0);s1.style.left=Math.round(W*.03+lc-s1.offsetWidth-10)+"px";s1.style.top=Math.round(ds*1.35+52)+"px";s1.style.transform="rotate(4deg)";
    const s2=add(`<div class="qp-stk b">♡ 安全，和自己人 ♡</div>`,0,0);const bl=parseFloat(btns.style.left);s2.style.left=Math.round(bl+(btns.offsetWidth-s2.offsetWidth)/2)+"px";s2.style.top=(parseFloat(btns.style.top)+btns.offsetHeight+26)+"px";s2.style.transform="rotate(-3deg)";
    [["♥","var(--tp)",34,tl-46,ttop-70],["♥","var(--r1)",22,tr-18,cueTop-90],["✦","var(--r3)",26,tr+colW*.85,30],["♥","var(--tb)",26,tr+colW*.12,24],["✦","var(--tw)",20,tl-30,30]].forEach(([c,col,fs,x,y])=>add(`<span class="qp-heart" style="color:${col};font-size:${fs}px">${c}</span>`,Math.round(x),Math.round(y)));
  }

  window.QPARTY=function(id,g){
    document.body.classList.remove("qparty");if(sky){sky.remove();sky=null}fx.forEach(e=>e.remove());fx=[];offs.forEach(f=>f());offs=[];document.querySelectorAll(".qp-bit,.qp-spark").forEach(e=>e.remove());
    if(!g||g.skin!=="qparty")return;
    document.body.classList.add("qparty");
    sky=el("div","qp-sky");sky.setAttribute("aria-hidden","true");let r=11;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
    const cs=["var(--tp)","var(--tb)","var(--r3)","var(--tw)","var(--r6)"];
    for(let i=0;i<46;i++){const s=el("i",null,rnd()<.45?"♥":"✦");s.style.left=(rnd()*100)+"%";s.style.top=(rnd()*100)+"%";s.style.color=cs[i%5];s.style.fontSize=(8+rnd()*8).toFixed(0)+"px";
      s.style.animationDelay=(-rnd()*5).toFixed(2)+"s";if(RM.matches)s.style.animation="none";sky.appendChild(s)}
    document.body.appendChild(sky);
    /* 舞池燈光：disco 球灑出來的彩色光點，慢慢移動、慢慢變色（不閃爍） */
    const L=el("div","qp-lights");L.setAttribute("aria-hidden","true");
    for(let i=0;i<22;i++){const s=el("b");s.style.left=(rnd()*100)+"%";s.style.top=(rnd()*100)+"%";s.style.background=`radial-gradient(circle,${cs[i%5]} 0,transparent 68%)`;const z=120+rnd()*220;s.style.width=s.style.height=z+"px";
      s.style.animationDuration=(14+rnd()*14).toFixed(1)+"s";s.style.animationDelay=(-rnd()*20).toFixed(1)+"s";L.appendChild(s)}
    document.body.appendChild(L);fx.push(L);
    if(!RM.matches){
      /* 飄落的愛心和亮片 */
      const F=el("div","qp-fall");F.setAttribute("aria-hidden","true");
      for(let i=0;i<26;i++){const s=el("i",null,i%3?"✦":"♥");s.style.left=(rnd()*100)+"%";s.style.color=cs[i%5];s.style.fontSize=(10+rnd()*10).toFixed(0)+"px";
        s.style.animationDuration=(9+rnd()*10).toFixed(1)+"s";s.style.animationDelay=(-rnd()*19).toFixed(1)+"s";F.appendChild(s)}
      document.body.appendChild(F);fx.push(F);
      /* 游標亮片尾巴 */
      if(matchMedia("(pointer:fine)").matches){let last=0,live=0;const tc=["#f2a9c0","#8fc9e8","#e0bd57","#f4efe6"];
        const tr=e=>{const t=performance.now();if(t-last<45||live>14)return;last=t;live++;const s=el("i","qp-spark",(t|0)%3?"✦":"♥");s.style.left=e.clientX+"px";s.style.top=e.clientY+"px";s.style.color=tc[(t|0)%4];
          document.body.appendChild(s);setTimeout(()=>{s.remove();live--},700)};
        addEventListener("pointermove",tr,{passive:true});offs.push(()=>removeEventListener("pointermove",tr))}
    }
    layout(g);
  };
  /* index.html 的 collage() 每次重排（字型載入後）最後都會叫這個 */
  window.QPLAY=layout;
})();
