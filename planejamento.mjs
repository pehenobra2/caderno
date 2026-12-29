// Gera docs/planejamento.html: planejador de estudos interativo.
// Lê o arquivo "Cronograma de estudo.md" da sua pasta de notas (se existir) e embute na página.
// Todo o resto (checklist, próximo passo, ritmo, importar e exportar) roda no navegador.
// É chamado pelo build.mjs, que passa o visual (head), o escape (esc), a pasta de saída (OUT),
// a pasta das notas (SRC) e a lista de documentos da biblioteca (docs).
import fs from 'node:fs';
import path from 'node:path';

// Datas das provas (formato AAAA-MM-DD). Para mudar uma data, edite aqui e rode o build.
const PROVAS = [
  { id: 'sarah', n: 'SARAH', d: '2027-01-31' },
  { id: 'dpdf', n: 'DPDF', d: '2027-02-21' },
  { id: 'sesdf', n: 'SES-DF', d: '2027-05-02' },
];

// Seção do cronograma -> códigos das apostilas na biblioteca (o começo do nome do arquivo .md).
// Exemplo: "02" casa com "02_Banco_de_dados_e_SQL.md". Serve para mostrar o botão "Abrir apostila" na seção.
const APOSTILAS = {
  '1': ['02', '02b'],
  '2': ['03'],
  '3': ['03'],
  '4': ['06'],
  '5': ['05', '04'],
  '6': ['10'],
  '7': ['11b'],
  '8': ['07'],
  '9': ['10'],
  '10': ['04'],
  '11': ['08', '09'],
  'P1': ['16'],
  'P2': ['13'],
  '13': ['14a', '14b', '08', '09', '11a', '16'],
};

const strip = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function achar(dir) {
  let found = null;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (found) return;
      if (e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/^cronograma de estudo.*\.md$/i.test(e.name)) found = p;
    }
  })(dir);
  return found;
}

const CSS = `
:root{--ok:#1f8a4c;--okbg:rgba(31,138,76,.17);--warn:#b7791f;--bad:#c0392b;--onacc:#fff}
@media(prefers-color-scheme:dark){:root{--ok:#4cc38a;--okbg:rgba(76,195,138,.2);--warn:#e0a63a;--bad:#ee7b6e;--onacc:#062029}}
[hidden]{display:none!important}
.pp-seg{position:sticky;top:49px;z-index:4;display:flex;gap:6px;background:var(--bg);padding:8px 0}
.pp-seg button{flex:1;font:inherit;font-size:15px;padding:10px 6px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);cursor:pointer}
.pp-seg button.on{background:var(--accent);border-color:var(--accent);color:var(--onacc);font-weight:600}
.pp-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px;margin:10px 0}
.pp-card h3{margin:0 0 8px;font-size:15px}
.pp-hero{border-color:var(--accent);background:linear-gradient(180deg,var(--soft),var(--surface))}
.pp-lb{font-size:12px;letter-spacing:.08em;color:var(--accent);font-weight:700}
.pp-sec{font-size:13.5px;color:var(--muted);margin-top:4px}
.pp-nx{font-size:19px;line-height:1.38;margin:8px 0 10px;font-weight:600;overflow-wrap:anywhere}
.pp-rd{font-size:14px;background:var(--bg);border:1px dashed var(--line);border-radius:10px;padding:8px 10px;margin:8px 0}
.pp-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.pp-b{font:inherit;font-size:15px;padding:10px 14px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer;text-decoration:none;display:inline-block}
.pp-b.pri{background:var(--accent);border-color:var(--accent);color:var(--onacc);font-weight:600}
.pp-b.bad{color:var(--bad);border-color:var(--bad)}
.pp-b.sm{font-size:13.5px;padding:7px 11px}
.pp-pvs{display:flex;gap:8px;overflow-x:auto;padding:2px 0 4px}
.pp-pv{flex:1 0 108px;text-align:left;font:inherit;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:12px;padding:9px 11px;cursor:pointer;display:flex;flex-direction:column;gap:1px}
.pp-pv b{font-size:14px}.pp-pv span{font-size:19px;font-weight:700;color:var(--accent)}.pp-pv small{font-size:12px;color:var(--muted)}
.pp-pv.on{border:2px solid var(--accent);padding:8px 10px;background:var(--soft)}.pp-pv.past{opacity:.55}.pp-pv.past span{color:var(--muted);font-size:15px}
.pp-mode{display:flex;gap:6px;margin:10px 0 0}
.pp-mode button{flex:1;font:inherit;font-size:14px;padding:8px 6px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--muted);cursor:pointer}
.pp-mode button.on{border-color:var(--accent);color:var(--ink);background:var(--soft);font-weight:600}
.pp-bar{height:10px;background:var(--code);border-radius:6px;overflow:hidden;margin:5px 0 10px}
.pp-bar i{display:block;height:100%;background:var(--accent);transition:width .25s}
.pp-bar.ok i{background:var(--ok)}
.pp-row{display:flex;justify-content:space-between;gap:10px;font-size:14px;align-items:baseline}
.pp-row span:last-child{color:var(--muted);white-space:nowrap}
.pp-ct{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.pp-ct .n{font-size:26px;font-weight:700;min-width:64px;text-align:center}
.pp-ct button{width:44px;height:44px;font-size:22px;padding:0}
.pp-ct label{margin-left:auto;font-size:13.5px;color:var(--muted);display:flex;gap:6px;align-items:center}
.pp-sel{font:inherit;font-size:15px;padding:7px 9px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
.pp-pace{font-size:14.5px;margin:10px 0 0;padding:9px 11px;border-radius:10px;background:var(--bg);border-left:4px solid var(--muted)}
.pp-pace.ok{border-left-color:var(--ok)}.pp-pace.warn{border-left-color:var(--warn)}.pp-pace.bad{border-left-color:var(--bad)}
.pp-wk{display:flex;gap:6px;align-items:flex-end;height:78px;margin-top:12px}
.pp-wk div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;font-size:11px;color:var(--muted);gap:3px}
.pp-wk i{display:block;width:100%;max-width:30px;background:var(--code);border-radius:5px 5px 2px 2px;min-height:3px}
.pp-wk i.hit{background:var(--ok)}.pp-wk i.some{background:var(--accent)}
.pp-wk b{font-weight:600;color:var(--ink);font-size:12px}
.pp-map{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:8px}
.pp-t{position:relative;aspect-ratio:1;border:1px solid var(--line);border-radius:10px;background:linear-gradient(to top,var(--okbg) var(--p,0%),var(--surface) var(--p,0%));font:inherit;color:var(--ink);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:15px;padding:2px}
.pp-t small{font-weight:400;font-size:11px;color:var(--muted)}
.pp-t.full{border-color:var(--ok);color:var(--ok)}.pp-t.post{border-style:dashed}
.pp-help{font-size:13px;color:var(--muted);margin:6px 0 0}
.pp-card ol{margin:6px 0 0;padding-left:20px;font-size:14.5px}.pp-card ol li{margin:5px 0}
.pp-card ul{padding-left:20px}
.pp-nx2{font-size:14px;color:var(--muted)}
.pp-nx2 li{margin:6px 0;overflow-wrap:anywhere}
.pp-f{display:flex;gap:10px;align-items:center;margin:4px 0 8px;flex-wrap:wrap}
.pp-f label{font-size:14px;color:var(--muted);display:flex;gap:6px;align-items:center}
.pp-g{margin:22px 0 6px;font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
details.pp-sc{background:var(--surface);border:1px solid var(--line);border-radius:12px;margin:8px 0;padding:0 12px}
details.pp-sc>summary{cursor:pointer;padding:12px 0;list-style:none;display:flex;gap:10px;align-items:center}
details.pp-sc>summary::-webkit-details-marker{display:none}
details.pp-sc[open]>summary{border-bottom:1px solid var(--line);margin-bottom:6px}
.pp-no{flex:none;min-width:30px;height:30px;border-radius:8px;background:var(--soft);color:var(--accent);font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;padding:0 4px}
.pp-tt{flex:1;font-weight:600;font-size:15px;line-height:1.3;min-width:0}
.pp-pr{font-size:13px;color:var(--muted);white-space:nowrap}
.pp-sc.full .pp-no{background:var(--okbg);color:var(--ok)}.pp-sc.full .pp-pr{color:var(--ok);font-weight:600}
.pp-info{font-size:14px;color:var(--muted);margin:4px 0 8px}.pp-info p{margin:6px 0}.pp-info ul{margin:6px 0;padding-left:20px}.pp-info li{margin:3px 0}
.pp-chips{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px}
.pp-chips a{font-size:13px;border:1px solid var(--accent);color:var(--accent);border-radius:999px;padding:4px 11px;text-decoration:none}
.pp-it{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line);cursor:pointer}
.pp-it:first-of-type{border-top:0}
.pp-cb{width:22px;height:22px;margin-top:1px;accent-color:var(--accent);flex:none;cursor:pointer}
.pp-tx{flex:1;min-width:0;font-size:15px;line-height:1.4;overflow-wrap:anywhere}
.pp-it.done .pp-tx{opacity:.5;text-decoration:line-through}
.pp-st{flex:none;font-size:12px;border-radius:6px;padding:1px 6px;border:1px solid var(--line);color:var(--muted);margin-top:2px}
.pp-st.s{color:var(--warn);border-color:var(--warn)}
.pp-ac{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0 6px;font-size:14px}
.pp-ac input[type=number]{width:62px;font:inherit;font-size:16px;padding:7px 8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
.pp-pc{font-weight:700}.pp-pc.ok{color:var(--ok)}.pp-pc.low{color:var(--bad)}
.pp-in{width:100%;font:inherit;font-size:16px;padding:9px 11px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}
textarea.pp-in{min-height:64px;resize:vertical}textarea.big{min-height:120px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px}
.pp-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:11px 16px;border-radius:10px;font-size:14.5px;opacity:0;pointer-events:none;transition:opacity .2s;z-index:20;max-width:88vw;text-align:center}
.pp-toast.on{opacity:1}
.pp-empty{text-align:center;color:var(--muted);padding:24px 10px;font-size:15px}
.pp-pl{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line);font-size:14.5px}
.pp-pl:first-of-type{border-top:0}
.pp-bd{display:inline-block;font-size:11px;border:1px solid var(--line);border-radius:6px;padding:0 6px;color:var(--muted);margin-left:6px}
`;

const JS = String.raw`
(function(){
'use strict';
var DATA=JSON.parse(document.getElementById('dados').textContent);
var KEY='plano-v1';
var skipped={};
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return [].slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function nz(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function hash(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h.toString(36)}
function fmtN(n){return (Math.round(n*10)/10).toString().replace('.',',')}
function pad(n){return n<10?'0'+n:''+n}
function dkey(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function today(){return dkey(new Date())}
function daysTo(iso){var a=new Date();a.setHours(0,0,0,0);var p=iso.split('-').map(Number);return Math.round((new Date(p[0],p[1]-1,p[2])-a)/864e5)}
function fmtD(iso){var p=iso.split('-');return p[2]+'/'+p[1]+'/'+p[0]}
function plural(n,a,b){return n===1?a:b}

// ---------------- estado ----------------
function nextProva(){var P=DATA.provas;for(var i=0;i<P.length;i++)if(daysTo(P[i].d)>=0)return P[i].id;return P[P.length-1].id}
function load(){
  var s=null;try{s=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
  s=s||{};s.imp=s.imp||{};s.done=s.done||{};s.meta=s.meta||{};s.sess=s.sess||{};s.set=s.set||{};
  var st=s.set;
  if(st.mode!=='all'&&st.mode!=='star')st.mode='star';
  if(!st.goal)st.goal=1;
  if(!st.target)st.target=nextProva();
  if(!st.plan)st.plan=DATA.site?'site':(Object.keys(s.imp)[0]||'site');
  return s;
}
var S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Não consegui salvar neste navegador')}}
function plansMap(){
  var o={};
  if(DATA.site)o.site={id:'site',title:DATA.site.title,md:DATA.site.md,site:true};
  Object.keys(S.imp).forEach(function(k){o[k]={id:k,title:S.imp[k].title,md:S.imp[k].md,site:false}});
  return o;
}

// ---------------- markdown mínimo ----------------
function inl(s){
  s=esc(s);
  s=s.replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>');
  s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
  s=s.replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:!?]|$)/g,'$1<i>$2</i>');
  s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
  return s;
}
function tbl(rows){
  function cells(r){r=r.trim();if(r.charAt(0)==='|')r=r.slice(1);if(r.charAt(r.length-1)==='|')r=r.slice(0,-1);return r.split('|').map(function(c){return c.trim()})}
  var out='<div class="tw"><table>',first=true;
  rows.forEach(function(r){
    var c=cells(r);
    if(c.every(function(x){return /^:?-{2,}:?$/.test(x)}))return;
    var tag=first?'th':'td';first=false;
    out+='<tr>'+c.map(function(x){return '<'+tag+'>'+inl(x)+'</'+tag+'>'}).join('')+'</tr>';
  });
  return out+'</table></div>';
}
function blocks(lines){
  var out='',i=0,L=lines.length;
  while(i<L){
    var l=lines[i];
    if(!l.trim()){i++;continue}
    if(/^\x60\x60\x60/.test(l)){var j=i+1,buf=[];while(j<L&&!/^\x60\x60\x60/.test(lines[j])){buf.push(lines[j]);j++}out+='<pre>'+esc(buf.join('\n'))+'</pre>';i=j+1;continue}
    if(/^\s*\|/.test(l)){var rows=[];while(i<L&&/^\s*\|/.test(lines[i])){rows.push(lines[i]);i++}out+=tbl(rows);continue}
    if(/^\s*[-*]\s+/.test(l)){var it=[];while(i<L&&/^\s*[-*]\s+/.test(lines[i])){it.push(lines[i].replace(/^\s*[-*]\s+/,''));i++}out+='<ul>'+it.map(function(x){return '<li>'+inl(x)+'</li>'}).join('')+'</ul>';continue}
    if(/^\s*\d+\.\s+/.test(l)){var it2=[];while(i<L&&/^\s*\d+\.\s+/.test(lines[i])){it2.push(lines[i].replace(/^\s*\d+\.\s+/,''));i++}out+='<ol>'+it2.map(function(x){return '<li>'+inl(x)+'</li>'}).join('')+'</ol>';continue}
    if(/^\s*---+\s*$/.test(l)){i++;continue}
    if(/^>/.test(l)){var q=[];while(i<L&&/^>/.test(lines[i])){q.push(lines[i].replace(/^>\s?/,''));i++}out+='<blockquote>'+inl(q.join(' '))+'</blockquote>';continue}
    var p=[];
    while(i<L&&lines[i].trim()&&!/^(\x60\x60\x60|\s*\||\s*[-*]\s+|\s*\d+\.\s+|>|\s*---+\s*$)/.test(lines[i])){p.push(lines[i].trim());i++}
    if(!p.length){p.push(lines[i].trim());i++}
    out+='<p>'+inl(p.join(' '))+'</p>';
  }
  return out;
}

// ---------------- leitura do plano ----------------
function parse(md){
  var lines=md.replace(/\r/g,'').split('\n'),bl=[],b=null,group='',first=true,inCode=false,title='';
  lines.forEach(function(l){
    if(/^\x60\x60\x60/.test(l)){inCode=!inCode;if(b)b.info.push(l);return}
    if(!inCode){
      var h=/^(#{1,3})\s+(.*?)\s*#*\s*$/.exec(l);
      if(h){
        var lv=h[1].length,t=h[2];
        if(lv===1){if(first){title=t;first=false;group=''}else group=t}
        b={lv:lv,t:t,g:(lv===1&&group===t)?t:group,info:[],items:[]};
        bl.push(b);return;
      }
      var it=/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/.exec(l);
      if(it&&b){b.items.push({t:it[2].trim(),d:it[1]!==' '});return}
    }
    if(b)b.info.push(l);
  });
  var secs=[];
  bl.forEach(function(b){
    if(!b.items.length||/^meu registro/i.test(b.t))return;
    var t=b.t,num='',m=/^(P?\d+)\.\s+(.*)$/.exec(t);
    if(m){num=m[1];t=m[2]}
    var ss=null,sa=null,mm=/\(\s*(\d+(?:[.,]\d+)?)\s*sess(?:ões|ão|oes|ao)\s*★\s*,\s*(\d+(?:[.,]\d+)?)\s*completo\s*\)/i.exec(t);
    if(mm){ss=parseFloat(mm[1].replace(',','.'));sa=parseFloat(mm[2].replace(',','.'));t=t.replace(mm[0],'').trim()}
    var skey=hash(nz(t).replace(/[^a-z0-9]+/g,' ').trim());
    var ready='',rest=[];
    b.info.forEach(function(l){
      var r=/^\*\*Pronto quando:?\*\*:?\s*(.*)$/i.exec(l.trim());
      if(r){ready=r[1];return}
      if(/^Marque cada item/i.test(l.trim()))return;
      rest.push(l);
    });
    var seen={};
    var items=b.items.map(function(x){
      var tx=x.t,req=true,star='',st=/^([★☆])\s*/.exec(tx);
      if(st){star=st[1];req=star==='★';tx=tx.slice(st[0].length)}
      var k=hash(skey+'|'+nz(tx).replace(/[^a-z0-9]+/g,' ').trim().slice(0,90));
      if(seen[k]){seen[k]++;k+='.'+seen[k]}else seen[k]=1;
      return {k:k,h:inl(tx),q:nz(tx),req:req,star:star,md:x.d};
    });
    secs.push({id:skey,num:num,title:t,tq:nz(t),group:b.g.replace(/^\d+\.\s*/,''),post:/depois/i.test(b.g),ss:ss,sa:sa,info:blocks(rest),ready:ready?inl(ready):'',items:items});
  });
  return {title:title||'Plano',secs:secs};
}

var CUR=null;
function curPlan(){
  var pm=plansMap(),id=S.set.plan;
  if(!pm[id]){id=Object.keys(pm)[0];S.set.plan=id}
  if(!id)return null;
  if(CUR&&CUR.id===id&&CUR.md===pm[id].md)return CUR;
  var p=parse(pm[id].md);
  CUR={id:id,md:pm[id].md,site:pm[id].site,title:pm[id].title,secs:p.secs};
  return CUR;
}
function isDone(it){var d=S.done[CUR.id]||{},v=d[it.k];return v===undefined?it.md:v>0}
function inMode(it){return S.set.mode==='all'||it.req}
function stats(s){
  var r={tr:0,dr:0,ta:0,da:0,tm:0,dm:0};
  s.items.forEach(function(it){
    var d=isDone(it);
    r.ta++;if(d)r.da++;
    if(it.req){r.tr++;if(d)r.dr++}
    if(inMode(it)){r.tm++;if(d)r.dm++}
  });
  return r;
}
function totals(secs){
  var r={tr:0,dr:0,ta:0,da:0};
  secs.forEach(function(s){var x=stats(s);r.tr+=x.tr;r.dr+=x.dr;r.ta+=x.ta;r.da+=x.da});
  return r;
}

// ---------------- ações ----------------
var toastT;
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('on')},2800)}
function setDone(k,v){
  var d=S.done[CUR.id]=S.done[CUR.id]||{};
  d[k]=v?Date.now():-Date.now();
  save();refresh();
}
function addSess(delta){
  var k=today(),v=(S.sess[k]||0)+delta;
  if(v<0)v=0;
  if(v===0)delete S.sess[k];else S.sess[k]=v;
  save();refresh();
}
function meta(sid){var m=S.meta[CUR.id]=S.meta[CUR.id]||{};return m[sid]=m[sid]||{}}

// ---------------- tela Hoje ----------------
function nextItems(){
  var out=[];
  function scan(post){
    CUR.secs.forEach(function(s){
      if(s.post!==post)return;
      s.items.forEach(function(it){if(inMode(it)&&!isDone(it)&&!skipped[it.k])out.push({s:s,it:it})});
    });
  }
  scan(false);
  if(!out.length)scan(true);
  return out;
}
function paceInfo(){
  var P=DATA.provas.filter(function(p){return p.id===S.set.target})[0]||DATA.provas[0];
  var d=daysTo(P.d);
  var pre=CUR.secs.filter(function(s){return !s.post});
  var scope=pre,rem=0,remItems=0,hasSess=false;
  function calc(list){
    rem=0;remItems=0;hasSess=false;
    list.forEach(function(s){
      var x=stats(s);
      remItems+=x.tm-x.dm;
      var tot=S.set.mode==='star'?s.ss:(s.sa!==null?s.sa:s.ss);
      if(tot!==null&&tot!==undefined){hasSess=true;rem+=tot*(x.tm?(1-x.dm/x.tm):0)}
    });
  }
  calc(scope);
  if(remItems===0){scope=CUR.secs;calc(scope)}
  return {P:P,d:d,rem:rem,remItems:remItems,hasSess:hasSess,all:scope===CUR.secs&&scope!==pre};
}
function paceHtml(){
  var p=paceInfo(),goal=S.set.goal;
  if(p.d<0)return '<div class="pp-pace">Essa prova já passou. Escolha outra prova nos cartões do topo.</div>';
  if(p.remItems===0)return '<div class="pp-pace ok">Tudo deste plano está marcado no modo atual.</div>';
  var days=Math.max(1,p.d),cls='ok',msg;
  if(p.hasSess){
    var per=p.rem/days;
    msg='Faltam cerca de <b>'+fmtN(p.rem)+' sessões</b> e <b>'+p.d+' '+plural(p.d,'dia','dias')+'</b> até a prova do '+esc(p.P.n)+'. Isso dá <b>'+fmtN(per)+' por dia</b>. Sua meta é '+fmtN(goal)+'.';
    if(per<=goal)msg+=' Você está no ritmo.';
    else if(per<=goal*1.35){cls='warn';msg+=' Está apertado: suba a meta'+(S.set.mode==='all'?' ou troque para só ★.':'.')}
    else{cls='bad';msg+=S.set.mode==='all'?' Está atrasado: troque para só ★ e suba a meta.':' Está atrasado: suba a meta e corte tudo que não for ★.'}
  }else{
    var pi=p.remItems/days;
    msg='Faltam <b>'+p.remItems+' itens</b> em <b>'+p.d+' '+plural(p.d,'dia','dias')+'</b>: cerca de <b>'+fmtN(pi)+' por dia</b>. (Este plano não informa sessões.)';
  }
  if(p.all)msg+=' <span class="pp-help">Contando também as seções de "depois".</span>';
  return '<div class="pp-pace '+cls+'">'+msg+'</div>';
}
function weekHtml(){
  var goal=S.set.goal,days=[],mx=Math.max(goal*1.5,1);
  var names=['D','S','T','Q','Q','S','S'];
  for(var i=6;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);days.push({k:dkey(d),n:names[d.getDay()],v:S.sess[dkey(d)]||0})}
  days.forEach(function(x){mx=Math.max(mx,x.v)});
  return '<div class="pp-wk">'+days.map(function(x){
    var h=Math.round(x.v/mx*52),c=x.v>=goal?'hit':(x.v>0?'some':'');
    return '<div title="'+x.k+'"><b>'+(x.v?fmtN(x.v):'')+'</b><i class="'+c+'" style="height:'+Math.max(3,h)+'px"></i>'+x.n+'</div>';
  }).join('')+'</div>';
}
function streak(){
  var n=0,d=new Date();
  if(!S.sess[dkey(d)])d.setDate(d.getDate()-1);
  while(S.sess[dkey(d)]>0){n++;d.setDate(d.getDate()-1)}
  return n;
}
function renderHoje(){
  var el=$('#v-hoje');
  if(!CUR){
    el.innerHTML='<div class="pp-card pp-empty">Ainda não há plano nesta página.<br><br><button class="pp-b pri" data-act="aba" data-v="dados">Importar um plano</button></div>';
    return;
  }
  var h='';
  h+='<div class="pp-pvs">'+DATA.provas.map(function(p){
    var d=daysTo(p.d),cls='pp-pv'+(S.set.target===p.id?' on':'')+(d<0?' past':'');
    return '<button class="'+cls+'" data-act="alvo" data-id="'+p.id+'"><b>'+esc(p.n)+'</b><span>'+(d<0?'já passou':(d===0?'é hoje':d+' '+plural(d,'dia','dias')))+'</span><small>'+fmtD(p.d)+'</small></button>';
  }).join('')+'</div>';
  h+='<div class="pp-mode"><button data-act="modo" data-m="star" class="'+(S.set.mode==='star'?'on':'')+'">Só ★ (enxuto)</button><button data-act="modo" data-m="all" class="'+(S.set.mode==='all'?'on':'')+'">Completo</button></div>';

  var nx=nextItems(),n0=nx[0];
  if(n0){
    var s=n0.s,x=stats(s);
    h+='<div class="pp-card pp-hero"><div class="pp-lb">AGORA</div><div class="pp-sec">'+(s.num?esc(s.num)+'. ':'')+esc(s.title)+' ('+x.dm+' de '+x.tm+')</div>'
      +'<div class="pp-nx">'+n0.it.h+'</div>'
      +(s.ready?'<div class="pp-rd"><b>Pronto quando:</b> '+s.ready+'</div>':'')
      +(s.info?'<details><summary class="pp-help" style="cursor:pointer">Material e dicas desta seção</summary><div class="pp-info">'+s.info+'</div></details>':'')
      +'<div class="pp-btns"><button class="pp-b pri" data-act="feito" data-k="'+n0.it.k+'">Feito ✓</button>'
      +(nx.length>1?'<button class="pp-b" data-act="pular" data-k="'+n0.it.k+'">Pular por agora</button>':'')
      +'<button class="pp-b" data-act="abrir" data-s="'+s.id+'">Ver seção</button></div></div>';
    if(nx.length>1){
      h+='<div class="pp-card"><h3>Em seguida</h3><ul class="pp-nx2">'+nx.slice(1,4).map(function(y){return '<li>'+y.it.h+'<br><small>'+esc(y.s.title)+'</small></li>'}).join('')+'</ul></div>';
    }
  }else{
    h+='<div class="pp-card pp-hero"><div class="pp-lb">TUDO MARCADO</div><div class="pp-nx">Você terminou os itens deste modo.</div><div class="pp-help">'+(S.set.mode==='star'?'Troque para "Completo" para ver os itens ☆.':'Importe ou crie o próximo plano na aba Dados.')+'</div></div>';
  }

  var sv=S.sess[today()]||0,goal=S.set.goal,sk=streak();
  h+='<div class="pp-card"><h3>Ritmo</h3><div class="pp-ct"><button class="pp-b" data-act="sess" data-d="-0.5" aria-label="Menos meia sessão">−</button><div class="n">'+fmtN(sv)+'</div><button class="pp-b pri" data-act="sess" data-d="0.5" aria-label="Mais meia sessão">+</button>'
    +'<label>Meta por dia <select class="pp-sel" id="goal">'+[0.5,1,1.5,2,3,4].map(function(g){return '<option value="'+g+'"'+(g===goal?' selected':'')+'>'+fmtN(g)+'</option>'}).join('')+'</select></label></div>'
    +'<div class="pp-help">Conte sessões de cerca de 1 hora. Cada toque soma meia sessão. Hoje: '+(sv>=goal?'<b style="color:var(--ok)">meta batida ✓</b>':'faltam '+fmtN(goal-sv))+(sk?' · sequência de <b>'+sk+' '+plural(sk,'dia','dias')+'</b>':'')+'</div>'
    +paceHtml()+weekHtml()+'</div>';

  var T=totals(CUR.secs);
  var pctR=T.tr?Math.round(T.dr/T.tr*100):0,pctA=T.ta?Math.round(T.da/T.ta*100):0;
  h+='<div class="pp-card"><h3>Progresso</h3><div class="pp-row"><span>Obrigatórios (★)</span><span>'+T.dr+' de '+T.tr+' · '+pctR+'%</span></div><div class="pp-bar ok"><i style="width:'+pctR+'%"></i></div>'
    +'<div class="pp-row"><span>Tudo (★ e ☆)</span><span>'+T.da+' de '+T.ta+' · '+pctA+'%</span></div><div class="pp-bar"><i style="width:'+pctA+'%"></i></div></div>';

  h+='<div class="pp-card"><h3>Mapa do plano</h3><div class="pp-map">'+CUR.secs.map(function(s,i){
    var x=stats(s),p=x.tm?Math.round(x.dm/x.tm*100):0;
    return '<button class="pp-t'+(x.tm&&x.dm===x.tm?' full':'')+(s.post?' post':'')+'" style="--p:'+p+'%" data-act="abrir" data-s="'+s.id+'" title="'+esc(s.title)+'">'+esc(s.num||(i+1))+'<small>'+p+'%</small></button>';
  }).join('')+'</div><div class="pp-help">Toque em um quadrado para abrir a seção. Borda tracejada é o que vem depois da prova.</div></div>';

  h+='<details class="pp-card"><summary style="cursor:pointer;font-weight:600">Como estudar cada conteúdo (o ciclo)</summary><ol>'
    +'<li><b>Questões primeiro.</b> Faça as questões do bloco no caderno e anote o que errou.</li>'
    +'<li><b>Estude só o que errou.</b> Leia a seção da apostila e veja 1 vídeo.</li>'
    +'<li><b>Refaça</b> as questões erradas.</li>'
    +'<li><b>Escreva o erro em 1 linha</b> no campo "por que errei".</li>'
    +'<li><b>Marque pronto</b> quando acertar uns 70% do bloco e souber explicar o assunto sem olhar.</li></ol></details>';
  el.innerHTML=h;
}

// ---------------- tela Plano ----------------
function renderPlano(){
  var el=$('#v-plano');
  if(!CUR){el.innerHTML='<div class="pp-card pp-empty">Sem plano ainda. Importe um na aba Dados.</div>';return}
  var h='<div class="pp-f"><input class="pp-in" id="busca" type="search" placeholder="Buscar assunto (ex.: microsserviços, JWT)" autocomplete="off" style="flex:1 1 220px"><label><input type="checkbox" id="onlyp"> só pendentes</label></div>';
  var last=null;
  CUR.secs.forEach(function(s){
    if(s.group!==last){last=s.group;if(s.group)h+='<h2 class="pp-g" data-grp="'+esc(s.group)+'">'+esc(s.group)+'</h2>'}
    var links=CUR.site&&DATA.apos[s.num]||[];
    var m=(S.meta[CUR.id]||{})[s.id]||{};
    h+='<details class="pp-sc" id="s-'+s.id+'" data-sid="'+s.id+'" data-tq="'+esc(s.tq)+'"><summary><span class="pp-no">'+esc(s.num||'•')+'</span><span class="pp-tt">'+esc(s.title)+'</span><span class="pp-pr"></span></summary>'
      +(s.ss!==null?'<div class="pp-help">'+fmtN(s.ss)+' '+plural(s.ss,'sessão','sessões')+' na versão ★'+(s.sa!==null?' e '+fmtN(s.sa)+' na completa':'')+'</div>':'')
      +(links.length?'<div class="pp-chips">'+links.map(function(a){return '<a href="'+esc(a.u)+'">Abrir apostila: '+esc(a.n)+'</a>'}).join('')+'</div>':'')
      +(s.info?'<div class="pp-info">'+s.info+'</div>':'')
      +(s.ready?'<div class="pp-rd"><b>Pronto quando:</b> '+s.ready+'</div>':'')
      +s.items.map(function(it){
        return '<label class="pp-it" data-k="'+it.k+'" data-q="'+esc(it.q)+'"><input type="checkbox" class="pp-cb"><span class="pp-tx">'+it.h+'</span>'+(it.star?'<span class="pp-st'+(it.star==='★'?' s':'')+'">'+it.star+'</span>':'')+'</label>';
      }).join('')
      +'<div class="pp-ac">Acertos no bloco: <input type="number" min="0" inputmode="numeric" data-f="a" value="'+(m.a!==undefined?m.a:'')+'" aria-label="Acertos"> de <input type="number" min="0" inputmode="numeric" data-f="b" value="'+(m.b!==undefined?m.b:'')+'" aria-label="Total de questões"> <span class="pp-pc"></span></div>'
      +'<textarea class="pp-in" data-f="n" placeholder="Anotação desta seção (o que errei, o que revisar)">'+esc(m.n||'')+'</textarea><div style="height:12px"></div></details>';
  });
  el.innerHTML=h;
  syncPlano();
}
function pcHtml(a,b){
  if(!(b>0)||a===undefined||a==='')return '';
  var p=Math.round(a/b*100);
  return '<span class="'+(p>=70?'ok':'low')+'">'+p+'%'+(p>=70?' ✓':'')+'</span>';
}
function syncPlano(){
  if(!CUR)return;
  var q=nz(($('#busca')||{value:''}).value.trim()),onlyp=!!($('#onlyp')||{}).checked;
  CUR.secs.forEach(function(s){
    var d=$('#s-'+s.id);if(!d)return;
    var x=stats(s);
    d.classList.toggle('full',x.tr>0?x.dr===x.tr:x.da===x.ta);
    $('.pp-pr',d).textContent=x.da+'/'+x.ta;
    var secMatch=q&&s.tq.indexOf(q)>=0,any=false;
    s.items.forEach(function(it){
      var row=$('[data-k="'+it.k+'"]',d);if(!row)return;
      var dn=isDone(it);
      row.classList.toggle('done',dn);
      $('input',row).checked=dn;
      var show=(!q||secMatch||it.q.indexOf(q)>=0)&&!(onlyp&&dn);
      row.style.display=show?'':'none';
      if(show)any=true;
    });
    var m=(S.meta[CUR.id]||{})[s.id]||{};
    $('.pp-pc',d).innerHTML=pcHtml(m.a,m.b);
    var vis=(!q&&!onlyp)||any||(q&&secMatch);
    d.style.display=vis?'':'none';
    if(q&&any)d.open=true;
  });
  $$('.pp-g').forEach(function(g){
    var n=g.nextElementSibling,vis=false;
    while(n&&!n.classList.contains('pp-g')){if(n.style.display!=='none')vis=true;n=n.nextElementSibling}
    g.style.display=vis?'':'none';
  });
}
function openSection(sid){
  show('plano');
  var f=$('#busca');if(f){f.value=''}var o=$('#onlyp');if(o)o.checked=false;
  syncPlano();
  var d=$('#s-'+sid);
  if(d){d.open=true;setTimeout(function(){d.scrollIntoView({block:'start',behavior:'smooth'})},40)}
}

// ---------------- tela Dados ----------------
function renderDados(){
  var pm=plansMap(),ids=Object.keys(pm);
  var h='<div class="pp-card"><h3>Plano em uso</h3>';
  if(!ids.length)h+='<div class="pp-help">Nenhum plano ainda. Importe um abaixo.</div>';
  ids.forEach(function(id){
    h+='<div class="pp-pl"><span>'+(id===S.set.plan?'<b>':'')+esc(pm[id].title)+(id===S.set.plan?'</b>':'')+'<span class="pp-bd">'+(pm[id].site?'do site':'importado')+'</span></span><span>'
      +(id!==S.set.plan?'<button class="pp-b sm" data-act="usar" data-id="'+id+'">Usar</button> ':'')
      +(!pm[id].site?'<button class="pp-b sm bad" data-act="delplano" data-id="'+id+'">Excluir</button>':'')+'</span></div>';
  });
  h+='</div>';

  h+='<div class="pp-card"><h3>Importar um plano (.md)</h3><div class="pp-help" style="margin:0 0 8px">Qualquer arquivo Markdown com títulos e itens no formato <code>- [ ] texto</code> vira um plano. Use ★ no começo do item para obrigatório e ☆ para opcional. Se você importar de novo um plano com o mesmo título, ele é atualizado e o que você já marcou é mantido.</div>'
    +'<input type="file" id="fplano" accept=".md,.markdown,.txt,text/markdown,text/plain" class="pp-in" style="margin-bottom:8px">'
    +'<textarea class="pp-in big" id="tplano" placeholder="Ou cole aqui o texto do plano"></textarea>'
    +'<div class="pp-btns"><button class="pp-b pri" data-act="impplano">Importar plano</button><button class="pp-b" data-act="modelo">Baixar modelo de plano</button></div></div>';

  h+='<div class="pp-card"><h3>Exportar seu progresso</h3><div class="pp-help" style="margin:0 0 8px">O progresso fica guardado só neste aparelho. Para levar para o outro (computador e celular), exporte aqui e importe lá.</div>'
    +'<div class="pp-btns" style="margin-top:0"><button class="pp-b pri" data-act="expjson">Baixar arquivo</button><button class="pp-b" data-act="expcode">Copiar código</button></div>'
    +'<textarea class="pp-in big" id="codigo" readonly placeholder="O código para colar no outro aparelho aparece aqui" style="margin-top:10px" hidden></textarea></div>';

  h+='<div class="pp-card"><h3>Importar progresso</h3><div class="pp-help" style="margin:0 0 8px">Escolha o arquivo baixado ou cole o código copiado no outro aparelho.</div>'
    +'<input type="file" id="fprog" accept=".json,application/json,.txt" class="pp-in" style="margin-bottom:8px">'
    +'<textarea class="pp-in big" id="tprog" placeholder="Ou cole aqui o código"></textarea>'
    +'<label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-size:14px"><input type="checkbox" id="subst"> Substituir tudo o que está neste aparelho (sem marcar, os dois progressos são somados)</label>'
    +'<div class="pp-btns"><button class="pp-b pri" data-act="impprog">Importar progresso</button></div></div>';

  h+='<div class="pp-card"><h3>Apagar tudo</h3><div class="pp-help" style="margin:0 0 8px">Remove deste aparelho o progresso, os acertos, as anotações, as sessões e os planos importados. Exporte antes, se quiser guardar.</div><button class="pp-b bad" data-act="reset">Apagar dados deste aparelho</button></div>';
  $('#v-dados').innerHTML=h;
}
function b64e(s){var b=new TextEncoder().encode(s),r='';for(var i=0;i<b.length;i+=8192)r+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(r)}
function b64d(s){var r=atob(s.replace(/\s+/g,'')),b=new Uint8Array(r.length);for(var i=0;i<r.length;i++)b[i]=r.charCodeAt(i);return new TextDecoder().decode(b)}
function exportObj(){return {app:'planejamento',v:1,at:Date.now(),imp:S.imp,done:S.done,meta:S.meta,sess:S.sess,set:S.set}}
function download(name,text,type){
  var a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type:type||'application/json'}));
  a.href=u;a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(u);a.remove()},500);
}
function copyText(t,ta){
  function fallback(){ta.hidden=false;ta.value=t;ta.focus();ta.select();try{document.execCommand('copy');toast('Código copiado. Cole no outro aparelho.')}catch(e){toast('Selecione o código e copie')}}
  ta.value=t;ta.hidden=false;
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){toast('Código copiado. Cole no outro aparelho.')},fallback);
  else fallback();
}
function readFile(inp,cb){
  var f=inp.files&&inp.files[0];
  if(!f){cb(null);return}
  var r=new FileReader();r.onload=function(){cb(String(r.result),f.name)};r.onerror=function(){toast('Não consegui ler o arquivo')};r.readAsText(f);
}
function importProgress(text,replace){
  var o=null;text=text.trim();
  try{o=JSON.parse(text)}catch(e){try{o=JSON.parse(b64d(text))}catch(e2){o=null}}
  if(!o||o.app!=='planejamento')throw new Error('Não reconheci esse conteúdo. Use o arquivo ou o código exportado por esta página.');
  var nItems=0;
  if(replace){S={imp:{},done:{},meta:{},sess:{},set:o.set||{}}}
  S.imp=S.imp||{};S.done=S.done||{};S.meta=S.meta||{};S.sess=S.sess||{};S.set=S.set||{};
  Object.keys(o.imp||{}).forEach(function(k){if(!S.imp[k]||(o.imp[k].at||0)>(S.imp[k].at||0))S.imp[k]=o.imp[k]});
  Object.keys(o.done||{}).forEach(function(pid){
    var a=S.done[pid]=S.done[pid]||{},b=o.done[pid];
    Object.keys(b).forEach(function(k){if(a[k]===undefined||Math.abs(b[k])>Math.abs(a[k])){a[k]=b[k]}nItems++});
  });
  Object.keys(o.meta||{}).forEach(function(pid){
    var a=S.meta[pid]=S.meta[pid]||{},b=o.meta[pid];
    Object.keys(b).forEach(function(sid){var x=a[sid];if(!x||(b[sid].t||0)>(x.t||0))a[sid]=b[sid]});
  });
  Object.keys(o.sess||{}).forEach(function(d){if((o.sess[d]||0)>(S.sess[d]||0))S.sess[d]=o.sess[d]});
  S=normalize(S);CUR=null;save();
  return nItems;
}
function normalize(s){
  s.set=s.set||{};
  if(s.set.mode!=='all'&&s.set.mode!=='star')s.set.mode='star';
  if(!s.set.goal)s.set.goal=1;
  if(!s.set.target)s.set.target=nextProva();
  if(!s.set.plan||(!DATA.site&&!s.imp[s.set.plan])||(s.set.plan!=='site'&&!s.imp[s.set.plan]))s.set.plan=DATA.site?'site':(Object.keys(s.imp)[0]||'site');
  return s;
}
function addPlan(md,nameHint){
  var p=parse(md);
  if(!p.secs.length)throw new Error('Não encontrei itens no formato "- [ ] texto". Baixe o modelo para ver como fica.');
  var title=(p.title&&p.title!=='Plano')?p.title:(nameHint?nameHint.replace(/\.(md|markdown|txt)$/i,''):'Plano importado');
  var id='imp-'+hash(nz(title)),again=!!S.imp[id];
  S.imp[id]={title:title,md:md,at:Date.now()};
  S.set.plan=id;CUR=null;save();
  return {title:title,secs:p.secs.length,items:p.secs.reduce(function(n,s){return n+s.items.length},0),again:again};
}
var MODELO='# Meu plano de estudo\n\n## 1. Primeiro conteúdo (2 sessões ★, 3 completo)\n\n- **Material:** apostila tal, questões do bloco tal.\n\n- [ ] ★ Item obrigatório\n- [ ] ★ Outro item obrigatório\n- [ ] ☆ Item opcional, só se der tempo\n\n**Pronto quando:** acerto 70% das questões do bloco.\n\n## 2. Segundo conteúdo (1 sessão ★, 2 completo)\n\n- [ ] ★ Item obrigatório\n- [ ] ☆ Item opcional\n\n# Depois da prova\n\n## 3. Conteúdo para depois\n\n- [ ] Item sem marca vale como obrigatório\n';

// ---------------- navegação e atualização ----------------
var VIEW='hoje';
function show(v){
  VIEW=v;
  ['hoje','plano','dados'].forEach(function(x){$('#v-'+x).hidden=(x!==v)});
  $$('.pp-seg button').forEach(function(b){b.classList.toggle('on',b.dataset.v===v)});
  if(v==='dados')renderDados();
  if(v==='hoje')renderHoje();
  try{history.replaceState(null,'','#'+v)}catch(e){}
  window.scrollTo(0,0);
}
function refresh(){
  if(!CUR)return;
  if(VIEW==='hoje')renderHoje();
  if(VIEW==='plano')syncPlano();
  if(VIEW==='dados')return;
}
function rebuild(){
  curPlan();
  var sel=$('#sel'),pm=plansMap(),ids=Object.keys(pm);
  sel.innerHTML=ids.map(function(id){return '<option value="'+esc(id)+'"'+(id===S.set.plan?' selected':'')+'>'+esc(pm[id].title)+'</option>'}).join('');
  $('#selw').hidden=ids.length<2;
  renderPlano();renderHoje();if(VIEW==='dados')renderDados();
}

document.addEventListener('click',function(e){
  var t=e.target.closest('[data-act]');
  if(!t)return;
  var a=t.dataset.act;
  if(a==='feito'){skipped={};setDone(t.dataset.k,true)}
  else if(a==='pular'){skipped[t.dataset.k]=1;renderHoje()}
  else if(a==='abrir')openSection(t.dataset.s);
  else if(a==='aba')show(t.dataset.v);
  else if(a==='alvo'){S.set.target=t.dataset.id;save();renderHoje()}
  else if(a==='modo'){S.set.mode=t.dataset.m;skipped={};save();renderHoje()}
  else if(a==='sess')addSess(parseFloat(t.dataset.d));
  else if(a==='usar'){S.set.plan=t.dataset.id;save();rebuild()}
  else if(a==='delplano'){
    if(confirm('Excluir este plano importado? O progresso dele neste aparelho também será apagado.')){
      var id=t.dataset.id;delete S.imp[id];delete S.done[id];delete S.meta[id];
      S=normalize(S);CUR=null;save();rebuild();toast('Plano excluído');
    }
  }
  else if(a==='impplano'){
    var go=function(md,name){
      try{var r=addPlan(md,name);rebuild();toast((r.again?'Plano atualizado: ':'Plano importado: ')+r.secs+' seções, '+r.items+' itens');show('hoje')}
      catch(err){toast(err.message)}
    };
    var tx=$('#tplano').value;
    if(tx.trim())go(tx,'');
    else readFile($('#fplano'),function(txt,name){if(txt===null)toast('Escolha um arquivo ou cole o texto');else go(txt,name)});
  }
  else if(a==='modelo')download('modelo-plano.md',MODELO,'text/markdown');
  else if(a==='expjson')download('progresso-planejamento-'+today()+'.json',JSON.stringify(exportObj()));
  else if(a==='expcode')copyText(b64e(JSON.stringify(exportObj())),$('#codigo'));
  else if(a==='impprog'){
    var run=function(txt){
      try{var n=importProgress(txt,$('#subst').checked);rebuild();toast('Progresso importado ('+n+' marcações lidas)');show('hoje')}
      catch(err){toast(err.message)}
    };
    var tp=$('#tprog').value;
    if(tp.trim())run(tp);
    else readFile($('#fprog'),function(txt){if(txt===null)toast('Escolha o arquivo ou cole o código');else run(txt)});
  }
  else if(a==='reset'){
    if(confirm('Apagar todos os dados do planejamento deste aparelho?')){
      try{localStorage.removeItem(KEY)}catch(err){}
      S=load();CUR=null;rebuild();toast('Dados apagados');
    }
  }
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.id==='goal'){S.set.goal=parseFloat(t.value);save();renderHoje();return}
  if(t.id==='sel'){S.set.plan=t.value;save();rebuild();return}
  if(t.id==='onlyp'){syncPlano();return}
  if(t.classList&&t.classList.contains('pp-cb')){
    var row=t.closest('.pp-it');if(row)setDone(row.dataset.k,t.checked);
    return;
  }
  if(t.dataset&&t.dataset.f&&CUR){
    var d=t.closest('.pp-sc');if(!d)return;
    var m=meta(d.dataset.sid),f=t.dataset.f;
    if(f==='n')m.n=t.value;
    else{var v=t.value===''?undefined:Math.max(0,parseInt(t.value,10)||0);if(v===undefined)delete m[f];else m[f]=v}
    m.t=Date.now();save();syncPlano();
  }
});
document.addEventListener('input',function(e){
  if(e.target.id==='busca')syncPlano();
  else if(e.target.dataset&&e.target.dataset.f&&e.target.dataset.f!=='n'&&CUR){
    var d=e.target.closest('.pp-sc');if(!d)return;
    var a=$('[data-f="a"]',d).value,b=$('[data-f="b"]',d).value;
    $('.pp-pc',d).innerHTML=pcHtml(a===''?undefined:+a,+b);
  }
});
$$('.pp-seg button').forEach(function(b){b.addEventListener('click',function(){show(b.dataset.v)})});

// ---------------- início ----------------
rebuild();
var h0=(location.hash||'').replace('#','');
show(h0==='plano'||h0==='dados'?h0:'hoje');
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('/sw.js').catch(function(){});
})();
`;

export default function gerarPlanejamento({ head, esc, OUT, SRC, docs = [] }) {
  let site = null;
  try {
    const f = achar(SRC);
    if (f) {
      const md = fs.readFileSync(f, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
      const t = /^#\s+(.+)$/m.exec(md);
      site = { title: t ? t[1].trim() : 'Cronograma de estudo', md };
    }
  } catch (e) { /* sem plano do site: a página abre vazia e aceita importação */ }

  const apos = {};
  const nome = d => strip(d.name).toLowerCase().replace(/[_-]+/g, ' ').trim();
  for (const [num, codes] of Object.entries(APOSTILAS)) {
    apos[num] = codes
      .map(c => docs.find(d => nome(d).split(' ')[0] === c))
      .filter(Boolean)
      .map(d => ({ n: d.name.replace(/[_]+/g, ' ').replace(/^\d+[a-z]?\s+/i, ''), u: d.url }));
  }

  const json = JSON.stringify({ site, provas: PROVAS, apos })
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

  const page = `${head('Planejamento')}<body><style>${CSS}</style>
<div class="bar"><a class="b" href="/docs/">Biblioteca</a><a class="b" href="/">Caderno</a><a class="b" href="/docs/videos.html">Videoaulas</a><span class="sp">Planejamento</span></div>
<div class="wrap"><h1 class="t">Planejamento</h1>
<div id="selw" hidden style="margin:2px 0 4px"><select id="sel" class="pp-sel" style="width:100%" aria-label="Plano"></select></div>
<div class="pp-seg" role="tablist"><button data-v="hoje" class="on">Hoje</button><button data-v="plano">Plano</button><button data-v="dados">Dados</button></div>
<section id="v-hoje"></section><section id="v-plano" hidden></section><section id="v-dados" hidden></section>
</div>
<div id="toast" class="pp-toast" role="status"></div>
<script id="dados" type="application/json">${json}</script>
<script>${JS}</script></body></html>`;

  fs.writeFileSync(path.join(OUT, 'planejamento.html'), page);
  return '/docs/planejamento.html';
}
