/* Tandem test feedback: a round button for test copies of apps (never the live board).
   <script src="https://lucasmasuno.github.io/tandem/fb.js" data-task="t-…" defer></script>
   Looks good / Something's off / Pin feedback: numbered pins on the live page, each with a one-line note.
   Send hands everything to the signed-in Tandem app in the link's #fb= part (never sent to a server here);
   the app asks before it saves. Pins keep where they are (viewport %, scrollY, element), not a picture:
   the Mac redraws the screen later. Draft kept per page. No network calls, no dependencies. */
(()=>{
const me=document.currentScript,task=me&&me.dataset.task;
if(!task||!/^t-[\w-]+$/.test(task))return;                          // no card, no button
if(location.hostname==='lucasmasuno.github.io'&&/^\/tandem\/?(index\.html)?$/.test(location.pathname))return;   // the live board
const APP=me.dataset.app||'https://lucasmasuno.github.io/tandem/',KEY='tandem.fb.'+location.origin+location.pathname,MAX=12,LEN=140;
const host=document.createElement('div');host.id='tandem-fb';host.style.cssText='position:absolute;top:0;left:0;width:0;height:0;z-index:2147483000';
const R=host.attachShadow({mode:'open'});
R.innerHTML=`<style>
:host{all:initial}*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,"Hiragino Sans",system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
button{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.92);color:#000;font-size:16px;font-weight:500;cursor:pointer}
button:disabled{opacity:.35}[hidden]{display:none!important}
.fab{position:fixed;right:16px;bottom:calc(var(--b,96px) + env(safe-area-inset-bottom));width:52px;height:52px;padding:0;background:#fff;font-size:22px;font-weight:600;box-shadow:0 4px 18px rgba(0,0,0,.3)}
.fab i{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:999px;background:#ff453a;color:#fff;font:600 12px/20px system-ui;font-style:normal}
.menu{position:fixed;right:16px;bottom:calc(var(--b,96px) + 62px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:6px;min-width:200px}
.menu button{text-align:left;box-shadow:0 4px 14px rgba(0,0,0,.2);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
.sheet{position:fixed;left:0;right:0;bottom:0;padding:12px 12px calc(12px + env(safe-area-inset-bottom));background:rgba(250,250,252,.94);-webkit-backdrop-filter:blur(30px);backdrop-filter:blur(30px);border-top:1px solid rgba(0,0,0,.1);box-shadow:0 -6px 24px rgba(0,0,0,.15)}
textarea,input{width:100%;border-radius:12px;border:1px solid rgba(0,0,0,.2);background:#fff;color:#000;font-size:16px;padding:10px}
textarea{min-height:84px;display:block}
.row{display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:8px}.row span{flex:1;font-size:14px;color:rgba(60,60,67,.85)}
.ed{display:flex;gap:8px;align-items:center;margin-bottom:8px}.ed b{flex:none;font-size:15px}.ed input{flex:1;min-width:0}
.go{background:#000;color:#fff;border-color:#000;font-weight:600}
.layer{position:absolute;top:0;left:0;cursor:crosshair;background:rgba(0,0,0,.06)}
.pin{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;padding:0;border:0;background:none;min-height:0}
.pin span{display:block;width:28px;height:28px;margin:8px;border-radius:999px;background:#000;color:#fff;border:2px solid #fff;font:700 14px/24px system-ui;text-align:center;box-shadow:0 1px 6px rgba(0,0,0,.6)}
.pin.on span{background:#ff453a}
.toast{position:fixed;left:50%;top:calc(16px + env(safe-area-inset-top));transform:translateX(-50%);padding:10px 16px;border-radius:999px;background:rgba(0,0,0,.85);color:#fff;font-size:15px;white-space:nowrap}
</style>
<div class="layer" id="lay" hidden aria-label="Tap to drop a pin"></div>
<button class="fab" id="fab" aria-label="Feedback on this screen" aria-expanded="false">✎</button>
<div class="menu" id="menu" hidden role="menu"><button data-v="ok" role="menuitem">Looks good</button><button data-v="off" role="menuitem">Something's off</button><button data-v="pin" role="menuitem">Pin feedback</button></div>
<div class="sheet" id="off" hidden><textarea id="offIn" placeholder="What looks wrong?" aria-label="What looks wrong?" maxlength="${LEN*4}"></textarea><div class="row"><button id="offX">Cancel</button><button class="go" id="offGo">Send</button></div></div>
<div class="sheet" id="bar" hidden><div class="ed" id="ed" hidden><b id="edN"></b><input id="edIn" maxlength="${LEN}" placeholder="What's wrong here?" aria-label="Note for this pin" enterkeyhint="done"><button id="edDel">Delete</button></div><div class="row"><button id="dis">Discard</button><span id="cnt"></span><button class="go" id="go" disabled>Send</button></div></div>
<div class="toast" id="toast" hidden role="status"></div>`;
const $=s=>R.getElementById(s);
if(me.dataset.bottom)host.style.setProperty('--b',me.dataset.bottom);
let pins=[],sel=-1,arm=0,tt;
const load=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(d)?d.filter(q=>q&&isFinite(q.x)&&isFinite(q.y)).slice(0,MAX):[]}catch(e){return[]}};
const save=()=>{try{pins.length?localStorage.setItem(KEY,JSON.stringify(pins)):localStorage.removeItem(KEY)}catch(e){}};
const toast=t=>{const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2200)};
const pinning=()=>!$('lay').hidden;
function fab(){const n=load().length;$('fab').innerHTML='✎'+(n?`<i>${n}</i>`:'');$('fab').setAttribute('aria-label',n?`Feedback on this screen (${n} unsent pins)`:'Feedback on this screen')}
function menu(on){$('menu').hidden=!on;$('fab').setAttribute('aria-expanded',on?'true':'false')}
// the element under the finger, as a short CSS path and its first words, so the redraw can find it if the page moved
function target(cx,cy){const el=document.elementsFromPoint(cx,cy).find(e=>e!==host&&e!==document.documentElement&&e!==document.body);if(!el)return null;
  const path=[];for(let e=el;e&&e.nodeType===1&&e!==document.body&&path.length<4;e=e.parentElement){
    if(e.id){path.unshift('#'+CSS.escape(e.id));break}
    const t=e.tagName.toLowerCase(),sib=e.parentElement?[...e.parentElement.children].filter(c=>c.tagName===e.tagName):[];
    path.unshift(sib.length>1?`${t}:nth-of-type(${sib.indexOf(e)+1})`:t)}
  return{sel:path.join(' > '),text:(el.innerText||el.getAttribute('aria-label')||el.alt||'').replace(/\s+/g,' ').trim().slice(0,60)}}
function draw(){const L=$('lay'),d=document.documentElement;L.style.width=Math.max(d.scrollWidth,innerWidth)+'px';L.style.height=Math.max(d.scrollHeight,innerHeight)+'px';
  L.innerHTML=pins.map((q,i)=>`<button class="pin${i===sel?' on':''}" data-i="${i}" style="left:${q.x/100*innerWidth}px;top:${q.y/100*innerHeight+q.scrollY}px" aria-label="Pin ${i+1}"><span>${i+1}</span></button>`).join('');
  $('cnt').textContent=pins.length===1?'1 pin':pins.length+' pins';$('go').disabled=!pins.length;$('dis').textContent='Discard';arm=0;
  const q=pins[sel];$('ed').hidden=!q;if(q){$('edN').textContent=sel+1;$('edIn').value=q.text||''}}
function start(){pins=load();sel=-1;menu(false);$('fab').hidden=true;$('lay').hidden=false;$('bar').hidden=false;draw();if(!pins.length)toast('Tap where something is off')}
function stop(){$('lay').hidden=true;$('bar').hidden=true;$('fab').hidden=false;pins=[];sel=-1;$('lay').innerHTML='';fab()}
// hand-off: the Tandem app (signed in) reads #fb=, asks, and saves the note; the data never goes in a query string
function send(verdict,text,list){const b64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const p={v:1,task,verdict,text:(text||'').trim().slice(0,LEN*4),url:location.href.split('#')[0],vw:innerWidth,vh:innerHeight,dpr:devicePixelRatio||1,
    ua:/iPhone|iPad|iPod/.test(navigator.userAgent)?'ios':/Android/.test(navigator.userAgent)?'android':'desktop',
    pins:(list||[]).slice(0,MAX).map((q,i)=>({n:i+1,x:+q.x.toFixed(1),y:+q.y.toFixed(1),scrollY:Math.round(q.scrollY),text:(q.text||'').trim().slice(0,LEN),...(q.el?{el:q.el}:{})}))};
  location.assign(APP+'#fb='+b64(JSON.stringify(p)))}
$('fab').onclick=()=>menu($('menu').hidden);
$('menu').onclick=e=>{const v=e.target.closest('[data-v]');if(!v)return;menu(false);
  if(v.dataset.v==='ok')send('ok');else if(v.dataset.v==='off'){$('off').hidden=false;$('fab').hidden=true;$('offIn').focus()}else start()};
$('offX').onclick=()=>{$('off').hidden=true;$('fab').hidden=false};
$('offGo').onclick=()=>{const t=$('offIn').value.trim();if(!t)return $('offIn').focus();send('off',t)};
$('lay').onclick=e=>{const b=e.target.closest('[data-i]');
  if(b){sel=+b.dataset.i===sel?-1:+b.dataset.i;draw();if(sel>=0)$('edIn').focus();return}
  if(pins.length>=MAX)return toast(`At most ${MAX} pins`);
  const cx=e.clientX,cy=e.clientY;
  pins.push({x:cx/innerWidth*100,y:cy/innerHeight*100,scrollY:scrollY,text:'',el:target(cx,cy)});sel=pins.length-1;save();draw();$('edIn').focus()};
$('edIn').addEventListener('input',e=>{const q=pins[sel];if(q){q.text=e.target.value;save()}});
$('edIn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sel=-1;e.target.blur();draw()}});
$('edDel').onclick=()=>{if(sel<0)return;pins.splice(sel,1);sel=-1;save();draw()};
$('dis').onclick=e=>{if(!pins.length)return stop();if(!arm){arm=1;e.target.textContent='Discard all?';return}pins=[];save();stop();toast('Pins discarded')};
$('go').onclick=()=>{if(!pins.length)return;const list=pins;pins=[];save();send('pin','',list)};
addEventListener('keydown',e=>{if(e.key==='Escape'){if(pinning())stop();else menu(false)}});
addEventListener('resize',()=>{if(pinning())draw()});
const mount=()=>{document.body.appendChild(host);fab()};
document.body?mount():addEventListener('DOMContentLoaded',mount);
})();
