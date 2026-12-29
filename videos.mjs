// Gera docs/videos.html (página de videoaulas com player dentro do site) a partir de videos.json.
// É chamado pelo build.mjs, que passa o visual e o caminho de saída.
import fs from 'node:fs';
import path from 'node:path';

const TAGS = {
  ok: 'canal confirmado',
  serie: 'mesma série do vídeo confirmado',
  prof: 'professor pelo texto do vídeo',
  conf: 'confira o canal',
};

const CSS = `
.vq{position:sticky;top:49px;z-index:4;background:var(--bg);padding:8px 0 6px}
.vopt{display:flex;gap:14px;align-items:center;font-size:13.5px;color:var(--muted);margin-top:6px;flex-wrap:wrap}
.vopt label{display:flex;gap:6px;align-items:center;cursor:pointer}
details.vg{background:var(--surface);border:1px solid var(--line);border-radius:12px;margin:10px 0;padding:0 12px}
details.vg>summary{cursor:pointer;font-weight:600;padding:12px 0;list-style:none;display:flex;gap:8px;align-items:baseline;justify-content:space-between}
details.vg>summary::-webkit-details-marker{display:none}
details.vg>summary small{font-weight:400;color:var(--muted);font-size:12.5px;white-space:nowrap}
details.vg[open]>summary{border-bottom:1px solid var(--line);margin-bottom:8px}
.vd{color:var(--muted);font-size:13.5px;margin:0 0 8px}
.vc{display:flex;gap:11px;padding:9px 0;border-top:1px solid var(--line)}
.vc:first-of-type{border-top:0}
.vp{position:relative;flex:0 0 132px;aspect-ratio:16/9;background:#10151b;border-radius:8px;overflow:hidden;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#fff}
.vp img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.vp .pl{position:relative;width:34px;height:34px;border-radius:50%;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;font-size:15px;padding-left:2px}
.vp .pt{position:absolute;left:6px;bottom:5px;font-size:11px;background:rgba(0,0,0,.65);padding:1px 6px;border-radius:4px}
.vp iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.vi{flex:1;min-width:0}
.vi b{display:block;font-size:15px;line-height:1.3}
.vi small.m{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}
.vi p{margin:5px 0 0;font-size:13.5px;color:var(--muted)}
.va{display:flex;gap:14px;align-items:center;margin-top:7px;font-size:13.5px;flex-wrap:wrap}
.va label{display:flex;gap:5px;align-items:center;cursor:pointer;color:var(--muted)}
.vc.on{flex-direction:column}.vc.on .vp{flex:none;width:100%}
.vc.seen .vi b{opacity:.55}
.vl{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}
.vl a{font-size:13px;border:1px solid var(--line);border-radius:999px;padding:5px 11px;text-decoration:none;color:var(--ink);background:var(--bg)}
.vl h3{width:100%;margin:6px 0 0;font-size:12.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);font-weight:600}
.vn{font-size:13px;color:var(--muted);background:var(--soft);border-radius:10px;padding:9px 12px;margin:8px 0}
`;

const JS = String.raw`
(function(){
var K='vid-seen',seen={};try{seen=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}
var cards=[].slice.call(document.querySelectorAll('.vc')),groups=[].slice.call(document.querySelectorAll('details.vg'));
var q=document.getElementById('q'),hide=document.getElementById('hs'),playing=null;
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function save(){try{localStorage.setItem(K,JSON.stringify(seen))}catch(e){}}
function count(){groups.forEach(function(g){var c=[].slice.call(g.querySelectorAll('.vc')),n=c.filter(function(x){return seen[x.dataset.key]}).length;g.querySelector('.cnt').textContent=n+' de '+c.length+' vistos'})}
function stop(c){if(!c)return;var p=c.querySelector('.vp');if(p&&p.dataset.orig){p.innerHTML=p.dataset.orig;delete p.dataset.orig}c.classList.remove('on')}
function play(c){
  var p=c.querySelector('.vp');if(p.dataset.orig)return;
  stop(playing);playing=c;
  p.dataset.orig=p.innerHTML;
  var base='https://www.youtube-nocookie.com/embed/';
  var src=c.dataset.k==='playlist'?base+'videoseries?list='+c.dataset.id+'&autoplay=1&rel=0&playsinline=1':base+c.dataset.id+'?autoplay=1&rel=0&playsinline=1';
  var f=document.createElement('iframe');f.src=src;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.title='Videoaula';
  p.innerHTML='';p.appendChild(f);c.classList.add('on');
  setTimeout(function(){c.scrollIntoView({block:'nearest',behavior:'smooth'})},50);
}
cards.forEach(function(c){
  var p=c.querySelector('.vp');
  p.addEventListener('click',function(e){if(!c.classList.contains('on'))play(c)});
  p.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&!c.classList.contains('on')){e.preventDefault();play(c)}});
  var cb=c.querySelector('.vs');cb.checked=!!seen[c.dataset.key];c.classList.toggle('seen',cb.checked);
  cb.addEventListener('change',function(){if(cb.checked)seen[c.dataset.key]=1;else delete seen[c.dataset.key];c.classList.toggle('seen',cb.checked);save();count();filter()});
});
function filter(){
  var t=norm(q.value.trim()),h=hide.checked;
  groups.forEach(function(g){
    var any=false,gm=t&&norm(g.dataset.t).indexOf(t)>=0;
    [].forEach.call(g.querySelectorAll('.vc'),function(c){
      var ok=(!t||gm||c.dataset.q.indexOf(t)>=0)&&!(h&&seen[c.dataset.key]);
      c.style.display=ok?'':'none';if(ok)any=true;
    });
    [].forEach.call(g.querySelectorAll('.vl'),function(l){
      var ok=!t||gm||norm(l.textContent).indexOf(t)>=0;
      l.style.display=ok?'':'none';if(t&&ok)any=true;
    });
    g.style.display=((!t&&!h)||any)?'':'none';
    if(t&&any)g.open=true;
  });
}
q.addEventListener('input',filter);hide.addEventListener('change',filter);
count();
if(location.hash){var g=document.querySelector(location.hash);if(g&&g.tagName==='DETAILS')g.open=true}
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('/sw.js').catch(function(){});
})();
`;

export default function gerarVideos({ head, esc, OUT }) {
  const data = JSON.parse(fs.readFileSync(new URL('./videos.json', import.meta.url), 'utf8'));
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let total = 0;

  const html = data.groups.map(g => {
    const vids = g.items.filter(i => i.k === 'video' || i.k === 'playlist');
    const searches = g.items.filter(i => i.k === 'search');
    const chans = g.items.filter(i => i.k === 'channel');
    total += vids.length;

    const cards = vids.map(i => {
      const meta = [i.ch, TAGS[i.tag]].filter(Boolean).join(' · ');
      const q = norm([i.t, i.ch, i.note, g.title].join(' '));
      const thumb = i.k === 'video'
        ? `<img loading="lazy" alt="" src="https://i.ytimg.com/vi/${esc(i.id)}/mqdefault.jpg">`
        : '';
      const kind = i.k === 'playlist' ? '<span class="pt">Playlist</span>' : '';
      return `<div class="vc" data-k="${i.k}" data-id="${esc(i.id)}" data-key="${i.k[0]}:${esc(i.id)}" data-q="${esc(q)}">
<div class="vp" role="button" tabindex="0" aria-label="Tocar: ${esc(i.t)}">${thumb}<span class="pl">&#9654;</span>${kind}</div>
<div class="vi"><b>${esc(i.t)}</b>${meta ? `<small class="m">${esc(meta)}</small>` : ''}${i.note ? `<p>${esc(i.note)}</p>` : ''}
<div class="va"><a href="${esc(i.u)}" target="_blank" rel="noopener">Abrir no YouTube</a><label><input type="checkbox" class="vs"> Visto</label></div></div></div>`;
    }).join('');

    const chanHtml = chans.length ? `<div class="vl"><h3>Canais</h3>${chans.map(c => `<a href="${esc(c.u)}" target="_blank" rel="noopener">${esc(c.t)}</a>`).join('')}</div>` : '';
    const searchHtml = searches.length ? `<div class="vl"><h3>Busca pronta no YouTube (sem vídeo escolhido)</h3>${searches.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join('')}</div>` : '';

    return `<details class="vg" id="g${g.id}" data-t="${esc(g.title)}"><summary><span>${esc(g.title)}</span><small class="cnt"></small></summary>${g.desc ? `<p class="vd">${esc(g.desc)}</p>` : ''}${cards}${chanHtml}${searchHtml}</details>`;
  }).join('');

  const page = `${head('Videoaulas')}<body><style>${CSS}</style>
<div class="bar"><a class="b" href="/docs/">Biblioteca</a><a class="b" href="/">Caderno</a><a class="b" href="/docs/planejamento.html">Planejamento</a><a class="b" href="/docs/resumos.html">Resumos</a><span class="sp">Videoaulas</span></div>
<div class="wrap"><h1 class="t">Videoaulas</h1><p class="sub">${total} vídeos e playlists, todos gratuitos. Toque na miniatura para assistir aqui mesmo.</p>
<div class="vn">Precisa de internet para o vídeo tocar. Se aparecer "vídeo indisponível", o dono não deixa tocar fora do YouTube: use o link Abrir no YouTube. Escolhi pelo título, canal e descrição, sem assistir inteiro. Vídeo antigo de lei pode estar desatualizado, confie na sua apostila.</div>
<div class="vq"><input id="q" type="search" placeholder="Buscar assunto, professor ou canal" autocomplete="off">
<div class="vopt"><label><input id="hs" type="checkbox"> Esconder os já vistos</label></div></div>
${html}</div>
<script>${JS}</script></body></html>`;

  fs.writeFileSync(path.join(OUT, 'videos.html'), page);
  return '/docs/videos.html';
}
