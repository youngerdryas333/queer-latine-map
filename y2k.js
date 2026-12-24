/* Y2K / 網路迷因皮膚：只套在 genres.json 裡 "skin":"y2k" 的頁面（目前 Latincore）。
   預覽期間：網址加 ?skin=y2k 才會出現。
   - 不擋點擊：彈出視窗、游標星星、星空都是 pointer-events:none
   - 不做大面積快速閃爍；prefers-reduced-motion 時全部靜止 */
(function(){
  const RM=matchMedia("(prefers-reduced-motion: reduce)");
  let timers=[],trail=null,nodes=[];
  const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function clean(){
    timers.forEach(t=>{if(t&&t._rm)t._rm();else{clearInterval(t);clearTimeout(t)}});timers=[];
    nodes.forEach(n=>n.remove());nodes=[];
    if(trail){removeEventListener("pointermove",trail);trail=null}
    document.body.classList.remove("y2k");
  }
  function add(n,parent){(parent||document.body).appendChild(n);nodes.push(n);return n}

  window.Y2K=function(id,g){
    clean();
    if(!g||g.skin!=="y2k")return;
    const preview=/[?&]skin=y2k\b/.test(location.search);
    if(g.skinPreview&&!preview)return;
    document.body.classList.add("y2k");
    const still=RM.matches;

    /* 星空：少量小星星，慢慢亮暗（每顆 3–6 秒一個循環，錯開） */
    const sky=add(el("div","y2k-sky"));sky.setAttribute("aria-hidden","true");
    let r=7;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
    for(let i=0;i<70;i++){const s=el("i");s.style.left=(rnd()*100)+"%";s.style.top=(rnd()*100)+"%";
      s.style.animationDelay=(-rnd()*6).toFixed(2)+"s";s.style.animationDuration=(3+rnd()*3).toFixed(2)+"s";
      if(rnd()<.18)s.className="big";sky.appendChild(s)}

    /* 跑馬燈：頁面最上方（導覽列下） */
    const words=g.y2k&&g.y2k.marquee||[];
    const mq=add(el("div","y2k-mq",`<div class="y2k-mq-in"><span>${words.map(esc).join("　✦　")}　✦　</span><span aria-hidden="true">${words.map(esc).join("　✦　")}　✦　</span></div>`));
    mq.setAttribute("role","note");

    /* 標題旁：NEW! 爆炸貼紙 + 顏文字 */
    const col=document.getElementById("collage");
    
    if(col){
      const kao=g.y2k&&g.y2k.kaomoji||["(◕ᴗ◕✿)"];
      const pg=document.getElementById("page");
      const nb=add(el("div","y2k-new","NEW!"),pg);nb.setAttribute("aria-hidden","true");
      const kk=add(el("div","y2k-kao",esc(kao[0])),pg);kk.setAttribute("aria-hidden","true");
      const place=()=>{const t=col.querySelector("h2");if(!t)return;const cr=pg.getBoundingClientRect(),tr=t.getBoundingClientRect();
        nb.style.left=(tr.left-cr.left+tr.width-50)+"px";nb.style.top=(tr.top-cr.top-56)+"px";
        kk.style.left=(tr.left-cr.left+4)+"px";kk.style.top=(tr.top-cr.top-34)+"px"};
      place();timers.push(setTimeout(place,600),setTimeout(place,1600),setTimeout(place,3000));addEventListener("resize",place);timers.push({_rm:()=>removeEventListener("resize",place)});
    }

    /* 彈出視窗：一次一個，出現在上方左右兩個空角落，不擋點擊、自己消失 */
    const pops=g.y2k&&g.y2k.popups||[];
    if(pops.length&&col){
      let k=0;const box=add(el("div","y2k-pop"),document.getElementById("page"));box.setAttribute("aria-hidden","true");
      const show=()=>{const p=pops[k%pops.length];const side=k%2?"r":"l";k++;
        box.className="y2k-pop "+side;
        box.innerHTML=`<div class="y2k-pop-bar"><b>${esc(p.t||"latincore.exe")}</b><span>_ □ ×</span></div><div class="y2k-pop-body"><span class="y2k-pop-ic">${esc(p.i||"!")}</span><p>${esc(p.m)}</p></div><div class="y2k-pop-btns">${(p.b||["OK"]).map(b=>`<span>${esc(b)}</span>`).join("")}</div>`;
        box.classList.remove("on");void box.offsetWidth;box.classList.add("on")};
      show();if(!still)timers.push(setInterval(show,6500));
    }

    /* 廠牌名牌 → 88×31 小按鈕 */
    document.querySelectorAll(".vgh").forEach(h=>{if(h.textContent.trim()!=="廠牌")return;const w=h.nextElementSibling;if(!w)return;
      w.classList.add("y2k-88");
      w.querySelectorAll(".vchip").forEach((c,i)=>c.classList.add("b"+(i%4)));
      h.innerHTML='廠牌 <small class="y2k-hint">← 點按鈕進廠牌頁</small>'});

    /* 頁尾：施工中 + 訪客計數器（假的）+ 留言板感 */
    const gt=document.querySelector("#page .gtext");
    const foot=g.y2k&&g.y2k.footer;
    if(gt&&foot){
      const f=el("section","band y2k-foot",`<div class="wrap"><div class="y2k-uc"><span>施工中</span><b>${esc(foot.uc||"")}</b><span>施工中</span></div>
        <div class="y2k-row"><div class="y2k-count"><small>你是第</small><b>${esc(foot.count||"0000uwu")}</b><small>位訪客（假的）</small></div>
        <div class="y2k-best">${esc(foot.best||"")}</div></div></div>`);
      const anchor=document.querySelector("#page .meta-only");
      if(anchor)anchor.before(f);else document.getElementById("page").appendChild(f);nodes.push(f);
    }

    /* 游標星星：輕量，最多 14 顆 */
    if(!still&&matchMedia("(pointer:fine)").matches){
      let last=0,live=0;const cols=["#f08ab0","#e0bd57","#eee5d3","#9fc3c9"];
      trail=e=>{const t=performance.now();if(t-last<45||live>14)return;last=t;live++;
        const s=el("i","y2k-spark","✦");s.style.left=e.clientX+"px";s.style.top=e.clientY+"px";s.style.color=cols[(t|0)%4];
        document.body.appendChild(s);setTimeout(()=>{s.remove();live--},700)};
      addEventListener("pointermove",trail,{passive:true});
    }
  };
})();
