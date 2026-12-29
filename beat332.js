/* 3-3-2 打拍子小遊戲（首頁節奏卡的「玩打拍子」）。聲音全部用瀏覽器即時合成，沒有音檔。
   流程：先聽 2 圈 → 試打 2 圈（順便量裝置的聲音延遲）→ 跟著打 4 圈 → 只剩大鼓 4 圈。後兩段計分。 */
(function(){
  const HIT=[0,3,6],KICK=[0,4],LISTEN=2,WARM=2,GUIDED=4,SOLO=4,TOTAL=LISTEN+WARM+GUIDED+SOLO;
  const GOOD=.07,OK=.13;                       /* 秒：準、可以 */
  const SPEED=[["慢",80],["中",95],["快",110]],KEY="beat332";
  let el,ac,ovf="",raf=0,timer=0,run=null,bpm=95,back=null;
  const $=s=>el.querySelector(s);
  const best=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};

  function build(){
    el=document.createElement("div");el.id="b332";el.hidden=true;el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label","3-3-2 打拍子");
    el.innerHTML=`<div class="b3box"><header><b>3-3-2 打拍子</b><button type="button" class="b3x" aria-label="關閉">×</button></header>
      <div class="b3stage"><div class="b3ring">${Array.from({length:8},(_,i)=>{const a=(i/8)*2*Math.PI-Math.PI/2;return`<i class="${HIT.includes(i)?"hit":""}" style="left:${50+42*Math.cos(a)}%;top:${50+42*Math.sin(a)}%">${"12312312"[i]}</i>`}).join("")}<div class="b3mid"><strong></strong><span></span></div></div></div>
      <p class="b3msg"></p>
      <div class="b3menu"></div><p class="sr" aria-live="polite"></p></div>`;
    document.body.appendChild(el);
    $(".b3x").onclick=close;
    $(".b3stage").addEventListener("pointerdown",e=>{if(!run)return;e.preventDefault();tap(e.timeStamp)});
    el.addEventListener("contextmenu",e=>{if(run)e.preventDefault()});
    document.addEventListener("keydown",e=>{if(el.hidden)return;
      if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close();return}
      if(run&&(e.key===" "||e.key==="Enter")&&!e.target.closest(".b3x")){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)tap(e.timeStamp);return}
      if(e.key==="Tab"){const f=[...el.querySelectorAll("button,a")].filter(x=>x.offsetParent),i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}return}
      e.stopImmediatePropagation()},true);
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&run){stop();menu()}});
    addEventListener("hashchange",()=>{if(!el.hidden)close()});
  }
  function tone(at,f0,f1,len,vol,type){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f1,at+len);
    g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.001,at+len);o.connect(g).connect(ac.destination);o.start(at);o.stop(at+len)}

  function mid(a,b,cls){$(".b3mid strong").textContent=a;$(".b3mid span").textContent=b||"";$(".b3mid").className="b3mid "+(cls||"")}
  function menu(){
    const r=best()[bpm];el.classList.remove("play");mid("3-3-2",r!=null?`最高 ${r} 分`:"");$(".b3msg").textContent="粉紅格亮起來的時候打一下。手指點圓圈，或按空白鍵。";
    $(".b3menu").innerHTML=`<div class="b3sp" role="group" aria-label="速度">${SPEED.map(([n,v])=>`<button type="button" data-v="${v}" aria-pressed="${v===bpm}">${n}</button>`).join("")}</div><button type="button" class="b3go">開始</button>`;
    $(".b3menu").querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{bpm=+b.dataset.v;menu();$(`[data-v="${bpm}"]`).focus()});
    $(".b3go").onclick=start}
  function start(){
    const A=window.AudioContext||window.webkitAudioContext;if(!A){$(".b3msg").textContent="這個瀏覽器不能產生聲音，換 Chrome 或 Safari 試試看。";return}
    ac=ac||new A();const go=()=>{if(el.hidden||run)return;const step=60/bpm/4;
      run={step,t0:ac.currentTime+.35,n:0,taps:0,cal:0,off:[],hits:[],extra:0,last:-1,stage:""};
      for(let c=LISTEN;c<TOTAL;c++)HIT.forEach(k=>run.hits.push({t:run.t0+(c*8+k)*step,c,k,done:null}));
      el.classList.add("play");$(".b3menu").innerHTML="";timer=setInterval(sched,25);sched();raf=requestAnimationFrame(draw)};
    ac.state==="running"?go():ac.resume().then(go)}
  function sched(){if(!run)return;
    while(run.n<TOTAL*8&&run.t0+run.n*run.step<ac.currentTime+.12){const at=Math.max(ac.currentTime,run.t0+run.n*run.step),k=run.n%8,c=Math.floor(run.n/8);
      if(KICK.includes(k))tone(at,130,45,.2,.8,"sine");if(HIT.includes(k)&&c<LISTEN+WARM+GUIDED)tone(at,880,620,.07,.3,"triangle");run.n++}}
  const lat=()=>{const l=ac.outputLatency||ac.baseLatency||0;return l>0&&l<.5?l:0};
  const heard=()=>ac.currentTime-lat();          /* 現在耳朵聽到的位置 */
  function tap(ts){
    const age=Math.max(0,Math.min(.2,(performance.now()-ts)/1000)),t=heard()-(age||0)-run.cal;
    tone(ac.currentTime,1500,1100,.05,.25,"square");
    const m=$(".b3mid");m.classList.remove("pop");void m.offsetWidth;m.classList.add("pop");
    const c=(t-run.t0)/(run.step*8);if(c<LISTEN-.1)return;
    let h=null;run.hits.forEach(x=>{if(!x.done&&(!h||Math.abs(x.t-t)<Math.abs(h.t-t)))h=x});
    const d=h?t-h.t:9;
    if(Math.abs(d)>OK){if(c>=LISTEN+WARM-.05&&c<TOTAL)run.extra++;mid("沒對到","","no");return}
    h.done=Math.abs(d)<=GOOD?"good":"ok";h.d=d;
    if(h.c<LISTEN+WARM)run.off.push(d);
    mid(h.done==="good"?"準！":d<0?"快了一點":"慢了一點","",h.done)}
  const STAGE=[[LISTEN,"先聽","聽粉紅格的位置"],[LISTEN+WARM,"試打","跟著打打看，這段不算分"],[LISTEN+WARM+GUIDED,"跟著打","開始算分！"],[TOTAL,"只剩大鼓","提示音不見了，靠你自己"]];
  function draw(){if(!run)return;
    const pos=(heard()-run.t0)/run.step,n=Math.floor(pos),c=n/8;
    if(n!==run.last){run.last=n;el.querySelectorAll(".b3ring i").forEach((e,i)=>e.classList.toggle("now",n>=0&&n<TOTAL*8&&i===n%8))}
    const s=STAGE.find(x=>c<x[0]);
    if(s&&s[1]!==run.stage){run.stage=s[1];$(".b3msg").innerHTML=`<b>${s[1]}</b>${s[2]}`;$(".sr").textContent=s[1]+"，"+s[2];if(s[1]==="先聽")mid("聽","")
      ;if(s[1]==="試打")mid("打！","");
      if(s[1]==="跟著打"&&run.off.length>=3){const o=run.off.slice().sort((a,b)=>a-b);run.cal=o[o.length>>1]}}  /* 藍牙耳機等延遲：用試打的中位數修正 */
    if(pos>=TOTAL*8+.8){end();return}
    raf=requestAnimationFrame(draw)}
  function end(){
    const h=run.hits.filter(x=>x.c>=LISTEN+WARM),good=h.filter(x=>x.done==="good").length,ok=h.filter(x=>x.done==="ok").length,miss=h.length-good-ok,extra=run.extra;
    const score=Math.max(0,Math.round((good*100+ok*50-extra*50)/h.length)),ds=h.filter(x=>x.done).map(x=>x.d);
    const solo=h.filter(x=>x.c>=LISTEN+WARM+GUIDED&&x.done).length,b=best(),rec=score>0&&score>(b[bpm]==null?-1:b[bpm]);
    if(rec){b[bpm]=score;try{localStorage.setItem(KEY,JSON.stringify(b))}catch(e){}}
    stop();el.classList.remove("play");
    const name=score>=90?"全場跟著你跳":score>=70?"場子熱起來了":score>=40?"抓到感覺了":"再聽一次，會抓到的";
    mid(score,rec?"新紀錄":"分","end");
    const avg=ds.length?Math.round(ds.reduce((a,x)=>a+x,0)/ds.length*1000):0;
    $(".b3msg").innerHTML=`<b>${name}</b>準 ${good}・可以 ${ok}・漏掉 ${miss}${extra?`・多打 ${extra}`:""}<br>提示音不見之後，12 下打中 ${solo} 下${ds.length>5&&Math.abs(avg)>=15?`。你習慣${avg<0?"搶拍":"拖拍"}一點點`:""}`;
    $(".sr").textContent=`${score} 分，${name}`;
    $(".b3menu").innerHTML=`<button type="button" class="b3go">再玩一次</button><button type="button" class="b3re">換速度</button><p>這個節奏在：<a href="#reggaeton">Reggaeton</a><a href="#dembow">Dembow</a><a href="#cumbiaton">Cumbiatón</a></p>`;
    $(".b3go").onclick=start;$(".b3re").onclick=()=>{menu();$(".b3go").focus()};$(".b3go").focus()}
  function stop(){clearInterval(timer);cancelAnimationFrame(raf);run=null;el.querySelectorAll(".now").forEach(e=>e.classList.remove("now"))}
  function open(){if(!el)build();back=document.activeElement;el.hidden=false;ovf=document.documentElement.style.overflow;document.documentElement.style.overflow="hidden";menu();$(".b3go").focus()}
  function close(){stop();if(ac)ac.suspend();el.hidden=true;document.documentElement.style.overflow=/^#(map)?$|^$/.test(location.hash)?ovf:"";if(back&&back.isConnected)back.focus({preventScroll:true})}
  window.BEAT332={open,close,_state:()=>run&&{hits:run.hits.map(x=>({t:x.t,c:x.c,done:x.done})),heard:heard(),cal:run.cal}};
})();
