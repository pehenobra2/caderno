// Gera docs/resumos.html: a página "Resumos em vídeo" (os vídeos do NotebookLM).
// Procura os arquivos na pasta ./videos (ao lado do build.mjs). O nome do arquivo é o CÓDIGO do vídeo:
// BD_1.mp4, BD_2.mp4, ES_1.mp4... O título que aparece no site vem da lista abaixo.
// Arquivos com outro nome não somem: vão para o grupo "Outros vídeos" para você lembrar de renomear.
// É chamado pelo build.mjs, que passa o visual (head), o escape (esc) e a pasta de saída (OUT).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const PASTA = path.resolve('videos');
const EXT = /\.(mp4|m4v|webm|mov)$/i;

// sec = número da seção do Cronograma de estudo (usado pela página Planejamento para mostrar o botão do vídeo).
const GRUPOS = [
  { id: 'bd', sec: '1', nome: 'Banco de dados e SQL', itens: [
    ['BD_1', 'BD 1', 'Modelo relacional, MER e normalização (1FN, 2FN e 3FN)'],
    ['BD_2', 'BD 2', 'SQL: DDL, DML, SELECT, GROUP BY, HAVING e NULL'],
    ['BD_3', 'BD 3', 'JOINs: INNER, LEFT, RIGHT e FULL'],
    ['BD_4', 'BD 4', 'Transações, ACID, isolamento, deadlock e índices'] ] },
  { id: 'es', sec: '2', nome: 'Engenharia de software', itens: [
    ['ES_1', 'ES 1', 'Métodos ágeis: Scrum, Kanban e XP'],
    ['ES_2', 'ES 2', 'Requisitos e UML: diagrama de classes'] ] },
  { id: 'tst', sec: '3', nome: 'Testes', itens: [
    ['TST_1', 'TST 1', 'Testes: tipos, pirâmide, TDD, BDD e cobertura'] ] },
  { id: 'dev', sec: '4', nome: 'DevOps', itens: [
    ['DEV_1', 'DEV 1', 'CI/CD: integração, entrega e implantação contínuas'],
    ['DEV_2', 'DEV 2', 'Docker, Kubernetes e observabilidade'] ] },
  { id: 'arq', sec: '5', nome: 'Arquitetura', itens: [
    ['ARQ_1', 'ARQ 1', 'Microsserviços x monolito, SOA e eventos'],
    ['ARQ_2', 'ARQ 2', 'APIs: REST, gRPC, mensageria e API Gateway'],
    ['ARQ_3', 'ARQ 3', 'SOLID e padrões de projeto'] ] },
  { id: 'ia', sec: '6', nome: 'Inteligência artificial', itens: [
    ['IA_1', 'IA 1', 'Machine Learning, IA generativa, LLM, RAG e embeddings'],
    ['IA_2', 'IA 2', 'IA no desenvolvimento: ganhos, riscos e boas práticas'] ] },
  { id: 'dot', sec: '7', nome: '.NET e front-end', itens: [
    ['DOT_1', 'DOT 1', 'C# e .NET: ASP.NET e Entity Framework'],
    ['DOT_2', 'DOT 2', 'TypeScript e front-end: componentes'] ] },
  { id: 'seg', sec: '8', nome: 'Segurança de APIs', itens: [
    ['SEG_1', 'SEG 1', 'Segurança de APIs: OAuth 2.0, JWT e OWASP'] ] },
  { id: 'dad', sec: '9', nome: 'Análise de dados e Python', itens: [
    ['DAD_1', 'DAD 1', 'Análise de dados e Python'] ] },
  { id: 'poo', sec: '10', nome: 'POO, estruturas de dados e algoritmos', itens: [
    ['POO_1', 'POO 1', 'POO, estruturas de dados e complexidade'] ] },
  { id: 'gov', sec: '11', nome: 'Governança, BPMN e LGPD', itens: [
    ['GOV_1', 'GOV 1', 'Governança de TI: COBIT, ITIL e BPMN'],
    ['GOV_2', 'GOV 2', 'LGPD: princípios, bases legais e direitos'] ] },
];

const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function duracao(arquivo) {
  // Só funciona se o ffprobe estiver instalado. Se não estiver, a página simplesmente não mostra a duração.
  try {
    const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', arquivo], { timeout: 8000 }).toString().trim();
    const s = parseFloat(out);
    return Number.isFinite(s) ? Math.round(s / 60) : null;
  } catch { return null; }
}

const CSS = `
:root{--ok:#1f8a4c;--okbg:rgba(31,138,76,.16);--onacc:#fff}
@media(prefers-color-scheme:dark){:root{--ok:#4cc38a;--okbg:rgba(76,195,138,.2);--onacc:#062029}}
[hidden]{display:none!important}
.rs-top{padding:8px 0 6px}
.rs-prog{display:flex;justify-content:space-between;font-size:14px;color:var(--muted);margin:0 0 4px}
.rs-bar{height:8px;background:var(--code);border-radius:5px;overflow:hidden;margin-bottom:8px}.rs-bar i{display:block;height:100%;background:var(--ok);width:0;transition:width .25s}
.rs-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}
.rs-b{font:inherit;font-size:14.5px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;text-decoration:none;display:inline-block}
.rs-b.pri{background:var(--accent);border-color:var(--accent);color:var(--onacc);font-weight:600}
.rs-b.on{border-color:var(--accent);background:var(--soft);font-weight:600}
.rs-b.sm{font-size:13px;padding:6px 10px}
.rs-lb{font-size:13px;color:var(--muted);display:flex;gap:6px;align-items:center}
.rs-sp{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:13px;color:var(--muted)}
.rs-aviso{font-size:13.5px;color:var(--muted);background:var(--soft);border-radius:10px;padding:9px 12px;margin:8px 0}
details.rs-g{background:var(--surface);border:1px solid var(--line);border-radius:12px;margin:10px 0;padding:0 12px}
details.rs-g>summary{cursor:pointer;list-style:none;padding:13px 0;display:flex;gap:10px;align-items:center;font-weight:600}
details.rs-g>summary::-webkit-details-marker{display:none}
details.rs-g>summary:after{content:"▾";margin-left:auto;color:var(--muted)}
details.rs-g[open]>summary{border-bottom:1px solid var(--line)}
.rs-n{flex:none;min-width:28px;height:28px;border-radius:8px;background:var(--soft);color:var(--accent);font-size:13px;display:flex;align-items:center;justify-content:center;padding:0 4px}
.rs-gt{flex:1;min-width:0;line-height:1.3}
.rs-c{font-size:13px;color:var(--muted);font-weight:400;white-space:nowrap}
details.rs-g.full .rs-n{background:var(--okbg);color:var(--ok)}
.rs-v{padding:12px 0;border-top:1px solid var(--line)}
.rs-v:first-of-type{border-top:0}
.rs-v.hl{background:var(--soft);border-radius:10px;padding:12px 10px;margin:4px -10px}
.rs-h{display:flex;gap:10px;align-items:flex-start}
.rs-bd{flex:none;font-size:12px;font-weight:700;color:var(--accent);border:1px solid var(--accent);border-radius:6px;padding:1px 6px;margin-top:2px}
.rs-t{flex:1;min-width:0;font-size:15.5px;line-height:1.35;font-weight:600;overflow-wrap:anywhere}
.rs-m{font-size:12.5px;color:var(--muted);margin-top:2px;font-weight:400}
.rs-v.seen .rs-t{opacity:.55}
.rs-v.seen .rs-bd{color:var(--ok);border-color:var(--ok)}
.rs-a{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
.rs-a label{font-size:14px;color:var(--muted);display:flex;gap:6px;align-items:center;margin-left:auto}
.rs-a input[type=checkbox]{width:20px;height:20px;accent-color:var(--accent)}
.rs-pl{margin-top:10px}
.rs-pl video{width:100%;max-height:72vh;background:#000;border-radius:10px;display:block}
.rs-pr{height:4px;background:var(--code);border-radius:3px;margin-top:8px;overflow:hidden}.rs-pr i{display:block;height:100%;background:var(--accent);width:0}
.rs-falta{padding:10px 0;border-top:1px solid var(--line);font-size:14px;color:var(--muted);display:flex;gap:10px}
.rs-falta:first-of-type{border-top:0}
.rs-vazio{text-align:center;color:var(--muted);padding:28px 8px}
.rs-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:11px 16px;border-radius:10px;font-size:14.5px;opacity:0;pointer-events:none;transition:opacity .2s;z-index:20;max-width:88vw;text-align:center}.rs-toast.on{opacity:1}
`;

const JS = String.raw`
(function(){
'use strict';
var KEY='resumo-v1';
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return [].slice.call((r||document).querySelectorAll(s))}
function load(){var s=null;try{s=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}s=s||{};s.seen=s.seen||{};s.pos=s.pos||{};s.speed=s.speed||1;s.last=s.last||'';return s}
var S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var toastT;function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('on')},2600)}
function fmt(s){s=Math.max(0,Math.floor(s));var m=Math.floor(s/60),x=s%60;return m+':'+(x<10?'0':'')+x}
var cur=null;

function cards(){return $$('.rs-v[data-c]')}
function sync(){
  var tot=0,seen=0;
  cards().forEach(function(v){
    var c=v.dataset.c,sv=!!S.seen[c];tot++;if(sv)seen++;
    v.classList.toggle('seen',sv);
    $('.rs-ck',v).checked=sv;
    var p=S.pos[c],m=$('.rs-m',v);
    var base=v.dataset.meta||'';
    m.textContent=base+(p&&!sv?(base?' · ':'')+'parou em '+fmt(p):'');
  });
  $$('details.rs-g').forEach(function(g){
    var vs=$$('.rs-v[data-c]',g),n=vs.filter(function(v){return S.seen[v.dataset.c]}).length;
    $('.rs-c',g).textContent=n+'/'+vs.length;
    g.classList.toggle('full',vs.length>0&&n===vs.length);
  });
  $('#prog').textContent=seen+' de '+tot+' assistidos';
  $('#progbar').style.width=(tot?Math.round(seen/tot*100):0)+'%';
  filtra();
  var last=S.last&&$('.rs-v[data-c="'+S.last+'"]');
  $('#cont').hidden=!last||!!S.seen[S.last]||!!cur;
  if(last&&!S.seen[S.last])$('#cont').textContent='Continuar: '+last.dataset.nome+(S.pos[S.last]?' ('+fmt(S.pos[S.last])+')':'');
  $$('.rs-vel button').forEach(function(b){b.classList.toggle('on',parseFloat(b.dataset.v)===S.speed)});
}
function filtra(){
  var q=norm(($('#q')||{value:''}).value.trim()),hs=$('#hs').checked;
  $$('details.rs-g').forEach(function(g){
    var any=false;
    $$('.rs-v[data-c],.rs-falta',g).forEach(function(v){
      var ok=(!q||v.dataset.q.indexOf(q)>=0);
      if(hs&&v.dataset.c&&S.seen[v.dataset.c])ok=false;
      if(hs&&!v.dataset.c)ok=false;
      v.style.display=ok?'':'none';if(ok)any=true;
    });
    g.style.display=any||(!q&&!hs)?'':'none';
    if(q&&any)g.open=true;
  });
}
function parar(){
  if(!cur)return;
  var v=cur.el,card=cur.card;
  try{S.pos[card.dataset.c]=S.seen[card.dataset.c]?0:Math.floor(v.currentTime||0);v.pause()}catch(e){}
  save();
  var box=$('.rs-pl',card);if(box)box.innerHTML='';
  var b=$('.rs-play',card);if(b){b.textContent=S.pos[card.dataset.c]>5&&!S.seen[card.dataset.c]?'Continuar':'Assistir'}
  cur=null;sync();
}
function tocar(card,auto){
  if(cur&&cur.card===card)return;
  parar();
  var c=card.dataset.c;
  var box=$('.rs-pl',card);
  var v=document.createElement('video');
  v.controls=true;v.preload='metadata';v.setAttribute('playsinline','');v.src=card.dataset.u;
  box.innerHTML='';box.appendChild(v);
  var pr=document.createElement('div');pr.className='rs-pr';pr.innerHTML='<i></i>';box.appendChild(pr);
  cur={el:v,card:card};S.last=c;save();sync();
  var saved=0;
  v.addEventListener('loadedmetadata',function(){
    var p=S.pos[c]||0;
    if(p>5&&p<v.duration-10&&!S.seen[c]){try{v.currentTime=p}catch(e){}}
    v.playbackRate=S.speed;
  });
  v.addEventListener('ratechange',function(){});
  v.addEventListener('timeupdate',function(){
    if(v.duration){
      $('i',pr).style.width=(v.currentTime/v.duration*100)+'%';
      if(!S.seen[c]&&v.currentTime/v.duration>=0.9){S.seen[c]=1;save();sync();toast('Marcado como assistido')}
    }
    var now=Date.now();if(now-saved>3000){saved=now;if(!S.seen[c]){S.pos[c]=Math.floor(v.currentTime);save()}}
  });
  v.addEventListener('ended',function(){
    S.seen[c]=1;S.pos[c]=0;save();sync();
    var nx=proximo(c);
    if(nx){toast('Pronto. Próximo: '+nx.dataset.nome);}
  });
  v.addEventListener('error',function(){box.innerHTML='<div class="rs-aviso">Não consegui abrir este vídeo. Confira se o arquivo foi enviado no deploy (veja o guia) e se está em MP4.</div>'});
  var b=$('.rs-play',card);if(b)b.textContent='Fechar';
  var pp=v.play();if(pp&&pp.catch)pp.catch(function(){});
  if(!auto)card.scrollIntoView({block:'nearest',behavior:'smooth'});
}
function proximo(depoisDe){
  var all=cards(),i=depoisDe?all.findIndex(function(v){return v.dataset.c===depoisDe}):-1;
  for(var k=i+1;k<all.length;k++){if(!S.seen[all[k].dataset.c])return all[k]}
  for(var j=0;j<=i&&j<all.length;j++){if(!S.seen[all[j].dataset.c])return all[j]}
  return null;
}
function abrir(card){
  var g=card.closest('details');if(g)g.open=true;
  card.classList.add('hl');setTimeout(function(){card.classList.remove('hl')},2500);
  setTimeout(function(){card.scrollIntoView({block:'center',behavior:'smooth'})},60);
}
document.addEventListener('click',function(e){
  var t=e.target.closest('button,a');if(!t)return;
  var card=t.closest('.rs-v');
  if(t.classList.contains('rs-play')){e.preventDefault();if(cur&&cur.card===card)parar();else tocar(card)}
  else if(t.dataset.v&&t.closest('.rs-vel')){
    S.speed=parseFloat(t.dataset.v);save();if(cur)cur.el.playbackRate=S.speed;sync();
  }
  else if(t.id==='cont'){var c=$('.rs-v[data-c="'+S.last+'"]');if(c){abrir(c);tocar(c)}}
  else if(t.id==='prox'){var n=proximo(cur?cur.card.dataset.c:'');if(n){abrir(n);tocar(n)}else toast('Você já assistiu todos')}
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.classList.contains('rs-ck')){var c=t.closest('.rs-v').dataset.c;if(t.checked){S.seen[c]=1;S.pos[c]=0}else{delete S.seen[c]}save();sync()}
  else if(t.id==='hs')filtra();
});
document.addEventListener('input',function(e){if(e.target.id==='q')filtra()});
function hash(){
  var h=decodeURIComponent((location.hash||'').replace('#',''));if(!h)return;
  var c=$('.rs-v[data-c="'+h+'"]');if(c)abrir(c);
}
addEventListener('hashchange',hash);
addEventListener('pagehide',function(){if(cur){try{S.pos[cur.card.dataset.c]=S.seen[cur.card.dataset.c]?0:Math.floor(cur.el.currentTime||0);save()}catch(e){}}});
sync();
if(location.hash)hash();
else{var g=$$('details.rs-g').filter(function(g){return $$('.rs-v[data-c]',g).some(function(v){return !S.seen[v.dataset.c]})})[0];if(g)g.open=true}
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('/sw.js').catch(function(){});
})();
`;

export default function gerarResumos({ head, esc, OUT }) {
  const arquivos = fs.existsSync(PASTA)
    ? fs.readdirSync(PASTA).filter(f => EXT.test(f) && !f.startsWith('.'))
    : [];
  const porCodigo = new Map(arquivos.map(f => [f.replace(EXT, '').toUpperCase(), f]));
  const usados = new Set();
  const lista = [];   // para a página Planejamento
  let total = 0;

  const info = f => {
    const st = fs.statSync(path.join(PASTA, f));
    const min = duracao(path.join(PASTA, f));
    return [min ? `${min} min` : '', `${Math.max(1, Math.round(st.size / 1048576))} MB`].filter(Boolean).join(' · ');
  };

  const card = (cod, nome, titulo, f) => {
    const url = '/videos/' + encodeURIComponent(f);
    const meta = info(f);
    return `<div class="rs-v" id="v-${esc(cod)}" data-c="${esc(cod)}" data-u="${esc(url)}" data-nome="${esc(nome + ' ' + titulo)}" data-meta="${esc(meta)}" data-q="${esc(norm(nome + ' ' + titulo))}">
<div class="rs-h"><span class="rs-bd">${esc(nome)}</span><div class="rs-t">${esc(titulo)}<div class="rs-m">${esc(meta)}</div></div></div>
<div class="rs-pl"></div>
<div class="rs-a"><button class="rs-b pri rs-play" type="button">Assistir</button><a class="rs-b sm" href="${esc(url)}" download>Baixar</a><label><input type="checkbox" class="rs-ck"> Assistido</label></div></div>`;
  };

  const grupos = GRUPOS.map(g => {
    let n = 0;
    const corpo = g.itens.map(([cod, nome, titulo]) => {
      const f = porCodigo.get(cod);
      if (!f) return `<div class="rs-falta" data-q="${esc(norm(nome + ' ' + titulo))}"><b>${esc(nome)}</b><span>${esc(titulo)}: ainda sem vídeo</span></div>`;
      usados.add(f); n++; total++;
      lista.push({ c: cod, n: nome, t: titulo, sec: g.sec, u: '/docs/resumos.html#' + cod });
      return card(cod, nome, titulo, f);
    }).join('');
    return `<details class="rs-g"><summary><span class="rs-n">${esc(g.sec)}</span><span class="rs-gt">${esc(g.nome)}</span><span class="rs-c"></span></summary>${corpo}</details>`;
  }).join('');

  const outros = arquivos.filter(f => !usados.has(f)).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const outrosHtml = outros.length
    ? `<details class="rs-g"><summary><span class="rs-n">?</span><span class="rs-gt">Outros vídeos (renomeie para o código, ex.: BD_1.mp4)</span><span class="rs-c"></span></summary>${outros.map(f => {
      total++;
      const nome = f.replace(EXT, '').replace(/_+/g, ' ').trim();
      return card('X_' + f.replace(EXT, ''), 'Sem código', nome, f);
    }).join('')}</details>`
    : '';

  const vazio = total === 0
    ? `<div class="rs-vazio">Nenhum vídeo encontrado na pasta <code>videos</code>. Coloque os arquivos <code>BD_1.mp4</code>, <code>ES_1.mp4</code> etc. nessa pasta e rode o build de novo.</div>`
    : '';

  const page = `${head('Resumos em vídeo')}<body><style>${CSS}</style>
<div class="bar"><a class="b" href="/docs/">Biblioteca</a><a class="b" href="/">Caderno</a><a class="b" href="/docs/planejamento.html">Planejamento</a><span class="sp">Resumos em vídeo</span></div>
<div class="wrap"><h1 class="t">Resumos em vídeo</h1>
<p class="sub">Vídeos de resumo gerados a partir das suas apostilas. Assista depois de fazer as questões, só do assunto que você errou.</p>
<div class="rs-top"><div class="rs-prog"><span id="prog"></span></div><div class="rs-bar"><i id="progbar"></i></div>
<input id="q" type="search" placeholder="Buscar assunto (ex.: JOIN, SOLID, JWT)" autocomplete="off">
<div class="rs-row"><button id="cont" class="rs-b pri" type="button" hidden></button><button id="prox" class="rs-b" type="button">Próximo não assistido</button><label class="rs-lb"><input id="hs" type="checkbox"> Esconder os assistidos</label></div>
<div class="rs-row rs-sp">Velocidade: <span class="rs-vel">${[1, 1.25, 1.5, 1.75, 2].map(v => `<button class="rs-b sm" type="button" data-v="${v}">${String(v).replace('.', ',')}x</button>`).join(' ')}</span></div></div>
<div class="rs-aviso">São vídeos feitos por IA e podem ter imprecisões. Se o vídeo e a sua apostila divergirem, vale a apostila. Precisam de internet para tocar. Para ver sem internet, use o botão Baixar e salve o arquivo no celular.</div>
${vazio}${grupos}${outrosHtml}</div>
<div id="toast" class="rs-toast" role="status"></div>
<script>${JS}</script></body></html>`;

  fs.writeFileSync(path.join(OUT, 'resumos.html'), page);
  return { url: '/docs/resumos.html', lista };
}
