// Gera a biblioteca de documentos (pasta docs/) a partir das suas notas .md do Obsidian.
// Uso:  node build.mjs            (usa ~/Documents/pessoal/Concurso)
//       node build.mjs /outro/caminho
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { marked } from 'marked';

const SRC = path.resolve(process.argv[2] || path.join(os.homedir(), 'Documents/pessoal/Concurso'));
const OUT = path.resolve('docs');

// Arquivos que NAO entram na biblioteca (use para planilhas de questoes, rascunhos etc.)
const EXCLUDE = [/quest(õ|o)es geradas/i];
// Nome bonito e ordem dos grupos. Pastas nao listadas aparecem depois, em ordem alfabetica.
const GROUPS = { '': 'Matérias', sarah: 'Rede SARAH', dpdf: 'DPDF', sesdf: 'SES-DF', bacen: 'BACEN', bb: 'Banco do Brasil' };
const ORDER = ['sarah', 'dpdf', 'sesdf', 'bacen', 'bb', ''];

const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = s => strip(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 1) Descobrir os arquivos
function walk(dir, rel = '') {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out = out.concat(walk(p, path.join(rel, e.name)));
    else if (e.name.toLowerCase().endsWith('.md') && !EXCLUDE.some(r => r.test(e.name))) out.push({ file: p, rel: path.join(rel, e.name) });
  }
  return out;
}
if (!fs.existsSync(SRC)) { console.error('Pasta nao encontrada: ' + SRC); process.exit(1); }
const docs = walk(SRC).map(f => {
  const parts = f.rel.split(path.sep);
  const name = parts.pop().replace(/\.md$/i, '');
  const folder = parts[0] || '';
  return { ...f, name, folder, slug: slug([...parts, name].join('-')) || 'doc', md: fs.readFileSync(f.file, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '') };
});
const taken = new Set();
for (const d of docs) { let s = d.slug, n = 2; while (taken.has(s)) s = d.slug + '-' + n++; d.slug = s; taken.add(s); d.url = `/docs/${s}.html`; }
const byName = new Map(docs.map(d => [strip(d.name).toLowerCase(), d]));

// 2) Markdown -> HTML (com [[links]] do Obsidian, ids nos titulos e tabelas roláveis)
marked.use({
  gfm: true,
  extensions: [{
    name: 'wikilink', level: 'inline',
    start: src => src.search(/!?\[\[/),
    tokenizer(src) {
      const m = /^(!?)\[\[([^\]|#]+)(?:#([^\]|]*))?(?:\|([^\]]*))?\]\]/.exec(src);
      return m ? { type: 'wikilink', raw: m[0], embed: !!m[1], target: m[2].trim(), text: (m[4] || m[3] || m[2]).trim() } : undefined;
    },
    renderer(t) {
      if (t.embed) return '<em>(imagem ou anexo omitido)</em>';
      const d = byName.get(strip(t.target).toLowerCase());
      return d ? `<a href="${d.url}">${esc(t.text)}</a>` : esc(t.text);
    }
  }],
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      const id = slug(text.replace(/<[^>]+>/g, '')) || 'secao';
      current.toc.push({ depth, id, text: text.replace(/<[^>]+>/g, '') });
      return `<h${depth} id="${id}">${text}</h${depth}>\n`;
    }
  }
});
let current;
function render(d) {
  current = { toc: [] };
  let html = marked.parse(d.md);
  html = html.replace(/<table>/g, '<div class="tw"><table>').replace(/<\/table>/g, '</table></div>');
  html = html.replace(/<blockquote>\s*<p>\[!(\w+)\][+-]?([^\n<]*)/g, (_, k, t) => `<blockquote class="callout"><p><strong>${t.trim() || k}</strong>`);
  const h1 = /<h1[^>]*>(.*?)<\/h1>/.exec(html);
  d.title = h1 ? h1[1].replace(/<[^>]+>/g, '') : d.name;
  d.toc = current.toc.filter(x => x.depth === 2 || x.depth === 3);
  d.html = html;
  d.text = html.replace(/<pre[\s\S]*?<\/pre>/g, m => m.replace(/<[^>]+>/g, '')).replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  d.min = Math.max(1, Math.round(d.text.split(' ').length / 200));
}
docs.forEach(render);

// 3) Ordem e grupos
const groupKey = f => (f in GROUPS ? f : f.toLowerCase());
const groups = [...new Set(docs.map(d => groupKey(d.folder)))].sort((a, b) => {
  const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
});
const gname = k => GROUPS[k] ?? k;
const ordered = [];
for (const g of groups) ordered.push(...docs.filter(d => groupKey(d.folder) === g).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true })));

// 4) Visual compartilhado
const CSS = `
:root{--bg:#f6f7f9;--surface:#fff;--ink:#1b2430;--muted:#5b6675;--line:#dfe3e9;--accent:#0b6b82;--soft:#e3f1f5;--code:#eef1f4;--fs:18px}
@media(prefers-color-scheme:dark){:root{--bg:#12161b;--surface:#1a2027;--ink:#e6eaf0;--muted:#9aa6b4;--line:#2b343e;--accent:#58b6cf;--soft:#173038;--code:#222a33}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--accent)}
.bar{position:sticky;top:0;z-index:5;background:var(--surface);border-bottom:1px solid var(--line);display:flex;gap:6px;align-items:center;padding:8px 12px}
.bar a.b,.bar button{font:inherit;font-size:14px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 10px;text-decoration:none;cursor:pointer}
.bar .sp{flex:1;font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wrap{max-width:760px;margin:0 auto;padding:16px 14px 60px}
h1.t{font-size:24px;margin:8px 0 4px}p.sub{color:var(--muted);margin:0 0 14px;font-size:14px}
article{font-size:var(--fs);line-height:1.65;overflow-wrap:anywhere}
article h1{font-size:1.5em;line-height:1.25;margin:1.2em 0 .5em}article h2{font-size:1.28em;margin:1.8em 0 .5em;padding-top:.4em;border-top:1px solid var(--line)}
article h3{font-size:1.1em;margin:1.4em 0 .4em}article h4{font-size:1em;margin:1.2em 0 .3em}
article p,article li{text-wrap:pretty}article img{max-width:100%}
article code{font:.86em ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--code);padding:.1em .35em;border-radius:4px}
article pre{background:var(--code);border-radius:8px;padding:12px 14px;overflow-x:auto;line-height:1.5}
article pre code{background:none;padding:0;font-size:.82em;white-space:pre}
article blockquote{margin:1em 0;padding:.2em 1em;border-left:4px solid var(--accent);background:var(--soft);border-radius:0 8px 8px 0}
.tw{overflow-x:auto;margin:1em 0}table{border-collapse:collapse;font-size:.88em;min-width:100%}
th,td{border:1px solid var(--line);padding:6px 9px;text-align:left;vertical-align:top}th{background:var(--code)}
details.toc{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:10px 0 6px}
details.toc summary{cursor:pointer;font-weight:600;font-size:15px}details.toc ol{margin:8px 0 2px;padding-left:0;list-style:none;font-size:15px}
details.toc li.l3{padding-left:16px;font-size:14px}details.toc li{padding:3px 0}
.sbar{position:sticky;top:49px;z-index:4;display:none;gap:6px;align-items:center;background:var(--surface);border-bottom:1px solid var(--line);padding:8px 12px}
.sbar.on{display:flex}.sbar input{flex:1;min-width:0;font:inherit;font-size:16px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
.sbar button{font:inherit;font-size:16px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 11px;cursor:pointer}
.sbar .n{font-size:13px;color:var(--muted);min-width:42px;text-align:center;white-space:nowrap}
mark.f{background:#ffe38a;color:#000;border-radius:2px}mark.f.cur{background:#ff9f43;outline:2px solid #ff9f43}
@media(max-width:480px){.bar .sp{font-size:0}}
.pn{display:flex;gap:10px;justify-content:space-between;margin-top:34px;font-size:15px}.pn a{flex:1;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:10px 12px;text-decoration:none}
.pn span{display:block;font-size:12px;color:var(--muted)}
input[type=search]{width:100%;font:inherit;padding:11px 14px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink)}
.g{margin:22px 0 6px;font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
.li{display:block;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:11px 14px;margin:7px 0;text-decoration:none;color:var(--ink)}
.li small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}.li mark,.sn mark{background:#ffe38a;color:#000;border-radius:2px}
.sn{font-size:14px;color:var(--muted);margin-top:4px}
.cont{display:block;background:var(--soft);border:1px solid var(--accent);border-radius:10px;padding:11px 14px;margin:12px 0;text-decoration:none;color:var(--ink)}
`;
const SWREG = `if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('/sw.js').catch(function(){});`;
const head = (title) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#0b6b82"><link rel="manifest" href="/manifest.webmanifest"><title>${esc(title)}</title><style>${CSS}</style></head>`;

// 5) Paginas dos documentos
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
ordered.forEach((d, i) => {
  const same = ordered.filter(x => groupKey(x.folder) === groupKey(d.folder));
  const k = same.indexOf(d), prev = same[k - 1], next = same[k + 1];
  const toc = d.toc.length ? `<details class="toc"><summary>Sumário (${d.toc.length})</summary><ol>${d.toc.map(t => `<li class="l${t.depth}"><a href="#${t.id}">${t.text}</a></li>`).join('')}</ol></details>` : '';
  const page = `${head(d.title)}<body>
<div class="bar"><a class="b" href="/docs/">Biblioteca</a><a class="b" href="/">Caderno</a><span class="sp">${esc(d.title)}</span><button id="sb" aria-label="Buscar neste documento">Buscar</button><button id="am" aria-label="Diminuir letra">A-</button><button id="ap" aria-label="Aumentar letra">A+</button></div>
<div class="sbar" id="sbar"><input id="si" type="search" placeholder="Buscar neste documento" autocomplete="off"><span class="n" id="sn">0/0</span><button id="sp" aria-label="Anterior">&#8249;</button><button id="sx" aria-label="Próximo">&#8250;</button><button id="sc" aria-label="Fechar">&#215;</button></div>
<div class="wrap">${toc}<article id="art">${d.html}</article>
<div class="pn">${prev ? `<a href="${prev.url}"><span>Anterior</span>${esc(prev.title)}</a>` : '<i></i>'}${next ? `<a href="${next.url}" style="text-align:right"><span>Próximo</span>${esc(next.title)}</a>` : '<i></i>'}</div></div>
<script>
(function(){var K='bib-fs',P='bib-pos:${d.slug}',fs=parseInt(localStorage.getItem(K)||'18',10),r=document.documentElement;
function set(n){fs=Math.min(26,Math.max(14,n));r.style.setProperty('--fs',fs+'px');try{localStorage.setItem(K,fs)}catch(e){}}
set(fs);document.getElementById('am').onclick=function(){set(fs-1)};document.getElementById('ap').onclick=function(){set(fs+1)};
try{localStorage.setItem('bib-last',JSON.stringify({u:'${d.url}',t:${JSON.stringify(d.title)}}));var y=parseInt(localStorage.getItem(P)||'0',10);if(y&&!location.hash)setTimeout(function(){scrollTo(0,y)},50)}catch(e){}
var tm;addEventListener('scroll',function(){clearTimeout(tm);tm=setTimeout(function(){try{localStorage.setItem(P,Math.round(scrollY))}catch(e){}},300)});
document.querySelectorAll('details.toc a').forEach(function(a){a.addEventListener('click',function(){document.querySelector('details.toc').open=false})});
// busca dentro do documento (o app instalado na tela inicial não tem Ctrl+F)
var art=document.getElementById('art'),bar=document.getElementById('sbar'),si=document.getElementById('si'),sn=document.getElementById('sn'),hits=[],cur=-1,t2;
function nz(c){return c.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase()}
function clear(){art.querySelectorAll('mark.f').forEach(function(m){var p=m.parentNode;p.replaceChild(document.createTextNode(m.textContent),m);p.normalize()});hits=[];cur=-1}
function show(i){if(!hits.length){sn.textContent='0/0';return}if(cur>=0)hits[cur].classList.remove('cur');cur=(i+hits.length)%hits.length;hits[cur].classList.add('cur');sn.textContent=(cur+1)+'/'+hits.length;var r=hits[cur].getBoundingClientRect();scrollTo(0,scrollY+r.top-window.innerHeight/3)}
function find(){clear();var q=si.value.trim();if(q.length<2){sn.textContent='0/0';return}var nq=nz(q),w=document.createTreeWalker(art,NodeFilter.SHOW_TEXT),nodes=[],n;while(n=w.nextNode())nodes.push(n);
nodes.forEach(function(node){var txt=node.nodeValue,map=[],ns='';for(var i=0;i<txt.length;i++){var c=nz(txt[i]);for(var j=0;j<c.length;j++){ns+=c[j];map.push(i)}}
var pos=[],k=-1;while((k=ns.indexOf(nq,k+1))>=0)pos.push(k);if(!pos.length)return;
var frag=document.createDocumentFragment(),last=0;pos.forEach(function(s){var a=map[s],b=map[s+nq.length-1]+1;if(a<last)return;frag.appendChild(document.createTextNode(txt.slice(last,a)));var m=document.createElement('mark');m.className='f';m.textContent=txt.slice(a,b);frag.appendChild(m);hits.push(m);last=b});
frag.appendChild(document.createTextNode(txt.slice(last)));node.parentNode.replaceChild(frag,node)});show(0)}
function open(){bar.classList.add('on');si.focus();si.select()}
function close(){bar.classList.remove('on');clear();si.value='';sn.textContent='0/0'}
document.getElementById('sb').onclick=function(){bar.classList.contains('on')?close():open()};
document.getElementById('sc').onclick=close;
document.getElementById('sx').onclick=function(){show(cur+1)};document.getElementById('sp').onclick=function(){show(cur-1)};
si.addEventListener('input',function(){clearTimeout(t2);t2=setTimeout(find,250)});
si.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();show(e.shiftKey?cur-1:cur+1)}else if(e.key==='Escape')close()});
${SWREG}})();
</script></body></html>`;
  fs.writeFileSync(path.join(OUT, d.slug + '.html'), page);
});

// 6) Indice com busca
const list = groups.map(g => `<h2 class="g">${esc(gname(g))}</h2>` + ordered.filter(d => groupKey(d.folder) === g).map(d => `<a class="li" href="${d.url}">${esc(d.title)}<small>${d.min} min de leitura</small></a>`).join('')).join('');
const index = `${head('Documentos para estudar')}<body>
<div class="bar"><a class="b" href="/">Caderno de questões</a><a class="b" href="/docs/videos.html">Videoaulas</a><a class="b" href="/docs/planejamento.html">Planejamento</a><a class="b" href="/docs/resumos.html">Resumos</a><span class="sp">Documentos para estudar</span></div>
<div class="wrap"><h1 class="t">Documentos para estudar</h1><p class="sub">${ordered.length} documentos. Funciona sem internet depois de aberto uma vez.</p>
<div id="cont"></div><input id="q" type="search" placeholder="Buscar em todos os documentos" autocomplete="off">
<div id="res"></div><div id="all">${list}</div></div>
<script>
(function(){var all=document.getElementById('all'),res=document.getElementById('res'),q=document.getElementById('q'),data=null,loading=false;
try{var l=JSON.parse(localStorage.getItem('bib-last')||'null');if(l)document.getElementById('cont').innerHTML='<a class="cont" href="'+l.u+'"><small>Continuar de onde parou</small><br><strong>'+l.t.replace(/</g,'&lt;')+'</strong></a>'}catch(e){}
function norm(s){return s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase()}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function run(){var t=q.value.trim();if(t.length<3){res.innerHTML='';all.style.display='';return}
all.style.display='none';if(!data){res.innerHTML='<p class="sub">Carregando a busca...</p>';if(!loading){loading=true;fetch('/docs/busca.json').then(function(r){return r.json()}).then(function(d){data=d;run()}).catch(function(){res.innerHTML='<p class="sub">A busca precisa ter sido aberta uma vez com internet.</p>';loading=false})}return}
var n=norm(t),out=[];data.forEach(function(d){var x=norm(d.x),pos=[],i=-1;while(pos.length<3&&(i=x.indexOf(n,i+1))>=0)pos.push(i);var inTitle=norm(d.t).indexOf(n)>=0;if(!pos.length&&!inTitle)return;
var sn=pos.map(function(p){var a=Math.max(0,p-60),b=Math.min(d.x.length,p+n.length+80);return (a?'... ':'')+esc(d.x.slice(a,p))+'<mark>'+esc(d.x.slice(p,p+n.length))+'</mark>'+esc(d.x.slice(p+n.length,b))+(b<d.x.length?' ...':'')});out.push({d:d,s:sn,k:(inTitle?1000:0)+pos.length})});
out.sort(function(a,b){return b.k-a.k});
res.innerHTML=out.length?out.slice(0,40).map(function(o){return '<a class="li" href="'+o.d.u+'">'+esc(o.d.t)+'<small>'+esc(o.d.g)+'</small>'+o.s.map(function(s){return '<div class="sn">'+s+'</div>'}).join('')+'</a>'}).join(''):'<p class="sub">Nada encontrado.</p>'}
q.addEventListener('input',run);${SWREG}})();
</script></body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), index);
fs.writeFileSync(path.join(OUT, 'busca.json'), JSON.stringify(ordered.map(d => ({ u: d.url, t: d.title, g: gname(groupKey(d.folder)), x: d.text }))));
const { default: gerarVideos } = await import('./videos.mjs');
const urlVideos = gerarVideos({ head, esc, OUT });
const { default: gerarResumos } = await import('./resumos.mjs');
const resumos = gerarResumos({ head, esc, OUT });
const { default: gerarPlanejamento } = await import('./planejamento.mjs');
const urlPlano = gerarPlanejamento({ head, esc, OUT, SRC, docs: ordered, resumos: resumos.lista });
fs.writeFileSync(path.join(OUT, 'lista.json'), JSON.stringify(['/docs/', '/docs/busca.json', urlVideos, urlPlano, resumos.url, ...ordered.map(d => d.url)]));

console.log(`${ordered.length} documentos gerados em ${OUT}`);
for (const g of groups) console.log(`  ${gname(g)}: ${ordered.filter(d => groupKey(d.folder) === g).map(d => d.name).join(', ')}`);
