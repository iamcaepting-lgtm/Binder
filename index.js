import { extension_settings } from '/scripts/extensions.js';
import { saveSettingsDebounced } from '/script.js';
import { characters, this_chid, getPastCharacterChats, selectCharacterById, openCharacterChat, eventSource, event_types, is_send_press, isChatSaving, getCurrentChatDetails, doNavbarIconClick, renameGroupOrCharacterChat, getRequestHeaders } from '/script.js';
import { accountStorage } from '/scripts/util/AccountStorage.js';
const isMobile = /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(navigator.userAgent)
    || navigator.userAgentData?.mobile === true
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (!isMobile) initBinder();
function initBinder(){
const key='scrivener-binder-recent-v1';
let recent=[]; try{recent=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(recent))recent=[];}catch{}
let busy=false, renderPending=false, lastSignature='', revision=0; const cache=new Map(), pending=new Map(); let renderTarget, avatarMap=new Map(), activeAvatar, activeFile, normalizedNames=new Map();
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
const panel=el('div','sc-binder'), search=el('input','sc-search'), list=el('div','sc-list sc-diary-results'), status=el('div','sc-status');
search.placeholder='캐릭터·채팅·폴더 검색…';
const header=el('div','sc-head','BINDER');
panel.append(header,search,list,status);
document.body.append(panel);
document.body.classList.add('sc-binder-open');
document.body.classList.add('sc-binder-desktop');



function current(){const c=getCurrentChatDetails();return c.group?null:c.sessionName;}
function record(){const c=characters[this_chid],file=current();if(c&&file){if(recent[0]?.avatar===c.avatar&&recent[0]?.file===file)return;recent=[{avatar:c.avatar,file},...recent.filter(r=>r.avatar!==c.avatar||r.file!==file)].slice(0,100);try{localStorage.setItem(key,JSON.stringify(recent));}catch{}const chats=cache.get(c.avatar);if(chats&&!chats.some(x=>cleanFile(x.file_name)===file)){cache.set(c.avatar,[{file_name:file},...chats]);revision++;}}}
async function go(avatar,file){if(busy||is_send_press||isChatSaving){status.textContent='생성 또는 저장이 끝날 때까지 기다려 주세요.';return;}busy=true;status.textContent='채팅 여는 중…';try{const id=characters.findIndex(c=>c.avatar===avatar);if(id<0)throw Error('Character not found');await selectCharacterById(id,{switchMenu:false});if(String(this_chid)!==String(id)||getCurrentChatDetails().group)throw Error('Character switch blocked');if(file&&current()!==file)await openCharacterChat(file);record();status.textContent='';}catch(e){status.textContent=e.message;}finally{busy=false;render();}}
function button(text,fn,cls='sc-row'){const b=el('button',cls,text);b.type='button';b.onclick=fn;const ico=({'✿':'flower','↻':'refresh','⋯':'more'})[text];if(ico){b.dataset.diaryIcon=ico;const title=({'✿':'바인더 설정','↻':'새로고침','⋯':'폴더 설정'})[text];b.title=title;b.setAttribute('aria-label',title);}return b;}
const store='scrivener-diary-v11';
let prefs={chars:3,chats:5,width:0,stars:[],folders:[],assign:{},notes:{},collapsed:[],aliases:{}};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(store)||'{}'));}catch{}
const deviceWidth=prefs.width; const remote=extension_settings.scrivener_diary_binder; if(remote && typeof remote==='object') Object.assign(prefs,structuredClone(remote)); prefs.width=deviceWidth||260; prefs.notes??={}; prefs.openChars??=[]; prefs.favoriteCollapsed??=[]; prefs.colors??={}; for(const k in prefs.assign) if(!Array.isArray(prefs.assign[k])) prefs.assign[k]=[prefs.assign[k]];
function save(){revision++;try{localStorage.setItem(store,JSON.stringify(prefs)); const {width,...shared}=prefs; extension_settings.scrivener_diary_binder=structuredClone(shared); saveSettingsDebounced();}catch{status.textContent='Storage unavailable';}}
const ref=(a,f)=>JSON.stringify([a,f??null]);
function star(a,f){const k=ref(a,f);prefs.stars=prefs.stars.includes(k)?prefs.stars.filter(x=>x!==k):[...prefs.stars,k];save();render();}
const palette=['#a5afbd','#b8a5d5','#dba8ba','#a3b79d','#9fbcd7','#d9c49d','#d3a88e','#a4c7c2'];
const side=el('div','sc-side');side.hidden=true;document.body.append(side);
function sideOpen(title){side.replaceChildren();side.hidden=false;side.append(el('h4','',title),button('닫기',()=>side.hidden=true,'sc-action'));return side;}
function field(label,value,change,type='text'){const w=el('label','sc-field',label),i=el('input');i.type=type;i.value=value;i.onchange=()=>change(i.value);w.append(i);return w;}
function addFolder(n){n=n.trim();if(n&&!prefs.folders.includes(n)){prefs.folders.push(n);save();render();}}
function folder(a,f){const k=ref(a,f),w=sideOpen('폴더에 등록');for(const n of prefs.folders){const l=el('label','sc-field'),i=el('input');i.type='checkbox';i.checked=(prefs.assign[k]||[]).includes(n);i.onchange=()=>{const v=prefs.assign[k]||[];prefs.assign[k]=i.checked?[...new Set([...v,n])]:v.filter(x=>x!==n);save();render();};l.append(i,document.createTextNode(n));w.append(l);}w.append(field('새 폴더', '',n=>{addFolder(n);folder(a,f);}));}
function folderSettings(n){const w=sideOpen('폴더 설정');w.append(field('폴더 이름',n,v=>{v=v.trim();if(!v||v===n||prefs.folders.includes(v))return;prefs.folders=prefs.folders.map(x=>x===n?v:x);prefs.collapsed=prefs.collapsed.map(x=>x===n?v:x);for(const k in prefs.assign)prefs.assign[k]=prefs.assign[k].map(x=>x===n?v:x);prefs.colors[v]=prefs.colors[n];delete prefs.colors[n];save();render();folderSettings(v);}));const colors=el('div','sc-palette');for(const c of palette){const b=button('',()=>{prefs.colors[n]=c;save();render();folderSettings(n);},'sc-swatch');b.style.background=c;b.title=c;colors.append(b);}w.append(colors,field('사용자 지정 색상',prefs.colors[n]||palette[0],v=>{if(/^#[0-9a-f]{6}$/i.test(v)){prefs.colors[n]=v;save();render();}},'color'),button('폴더 삭제',()=>{if(!confirm('폴더만 삭제되며 실제 채팅은 삭제되지 않습니다.'))return;prefs.folders=prefs.folders.filter(x=>x!==n);prefs.collapsed=prefs.collapsed.filter(x=>x!==n);for(const k in prefs.assign)prefs.assign[k]=prefs.assign[k].filter(x=>x!==n);delete prefs.colors[n];save();render();side.hidden=true;},'sc-action'));}

async function rename(a,f){if(busy||is_send_press||isChatSaving)return;const n=prompt('새 채팅 이름',f)?.trim();if(!n||n===f||/[\\/:*?"<>|]/.test(n)||n.endsWith('.jsonl'))return;const id=characters.findIndex(c=>c.avatar===a);if(id<0)return;busy=true;try{await renameGroupOrCharacterChat({characterId:id,oldFileName:f,newFileName:n,loader:true});}catch(e){status.textContent=e.message;}finally{busy=false;render();}}
// Normalize Korean composition, case, spacing and punctuation.
const normalizeSearch = v => String(v ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function matchesCharacter(c,q){
 if(!q)return true;
 if(!c?.avatar)return false;
 if(!normalizedNames.has(c.avatar))normalizedNames.set(c.avatar,[c.name,...(Array.isArray(prefs.aliases?.[c.avatar])?prefs.aliases[c.avatar]:[])].map(normalizeSearch));
 return normalizedNames.get(c.avatar).some(x=>x.includes(q));
}
function editAliases(a){const old=prefs.aliases?.[a]||[];const value=prompt('Search aliases / 검색 별칭 (쉼표로 구분)',old.join(', '));if(value===null)return;prefs.aliases??={};prefs.aliases[a]=value.split(/[,，\n]/).map(x=>x.trim()).filter(Boolean);save();render();}
function actions(a,f,folderName){const wrap=el('span','sc-actions');
 const add=(label,title,icon,fn)=>{const b=button(label,fn,'sc-action');b.title=title;b.setAttribute('aria-label',title);b.dataset.diaryIcon=icon;if(label==='♥')b.dataset.liked='true';wrap.append(b);};
 add(prefs.stars.includes(ref(a,f))?'♥':'♡','즐겨찾기','heart',()=>star(a,f));add('♧','폴더에 등록','folder',()=>folder(a,f));
 if(f==null)add('Aa','검색 별칭 / Search aliases','alias',()=>editAliases(a));else add('✎','채팅 이름 변경','rename',()=>rename(a,f));
 if(folderName!==undefined)add('×','이 폴더에서 빼기','close',()=>{const k=ref(a,f);prefs.assign[k]=(prefs.assign[k]||[]).filter(n=>n!==folderName);if(!prefs.assign[k].length)delete prefs.assign[k];save();render();});
 const more=button('⋯',()=>{const w=sideOpen('관리 메뉴');for(const b of wrap.querySelectorAll('button:not(.sc-touch-more)'))w.append(button(b.title,()=>{side.hidden=true;b.click();},'sc-action'));},'sc-action sc-touch-more');more.title='더보기';wrap.append(more);return wrap;}

function line(a,f,label,fn,cls='sc-row',folderName){const w=el('div','sc-entry');const b=button(label,fn,cls);b.title=label;if(f!=null&&activeAvatar===a&&activeFile===f)b.classList.add('sc-active');w.append(b,actions(a,f,folderName));if(f!=null){b.before(el('span','sc-chat-symbol'));if(b.classList.contains('sc-active'))w.classList.add('sc-tape');w.draggable=true;w.ondragstart=e=>{e.dataTransfer.setData('application/x-scrivener-chat',ref(a,f));e.dataTransfer.effectAllowed='copy';};}return w;}
function chatLine(a,f,label,folderName){const w=line(a,f,f,()=>go(a,f),'sc-chat',folderName);w.querySelector('.sc-chat').title=(avatarMap.get(a)?.name||'')+' — '+f;return w;}
function invalidate(a){if(a===undefined){cache.clear();pending.clear();}else{cache.delete(a);pending.delete(a);}revision++;}
function loadChats(a){if(cache.has(a)||pending.has(a))return;const id=characters.findIndex(c=>c?.avatar===a);if(id<0)return;const token={};pending.set(a,token);Promise.resolve().then(()=>getPastCharacterChats(id)).then(v=>{if(pending.get(a)===token)cache.set(a,Array.isArray(v)?v:[]);},()=>{if(pending.get(a)===token)cache.set(a,[]);}).finally(()=>{if(pending.get(a)===token){pending.delete(a);revision++;render();}});}
function charLine(c,folderName){const a=c.avatar,open=prefs.openChars.includes(a);if(open)loadChats(a);renderTarget.append(line(a,null,(open?'▾ ':'▸ ')+c.name,()=>{prefs.openChars=open?prefs.openChars.filter(x=>x!==a):[...new Set([...prefs.openChars,a])];save();render();},'sc-row',folderName));if(open){if(!cache.has(a))renderTarget.append(el('div','sc-chat','불러오는 중…'));for(const chat of (cache.get(a)||[]).slice(0,prefs.chats)){const f=cleanFile(chat.file_name);renderTarget.append(chatLine(a,f));}}}
function renderUnsafe(cs,pins,q){const scroll=list.scrollTop;renderTarget=document.createDocumentFragment();const lookup=a=>avatarMap.get(a);const section=t=>renderTarget.append(el('div','sc-section',t));function item(k,force=false,folderName){let a,f;try{[a,f]=JSON.parse(k);}catch{return;}const c=lookup(a);if(!c)return;if(!force&&q&&!matchesCharacter(c,q)&&!normalizeSearch(f).includes(q))return;if(f===null)charLine(c,folderName);else renderTarget.append(chatLine(a,f,c.name+' — '+f,folderName));}section('즐겨찾기');const favorites=new Set([...prefs.stars,...cs.filter(c=>c.fav===true||c.fav==='true'||c.fav===1).map(c=>ref(c.avatar,null)),...pins.filter(p=>p.avatar&&!p.group).map(p=>ref(p.avatar,cleanFile(p.file_name)))]);for(const [label,isChat] of [['캐릭터',false],['채팅방',true]]){const keys=[...favorites].filter(k=>(JSON.parse(k)[1]!=null)===isChat);if(!keys.length)continue;const closed=prefs.favoriteCollapsed.includes(label);renderTarget.append(button((closed?'▸ ':'▾ ')+label+' · '+keys.length,()=>{prefs.favoriteCollapsed=closed?prefs.favoriteCollapsed.filter(x=>x!==label):[...prefs.favoriteCollapsed,label];save();render();},'sc-subsection'));if(!closed||q)keys.forEach(k=>item(k));}const folderHead=el('div','sc-section sc-folder-head','폴더');renderTarget.append(folderHead);folderHead.append(button('+',()=>{const w=sideOpen('폴더 추가');w.append(field('폴더 이름','',n=>{addFolder(n);side.hidden=true;}));},'sc-add-folder'));const byFolder=new Map();for(const [k,folders] of Object.entries(prefs.assign))for(const n of folders){if(!byFolder.has(n))byFolder.set(n,[]);byFolder.get(n).push(k);}for(const n of prefs.folders){const keys=byFolder.get(n)||[];const hit=q&&normalizeSearch(n).includes(q);if(q&&!hit&&!keys.some(k=>normalizeSearch(k).includes(q)||matchesCharacter(lookup(JSON.parse(k)[0])||{},q)))continue;const w=el('div','sc-entry sc-folder');const b=button((prefs.collapsed.includes(n)?'▸ ':'▾ ')+n+(design.count?' ('+keys.filter(k=>JSON.parse(k)[1]!=null).length+')':''),()=>{prefs.collapsed=prefs.collapsed.includes(n)?prefs.collapsed.filter(x=>x!==n):[...prefs.collapsed,n];save();render();});const ico=el('span','sc-folder-symbol');ico.style.background=prefs.colors[n]||palette[0];w.append(ico,b,button('⋯',()=>folderSettings(n),'sc-action'));w.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-scrivener-chat')){e.preventDefault();e.dataTransfer.dropEffect='copy';}};w.ondrop=e=>{e.preventDefault();const k=e.dataTransfer.getData('application/x-scrivener-chat');try{const [a,f]=JSON.parse(k);if(!lookup(a)||!f)return;}catch{return;}prefs.assign[k]=[...new Set([...(prefs.assign[k]||[]),n])];save();render();};renderTarget.append(w);if(q||!prefs.collapsed.includes(n))keys.forEach(k=>item(k,hit,n));}section('캐릭터');(q?cs.filter(c=>matchesCharacter(c,q)):cs.slice(0,prefs.chars)).forEach(c=>charLine(c));section('최근 채팅');const rows=new Map();for(const r of recent)rows.set(ref(r.avatar,r.file),r);if(q)for(const [a,chats] of cache)for(const c of chats){const f=cleanFile(c.file_name);rows.set(ref(a,f),{avatar:a,file:f});}Array.from(rows.values()).filter(r=>lookup(r.avatar)&&(!q||matchesCharacter(lookup(r.avatar),q)||normalizeSearch(r.file).includes(q))).slice(0,q?100:prefs.chats).forEach(r=>item(ref(r.avatar,r.file)));list.replaceChildren(renderTarget);renderTarget=null;list.scrollTop=scroll;}
function cleanFile(f){return String(f??'').replace(/\.jsonl$/i,'');}
function nativePins(){try{return Object.values(JSON.parse(accountStorage.getItem('pinnedChats')||'{}')).filter(p=>p&&p.file_name);}catch(e){console.warn('Binder pins',e);return [];}}
function render(){if(renderPending)return;renderPending=true;requestAnimationFrame(()=>{renderPending=false;try{const cs=Array.from(characters).filter(c=>c?.avatar);const pins=nativePins(),q=normalizeSearch(search.value);activeAvatar=characters[this_chid]?.avatar;activeFile=current();const sig=JSON.stringify([revision,q,activeAvatar,activeFile,cs.map(c=>[c.avatar,c.name,c.fav]),pins.map(p=>[p.avatar,p.file_name,p.group]),recent]);if(sig===lastSignature)return;avatarMap=new Map(cs.map(c=>[c.avatar,c]));normalizedNames=new Map();renderUnsafe(cs,pins,q);lastSignature=sig;if(!cs.length)status.textContent='캐릭터 목록 대기 중 · ↻ 새로고침';else if(status.textContent.startsWith('캐릭터 목록 대기')||status.textContent.startsWith('목록 오류'))status.textContent='';}catch(e){lastSignature='';console.error('Scrivener Binder render:',e);status.textContent='목록 오류: '+e.message;}});}

let refreshing=false,lastRefresh=0;
async function refreshNative(force=false){if(refreshing||(!force&&Date.now()-lastRefresh<30000))return;refreshing=true;lastRefresh=Date.now();try{const response=await fetch('/api/chats/recent',{method:'POST',headers:getRequestHeaders(),body:JSON.stringify({max:Math.max(15,prefs.chats),pinned:nativePins()}),cache:'no-cache'});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();if(Array.isArray(data)){const rows=data.filter(x=>x.avatar&&!x.group&&x.file_name).map(x=>({avatar:x.avatar,file:cleanFile(x.file_name)}));const seen=new Set(rows.map(x=>ref(x.avatar,x.file)));recent=[...rows,...recent.filter(r=>!seen.has(ref(r.avatar,r.file)))].slice(0,100);}}catch(e){console.warn('Binder recent chats:',e);}finally{refreshing=false;render();}}
const designDefaults={font:12,icon:23,height:26,face:'Quantico',sync:true,bg:'#eceeef',ink:'#41464d',accent:'#78899e',tape:'#dba8ba',style:'tape',count:true,animal:true};
const designPresets={Scrivener:['#e9ebee','#41464d','#78899e','#cbd8e6'],Strawberry:['#fff0f3','#704b5d','#bf849e','#efbfd1'],Lavender:['#f1edf8','#514463','#9b88ba','#d8c9ee'],Vanilla:['#f5efe2','#635440','#ad9877','#e7d8b3'],Matcha:['#eaf0e5','#40563b','#829c7a','#c7d9b9'],Midnight:['#30343e','#e5e9f2','#b0b9d0','#505e79']};
function sanitizeDesign(raw){const d={...designDefaults};if(!raw||typeof raw!=='object')return d;for(const [k,min,max] of [['font',10,18],['icon',16,32],['height',24,40]])if(Number.isFinite(raw[k]))d[k]=Math.round(Math.max(min,Math.min(max,raw[k])));for(const k of ['bg','ink','accent','tape'])if(typeof raw[k]==='string'&&/^#[0-9a-f]{6}$/i.test(raw[k]))d[k]=raw[k];for(const k of ['sync','count','animal'])if(typeof raw[k]==='boolean')d[k]=raw[k];if(['Quantico','Malgun Gothic','system-ui','serif'].includes(raw.face))d.face=raw.face;if(['tape','plain','none'].includes(raw.style))d.style=raw.style;return d;}
let design=sanitizeDesign(prefs.design);
function applyDesign(){for(const node of [panel,side]){node.dataset.customColors=String(!design.sync);node.dataset.animals=String(design.animal);node.dataset.highlight=design.style;for(const k of ['bg','ink','accent','tape'])node.style.setProperty('--sc-custom-'+k,design[k]);for(const k of ['font','icon','height'])node.style.setProperty('--sc-ui-'+k,design[k]+'px');node.style.setProperty('--sc-ui-face',design.face==='Quantico'?'Quantico, "Malgun Gothic", sans-serif':design.face==='Malgun Gothic'?'"Malgun Gothic", sans-serif':design.face);}}
function changeDesign(){prefs.design={...design};applyDesign();save();render();}
function exportJSON(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function designSettings(w){w.append(el('h4','','디자인 설정'));const selectField=(label,values,value,fn)=>{const l=el('label','sc-field',label),i=el('select');for(const [v,t] of values){const o=el('option','',t);o.value=v;i.append(o);}i.value=value;i.onchange=()=>fn(i.value);l.append(i);w.append(l);};const check=(label,k)=>{const l=el('label','sc-field'),i=el('input');i.type='checkbox';i.checked=design[k];i.onchange=()=>{design[k]=i.checked;changeDesign();};l.append(i,document.createTextNode(label));w.append(l);};const range=(label,k,min,max,value,fn)=>{const l=el('label','sc-field'),t=el('span','',label+' · '+value+'px'),i=el('input');i.type='range';i.min=min;i.max=max;i.value=value;i.oninput=()=>{t.textContent=label+' · '+i.value+'px';fn(Number(i.value));};i.onchange=()=>{if(k==='width'){saveWidth();return;}prefs.design={...design};save();};l.append(t,i);w.append(l);};
selectField('프리셋',[['','선택'],...Object.keys(designPresets).map(k=>[k,k])],'',v=>{if(!designPresets[v])return;[design.bg,design.ink,design.accent,design.tape]=designPresets[v];design.sync=false;changeDesign();openSettings();});
range('바인더 너비','width',170,480,prefs.width,v=>{prefs.width=v;});for(const [label,k,min,max] of [['글씨 크기','font',10,18],['상단 아이콘','icon',16,32],['목록 줄 높이','height',24,40]])range(label,k,min,max,design[k],v=>{design[k]=v;applyDesign();});
selectField('글씨체',['Quantico','Malgun Gothic','system-ui','serif'].map(k=>[k,k]),design.face,v=>{design.face=v;changeDesign();});check('실리태번 테마 색상 연동','sync');for(const [label,k] of [['배경','bg'],['글씨','ink'],['아이콘','accent'],['현재 채팅 강조','tape']])w.append(field(label,design[k],v=>{if(/^#[0-9a-f]{6}$/i.test(v)){design[k]=v;if(k!=='tape')design.sync=false;changeDesign();openSettings();}},'color'));
selectField('현재 채팅 강조',[['tape','마스킹 테이프'],['plain','일반 배경'],['none','없음']],design.style,v=>{design.style=v;changeDesign();});check('고양이·토끼 아이콘','animal');check('폴더 채팅 개수','count');
w.append(button('디자인 초기화',()=>{design={...designDefaults};prefs.width=260;width();changeDesign();openSettings();},'sc-action'),button('디자인 JSON 내보내기',()=>exportJSON({version:1,design:sanitizeDesign(design),width:prefs.width},'SUCERRY-design.json'),'sc-action'),button('디자인 JSON 가져오기',()=>{const i=el('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{try{const f=i.files[0];if(!f||f.size>65536)throw Error('파일 크기 오류');const data=JSON.parse(await f.text());if(!data.design||typeof data.design!=='object')throw Error('디자인 파일이 아닙니다');design=sanitizeDesign(data.design);if(Number.isFinite(data.width))prefs.width=Math.max(170,Math.min(480,Math.round(data.width)));width();changeDesign();openSettings();}catch(e){alert('가져오기 실패: '+e.message);}};i.click();},'sc-action'));}
function openSettings(){const w=sideOpen('바인더 설정');designSettings(w);for(const [label,k] of [['캐릭터 표시 개수','chars'],['최근 채팅 표시 개수','chats']])w.append(field(label,prefs[k],v=>{prefs[k]=Math.max(1,Math.min(100,parseInt(v)||3));save();render();},'number'));w.append(el('h4','','폴더 관리'));for(const n of prefs.folders)w.append(button(n,()=>folderSettings(n),'sc-row'));if(Object.keys(prefs.notes||{}).length)w.append(button('이전 바인더 메모 백업 (JSON)',()=>exportJSON(prefs.notes,'SUCERRY-legacy-notes.json'),'sc-action'));}
applyDesign();
function width(){document.body.style.setProperty('--sc-binder-preferred',`${Math.max(170,Math.min(480,Number(prefs.width)||260))}px`);}width();
const grip=el('div','sc-grip'), guide=el('div','sc-width-guide');
panel.append(grip);
let drag=null;
function saveWidth(){
    width();
    try {localStorage.setItem(store,JSON.stringify(prefs));}
    catch {status.textContent='너비 저장 실패';}
}
grip.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    const start=panel.getBoundingClientRect().width;
    drag={id:e.pointerId,x:e.clientX,start,max:Math.max(170,Math.min(480,innerWidth*.45))};
    guide.style.transform='translateX('+start+'px)';
    document.body.append(guide);
};
grip.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    drag.value=Math.round(Math.max(170,Math.min(drag.max,drag.start+e.clientX-drag.x)));
    guide.style.transform='translateX('+drag.value+'px)';
};
grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    const value=drag.value;
    drag=null;
    guide.remove();
    if(e.type==='pointerup'&&value!=null){prefs.width=value;saveWidth();}
};
header.append(button('✿',()=>{if(!side.hidden){side.hidden=true;return;}openSettings();},'sc-action'));
eventSource.on(event_types.CHAT_RENAMED,({avatarId,oldFileName,newFileName})=>{if(!avatarId)return;const old=oldFileName.replace(/\.jsonl$/,''),next=newFileName.replace(/\.jsonl$/,'');const k=ref(avatarId,old),j=ref(avatarId,next);prefs.stars=prefs.stars.map(x=>x===k?j:x);for(const obj of [prefs.notes,prefs.assign])if(Object.hasOwn(obj,k)){obj[j]=obj[k];delete obj[k];}recent=recent.map(r=>r.avatar===avatarId&&r.file===old?{...r,file:next}:r);try{localStorage.setItem(key,JSON.stringify(recent));}catch{}invalidate(avatarId);save();render();});
let searchTimer;function scheduleSearch(e){if(e?.isComposing)return;clearTimeout(searchTimer);searchTimer=setTimeout(render,250);}search.addEventListener('input',scheduleSearch);search.addEventListener('compositionend',scheduleSearch);search.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();clearTimeout(searchTimer);render();}e.stopPropagation();});search.addEventListener('keyup',e=>e.stopPropagation());header.append(button('↻',()=>{invalidate();render();refreshNative(true);},'sc-refresh'));
eventSource.on(event_types.CHAT_CHANGED,()=>{record();render();refreshNative();});eventSource.on(event_types.APP_READY,()=>{record();render();refreshNative();});eventSource.on(event_types.CHARACTER_PAGE_LOADED,render);eventSource.on(event_types.CHARACTER_EDITED,()=>{revision++;render();});if(!remote)save();

// Proxy the native drawer controls without moving their DOM or panels.
const tools=el('nav','sc-tools'); tools.setAttribute('aria-label','SillyTavern tools');
const labels=['프리셋','API','형식','로어북','설정','배경','확장','페르소나','캐릭터'];
const native=[...document.querySelectorAll('#top-settings-holder > .drawer > .drawer-toggle')];
if(native.length===9){native.forEach((target,i)=>{const b=el('button','sc-tool');b.type='button';b.dataset.diaryIcon=['book','zap','feather','heartbook','flower','images','puzzle','cat','profile'][i];b.title=labels[i];b.setAttribute('aria-label',labels[i]);const icon=target.querySelector('.drawer-icon');const glyph=el('i', [...(icon?.classList||[])].filter(c=>c.startsWith('fa-')).join(' '));glyph.setAttribute('aria-hidden','true');b.append(glyph);if(i===8){b.insertAdjacentHTML("beforeend","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><path d=\"M19 28C8 13 17-2 25 6Q32 12 32 25C31 12 39 0 46 6Q55 14 45 29C54 34 57 46 50 53Q43 60 31 59C12 59 5 46 14 34Q16 30 19 28Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><g fill=\"#e8b3c4\"><ellipse cx=\"23\" cy=\"17\" rx=\"4\" ry=\"8\"/><ellipse cx=\"42\" cy=\"17\" rx=\"4\" ry=\"8\"/><circle cx=\"19\" cy=\"46\" r=\"3\"/><circle cx=\"45\" cy=\"46\" r=\"3\"/></g><g fill=\"currentColor\"><ellipse cx=\"25\" cy=\"39\" rx=\"2.5\" ry=\"3\"/><ellipse cx=\"39\" cy=\"39\" rx=\"2.5\" ry=\"3\"/></g><path d=\"M29 44Q32 46 35 44Q35 52 31 49Q29 48 29 44ZM7 36l9 4M6 45l9-1m42-8-9 4m10 5-9-1\" stroke=\"currentColor\" stroke-width=\"2.5\" fill=\"none\" stroke-linecap=\"round\"/></svg>");}for(const type of ['mousedown','touchstart']) b.addEventListener(type,e=>e.stopPropagation());b.addEventListener('click',async e=>{e.preventDefault();e.stopPropagation();if(tools.dataset.busy==='1')return;tools.dataset.busy='1';try{await doNavbarIconClick.call(target);}catch(err){console.error('Scrivener Binder menu:',err);}finally{delete tools.dataset.busy;}});tools.append(b);});header.after(tools);document.body.classList.add('sc-tools-ready');}

const footer=el('div','sc-footer','Scrivener Diary · 1.5.1');panel.append(footer);

record();render();refreshNative();
}
