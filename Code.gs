function doGet() {
  return HtmlService.createHtmlOutput(`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><meta name="format-detection" content="telephone=no"><style>
*{box-sizing:border-box}body{color-scheme:dark;margin:auto;max-width:580px;padding:24px 18px 80px;color:#edf6ff;background:radial-gradient(ellipse at top right,#173654,transparent 60%) fixed,#070f1b;font:16px/1.6 system-ui}header{font-size:24px;font-weight:bold;border-bottom:1px solid #294158;padding-bottom:15px}span,output{color:#6cebd8}small,p,summary{font-size:14px;color:#aec6de}article,section{border:1px solid #2b425b;background:#101e30;border-radius:20px;padding:18px;margin:14px 0;overflow-wrap:anywhere}h1{font-size:26px;margin:32px 0 0}h2,p{margin:5px 0 14px}input,button{display:block;width:100%;padding:13px;border:1px solid #34506d;border-radius:12px;font:inherit;background:#091322;color:inherit;margin:10px 0}button{background:#203a54;font-weight:bold;cursor:pointer}#go{background:#6cebd8;color:#062b29}#msg{color:#ffc891}output,article div{display:block;white-space:pre-wrap;user-select:text;-webkit-user-select:text}output{font:18px monospace;margin:14px 0}[hidden]{display:none!important}</style></head><body>
<header><span>⌁</span> Yuuui　<small>私人查閱器</small></header>
<main id="gate"><h1>開啟隨身密碼庫</h1><p>選擇「檔案」→「瀏覽」→ Google Drive，開啟電腦版匯出的最新版 .yuuui 檔案。</p>
<section><input type="file" hidden id="file"><button id="pick">＋　選擇加密檔</button><small id="name">尚未選取</small><input type="password" autocomplete="off" id="pw" placeholder="主密碼" aria-label="主密碼"><button id="go">解鎖查閱</button><div id="msg" role="status"></div></section>
<p>本頁只在裝置上解密。切換 App 或閒置 2 分鐘會上鎖。資料更新後請重新選檔。</p><details><summary>找不到 Google Drive？</summary><p>先登入 Google Drive App，再到「檔案」→「瀏覽」→「⋯」→「編輯」，開啟 Google Drive。</p></details></main>
<main id="desk" hidden><button id="lock">立即上鎖</button><small id="version"></small><input type="search" id="query" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="搜尋名稱、帳號、分類"><small id="count"></small><div id="list"></div></main>
<script>
'use strict';
const by=id=>document.getElementById(id),make=(tag,v)=>{let n=document.createElement(tag);n.textContent=v;return n};
let rows=[],epoch=0,deadline=0,timer,reveal;
function hide(){if(reveal)reveal();reveal=null}
function lock(){epoch++;clearTimeout(timer);hide();rows=[];by('list').replaceChildren();by('pw').value=by('query').value=by('version').textContent=by('count').textContent=by('msg').textContent='';by('desk').hidden=true;by('gate').hidden=by('go').disabled=false}
function arm(){if(by('desk').hidden)return;if(Date.now()>=deadline)return lock();clearTimeout(timer);deadline=Date.now()+120000;timer=setTimeout(lock,120000)}
for(let e of ['pointerdown','keydown','input','scroll'])document.addEventListener(e,arm,true);
window.addEventListener('pagehide',lock);document.addEventListener('visibilitychange',()=>document.hidden?lock():arm());by('lock').onclick=lock;
by('pick').onclick=()=>{by('file').value='';by('name').textContent='尚未選取';by('file').click()};
by('file').onchange=()=>{lock();let f=by('file').files[0];if(!f||!f.name.toLowerCase().endsWith('.yuuui')){by('file').value='';by('name').textContent='請選擇 .yuuui 檔';return}by('name').textContent=f.name+' · '+new Date(f.lastModified).toLocaleString('zh-TW')};
async function decrypt(data,p){
const sub=crypto.subtle,k=await sub.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveKey']);
const key=await sub.deriveKey({name:'PBKDF2',salt:data.slice(0,16),iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt']);
return JSON.parse(new TextDecoder().decode(await sub.decrypt({name:'AES-GCM',iv:data.slice(16,28)},key,data.slice(28))))}
by('go').onclick=async()=>{let f=by('file').files[0],p=by('pw').value,s=by('msg');if(!f||!p)return s.textContent='請選擇加密檔並輸入主密碼。';let ticket=++epoch;by('pw').value='';by('go').disabled=true;s.textContent='解鎖中…';
try{let r=await decrypt(new Uint8Array(await f.arrayBuffer()),p);if(ticket!==epoch||document.hidden)return;if(!Array.isArray(r)||!r.every(x=>Array.isArray(x)&&x.length===5&&x.every(y=>typeof y==='string')))throw Error();rows=r;by('version').textContent=by('name').textContent;by('gate').hidden=true;by('desk').hidden=false;deadline=Date.now()+120000;arm();render()}catch{if(ticket===epoch){lock();s.textContent='解鎖失敗，請確認檔案和主密碼。'}}finally{if(ticket===epoch)by('go').disabled=false}};
function render(){hide();let l=by('list'),q=by('query').value.toLowerCase();l.replaceChildren();for(let [title,user,pass,cat,note] of rows){if(![title,user,cat].join(' ').toLowerCase().includes(q))continue;let a=make('article',''),b=make('button','顯示密碼 10 秒'),o=make('output',''),t;a.append(make('small',cat||'未分類'),make('h2',title||'未命名'),make('div',user),o,b);b.onclick=()=>{let shown=!!o.textContent;hide();if(shown||Date.now()>=deadline)return;o.textContent=pass||'（空白）';b.textContent='隱藏密碼';reveal=()=>{clearTimeout(t);o.textContent='';b.textContent='顯示密碼 10 秒'};t=setTimeout(hide,10000)};if(note){let d=make('details','');d.append(make('summary','備註'),make('div',note));a.append(d)}l.append(a)}by('count').textContent='顯示 '+l.childElementCount+' / '+rows.length+' 筆'}
by('query').oninput=render;
</script></body></html>`)
    .setTitle("Yuuui").addMetaTag("viewport","width=device-width,initial-scale=1");
}
