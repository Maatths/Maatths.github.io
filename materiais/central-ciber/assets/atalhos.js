/* Central de Segurança Cibernética: atalhos de teclado com ajuda (tecla ?). Arquivo independente: só precisa de uma tag <script>. */
(function () {
  'use strict';
  var AQUI = document.currentScript.src, CHAVE = 'centralCiber.atalhos';
  var CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches, SUAVE = CALMO ? 'auto' : 'smooth';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function visivel(el) { return !!el && el.getClientRects().length > 0; }

  /* ---------- ações ---------- */
  function clicar(s) { return function () { var b = $(s); if (!b || b.disabled) return false; b.click(); }; }
  function focar(s) { return function () { var b = $(s); if (!visivel(b)) return false; b.scrollIntoView({ behavior: SUAVE, block: 'center' }); b.focus({ preventScroll: true }); }; }
  function topo() { scrollTo({ top: 0, behavior: SUAVE }); }
  function secao(d) { return function () {
    var h = $(FIXO) ? $(FIXO).offsetHeight : 0;
    var l = $$(SECOES).filter(function (s) { return visivel(s) && s.offsetHeight > 60; }).map(function (s) { return s.getBoundingClientRect().top - h - 12; }).sort(function (a, b) { return a - b; });
    var y = d > 0 ? l.filter(function (v) { return v > 24; })[0] : l.filter(function (v) { return v < -24; }).pop();
    scrollTo({ top: y !== undefined ? scrollY + y : d > 0 ? document.documentElement.scrollHeight : 0, behavior: SUAVE }); }; }

  /* ---------- páginas da Central ---------- */
  var RAIZ = new URL('../', AQUI).href;
  var PAGINAS = [['', 'Início'], ['governar/', 'Governar'], ['identificar/', 'Identificar'], ['proteger/', 'Proteger'], ['detectar/', 'Detectar'], ['responder/', 'Responder'], ['recuperar/', 'Recuperar'], ['docs/', 'Documentação'], ['carrossel/', 'Carrossel']];
  var ATUAL = location.href.replace(/[?#].*$/, '').replace(/index\.html$/, '').slice(RAIZ.length);
  var ARQ = location.protocol === 'file:' ? 'index.html' : '';
  function ir(u) { return function () { location.href = RAIZ + u + ARQ; }; }
  function vizinha(d) { return function () { var i = PAGINAS.findIndex(function (p) { return p[0] === ATUAL; }) + d; if (!PAGINAS[i]) return false; ir(PAGINAS[i][0])(); }; }
  var CARROSSEL = ATUAL === 'carrossel/', GOVERNAR = ATUAL === 'governar/';
  var FIXO = '.topbar', SECOES = 'main section, body > section, .wrap > section', JANELAS = '.gaveta', MOVER = !CARROSSEL, IR_TITULO = 'Ir para outra página';
  var PROPRIAS = [];
  if (GOVERNAR) PROPRIAS.push([['0', '4'], 'Responder à pergunta, de 0 a 4'], [['↑', '↓'], 'Pergunta anterior ou próxima']);
  function buscar() {                                      // abre antes a aba em que a busca está
    var s = $('#busca').closest('section[hidden]'), aba = s && $('.abas [data-aba="' + s.id + '"]'); if (aba) aba.click();
    return focar('#busca')();
  }
  if ($('#busca')) PROPRIAS.push([['B', '/'], 'Ir para a busca', buscar]);
  if (CARROSSEL) PROPRIAS.push([['←', '→'], 'Slide anterior ou próximo'], [['Espaço'], 'Próximo slide'], [['Home', 'End'], 'Primeiro ou último slide'], [['P'], 'Avançar sozinho ou pausar'], [['F'], 'Entrar ou sair da tela cheia']);
  /* No Governar, 0 a 4 respondem ao questionário; lá essas páginas abrem por [ e ] ou clicando na linha. */
  var IR = CARROSSEL ? [] : PAGINAS.map(function (p, i) { return [GOVERNAR && i < 4 ? [] : [String(i + 1)], p[1], ir(p[0])]; })
    .concat([[['['], 'Página anterior', vizinha(-1)], [[']'], 'Próxima página', vizinha(1)]]);
  var BOTAO = CARROSSEL
    ? { classe: 'btn', css: '', por: function (b) { $('.tools').prepend(b); } }
    : { classe: 'atj-topo', css: '.topbar nav{align-items:center}.atj-topo{font:inherit;color:var(--text);background:var(--card2);border:1px solid var(--border);border-radius:8px;padding:5px 10px;cursor:pointer}.atj-topo:hover{border-color:var(--accent)}@media(max-width:640px){.topbar nav{flex:none}.atj-topo{padding:7px 11px}}',
        por: function (b) { var n = $('.topbar nav'); n.insertBefore(b, n.lastElementChild); } };

  /* ---------- grupos e mapa. [teclas, descrição, ação]; sem ação = a própria página já trata a tecla ---------- */
  var GRUPOS = [];
  if (PROPRIAS.length) GRUPOS.push(['Nesta página', PROPRIAS]);
  if (MOVER) GRUPOS.push(['Mover-se na página', [[['J'], 'Próxima seção', secao(1)], [['K'], 'Seção anterior', secao(-1)], [['T'], 'Voltar ao topo', topo]]]);
  if (IR.length) GRUPOS.push([IR_TITULO, IR]);
  GRUPOS.push(['Geral', [[['?', 'H'], 'Abrir ou fechar esta ajuda', function () { ajuda(); }], [['Esc'], 'Fechar a janela aberta']]]);
  var MAPA = {};
  GRUPOS.forEach(function (g) { g[1].forEach(function (a) { a[0].forEach(function (t) { MAPA[t.toLowerCase()] = MAPA[t.toLowerCase()] || a; }); }); });

  /* ---------- aparência ---------- */
  var css = document.createElement('style');
  css.textContent = ':root{--at-c:#38bdf8;--at-f:#0b111c;--at-l:#1f2a3d;--at-t:#e6e9ef;--at-m:#9aa3b8}' +
    '.atj{color:var(--at-t);background:var(--at-f);border:1px solid var(--at-l);border-radius:16px;padding:0;margin:auto;width:min(820px,calc(100vw - 24px));max-width:none;max-height:min(86vh,740px);overflow:hidden;font:15px/1.5 "Segoe UI",system-ui,sans-serif;text-align:left}' +
    '.atj[open]{display:flex;flex-direction:column;animation:atj .22s ease-out}.atj::backdrop{background:rgba(2,4,8,.7);backdrop-filter:blur(3px)}' +
    '@keyframes atj{from{opacity:0;transform:translateY(12px)}}' +
    '.atj *{box-sizing:border-box;letter-spacing:normal;text-transform:none}' +
    '.atj-c{display:flex;gap:14px;align-items:flex-start;padding:18px 20px 14px;border-bottom:1px solid var(--at-l)}.atj-c div{flex:1}' +
    '.atj h2{font:700 20px/1.3 "Segoe UI",system-ui,sans-serif;margin:0;color:var(--at-t)}.atj p{margin:4px 0 0;color:var(--at-m);font-size:14px}' +
    '.atj-x{flex:none;width:36px;height:36px;border-radius:9px;border:1px solid var(--at-l);background:none;color:inherit;font-size:14px;cursor:pointer}' +
    '.atj-b{overflow-y:auto;padding:16px 20px 6px;columns:2;column-gap:26px;scrollbar-width:thin;scrollbar-color:var(--at-l) transparent}' +
    '.atj section{break-inside:avoid;margin:0 0 16px;padding:0}.atj h3{font:600 13px/1.4 "Segoe UI",system-ui,sans-serif;color:var(--at-m);margin:0 0 6px}' +
    '.atj-i{display:grid;grid-template-columns:78px 1fr;gap:12px;align-items:center;width:100%;text-align:left;background:none;border:0;border-radius:9px;padding:5px 6px;color:inherit;font:14px/1.4 "Segoe UI",system-ui,sans-serif;cursor:pointer}' +
    '.atj-i:hover{background:color-mix(in srgb,var(--at-c) 10%,transparent)}.atj-i.lido{background:color-mix(in srgb,var(--at-c) 26%,transparent)}.atj-i.lido kbd{transform:translateY(2px);border-bottom-width:1px}' +
    '.atj-i span:first-child{display:flex;gap:4px;justify-content:flex-end}' +
    '.atj kbd,.atj-t kbd{display:inline-grid;place-items:center;min-width:28px;height:28px;padding:0 7px;font:700 12px ui-monospace,"Cascadia Code",Consolas,monospace;color:var(--at-t);background:color-mix(in srgb,var(--at-c) 12%,var(--at-f));border:1px solid color-mix(in srgb,var(--at-c) 45%,var(--at-l));border-bottom-width:3px;border-radius:7px;transition:transform .1s}' +
    '.atj-r{border-top:1px solid var(--at-l);padding:12px 20px;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;justify-content:space-between;font-size:14px;color:var(--at-m)}' +
    '.atj-r label{display:inline-flex;gap:8px;align-items:center;cursor:pointer;color:var(--at-t)}.atj-r input{accent-color:var(--at-c);width:17px;height:17px;margin:0}' +
    '.atj :focus-visible,.atj-bt:focus-visible{outline:2px solid var(--at-c);outline-offset:2px}' +
    '.atj-bt{white-space:nowrap}.atj-bt i{font-style:normal}' +
    '.atj-t{position:fixed;left:16px;bottom:16px;z-index:60;display:flex;gap:10px;align-items:center;max-width:calc(100vw - 32px);padding:8px 14px 8px 8px;border-radius:11px;background:var(--at-f);border:1px solid var(--at-c);color:var(--at-t);font:14px/1.4 "Segoe UI",system-ui,sans-serif;opacity:0;transform:translateY(10px);transition:opacity .18s,transform .18s;pointer-events:none}.atj-t.on{opacity:1;transform:none}' +
    '@media(max-width:640px){.atj-b{columns:1}.atj-bt .atj-n{display:none}}' +
    '@media print{.atj,.atj-t,.atj-bt{display:none!important}}' +
    '@media(prefers-reduced-motion:reduce){.atj[open]{animation:none}.atj-t,.atj kbd{transition:none}}' + BOTAO.css;
  document.head.appendChild(css);

  /* ---------- ajuda ---------- */
  var ligados = true, janela = null;
  try { ligados = localStorage.getItem(CHAVE) !== 'nao'; } catch (e) {}
  function criar() {
    janela = document.createElement('dialog'); janela.className = 'atj'; janela.id = 'atalhosAjuda'; janela.setAttribute('aria-labelledby', 'atjTit');
    janela.innerHTML = '<div class="atj-c"><div><h2 id="atjTit">Atalhos de teclado</h2><p>Aperte uma tecla para ver o que ela faz. Para usar daqui, clique na linha.</p></div><button type="button" class="atj-x" aria-label="Fechar">✕</button></div><div class="atj-b">' +
      GRUPOS.map(function (g, i) { return '<section><h3>' + esc(g[0]) + '</h3>' + g[1].map(function (a, k) { return '<button type="button" class="atj-i" data-g="' + i + '" data-k="' + k + '"><span>' + a[0].map(function (t) { return '<kbd>' + esc(t) + '</kbd>'; }).join('') + '</span><span>' + esc(a[1]) + '</span></button>'; }).join('') + '</section>'; }).join('') +
      '</div><div class="atj-r"><label><input type="checkbox"> Atalhos ligados</label><span>Eles não funcionam enquanto você digita num campo.</span></div>';
    document.body.appendChild(janela);
    janela.addEventListener('click', function (e) {
      if (e.target === janela || e.target.closest('.atj-x')) return janela.close();
      var b = e.target.closest('.atj-i'); if (!b) return;
      var a = GRUPOS[b.dataset.g][1][b.dataset.k]; if (!a[2]) return marcar(a);
      janela.close(); if (a !== MAPA['?']) a[2]();
    });
    $('input', janela).onchange = function () { ligados = this.checked; try { localStorage.setItem(CHAVE, ligados ? 'sim' : 'nao'); } catch (e) {} };
    janela.addEventListener('keydown', function (e) {
      e.stopPropagation();                                   // a página atrás não reage enquanto a ajuda está aberta
      if (e.ctrlKey && !e.altKey || e.metaKey || /^(Tab|Enter| |Escape|ArrowUp|ArrowDown|PageUp|PageDown)$/.test(e.key)) return;
      var k = nome(e); if (k === '?' || k === 'h') { e.preventDefault(); return janela.close(); }
      if (MAPA[k]) { e.preventDefault(); marcar(MAPA[k]); }
    });
  }
  function ajuda() {
    if (!janela) criar(); if (janela.open) return janela.close();
    $('input', janela).checked = ligados; marcar(null); janela.showModal();
  }
  function marcar(a) { $$('.atj-i', janela).forEach(function (b) { var s = GRUPOS[b.dataset.g][1][b.dataset.k] === a; b.classList.toggle('lido', s); if (s) b.scrollIntoView({ block: 'nearest' }); }); }

  /* ---------- teclado ---------- */
  function nome(e) { return { ArrowLeft: '←', ArrowRight: '→' }[e.key] || e.key.toLowerCase(); }
  function digitando(el) { return !!el && (el.isContentEditable || /^(TEXTAREA|SELECT)$/.test(el.tagName) || el.tagName === 'INPUT' && !/^(checkbox|radio|range|button)$/.test(el.type)); }
  function ocupada() { return !!$('dialog[open]') || $$(JANELAS).some(visivel); }
  addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.isComposing || e.repeat || !ligados || digitando(e.target)) return;
    var k = nome(e), simbolo = k.length === 1 && !/[a-z0-9]/.test(k);          // no teclado ABNT2 "?" e "/" podem usar AltGr
    if (e.metaKey || (e.ctrlKey || e.altKey) && !(simbolo && e.ctrlKey && e.altKey)) return;
    var a = MAPA[k]; if (!a || !a[2] || ocupada()) return;
    e.preventDefault(); if (a[2]() !== false && a !== MAPA['?']) avisar(k.toUpperCase(), a[1]);
  });
  var aviso = null, tA;
  function avisar(t, txt) {
    if (!aviso) { aviso = document.createElement('div'); aviso.className = 'atj-t'; aviso.setAttribute('role', 'status'); document.body.appendChild(aviso); void aviso.offsetWidth; }
    aviso.innerHTML = '<kbd>' + esc(t) + '</kbd><span>' + esc(txt) + '</span>'; aviso.classList.add('on');
    clearTimeout(tA); tA = setTimeout(function () { aviso.classList.remove('on'); }, 1500);
  }

  /* ---------- botão ---------- */
  var bt = document.createElement('button'); bt.type = 'button'; bt.id = 'btAtalhos'; bt.className = 'atj-bt ' + BOTAO.classe;
  bt.title = 'Atalhos de teclado (tecla ?)'; bt.setAttribute('aria-label', 'Atalhos de teclado'); bt.innerHTML = '<i aria-hidden="true">⌨</i><span class="atj-n"> Atalhos</span>';
  bt.onclick = ajuda; BOTAO.por(bt);
})();
