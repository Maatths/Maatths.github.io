/* Portfólio: interações e animações. Cada parte é independente: se uma falhar, a página e as outras seguem funcionando. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches, SUAVE = CALMO ? 'auto' : 'smooth';
  const parte = (nome, f) => { try { f(); } catch (e) { console.warn('Portfólio:', nome, e); } };
  const criar = (tag, classe, html) => { const e = document.createElement(tag); if (classe) e.className = classe; if (html) e.innerHTML = html; return e; };
  const limpo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const onde = new WeakMap();                              // posição dos cartões antes de cada reorganização

  /* ---------- progresso, linha do tempo e menu ---------- */
  parte('rolagem', () => {
    const barra = criar('div', 'leitura'); barra.setAttribute('aria-hidden', 'true'); document.body.append(barra);
    const linha = $('.timeline'), empresas = $$('.company'); let pedido = 0;
    const medir = () => {
      pedido = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      barra.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      if (!linha || CALMO) return;
      const r = linha.getBoundingClientRect(), alvo = innerHeight * .7;
      linha.style.setProperty('--traco', Math.max(0, Math.min(1, (alvo - r.top) / r.height)).toFixed(3));
      empresas.forEach(e => e.classList.toggle('aceso', e.getBoundingClientRect().top < alvo));
    };
    const pedir = () => { if (!pedido) pedido = requestAnimationFrame(medir); };
    addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir); medir();
    if (CALMO) empresas.forEach(e => e.classList.add('aceso'));

    const elos = new Map($$('.links a').map(a => [a.hash.slice(1), a]));
    const obs = new IntersectionObserver(es => es.forEach(e => {
      const a = elos.get(e.target.id); if (!a) return;
      if (e.isIntersecting) { elos.forEach(x => x.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true'); } else a.removeAttribute('aria-current');
    }), { rootMargin: '-45% 0px -54% 0px' });
    $$('main > section[id]').forEach(s => obs.observe(s));
  });

  /* ---------- topo: rede de pontos que reage ao mouse ---------- */
  parte('rede', () => {
    if (CALMO) return;
    const hero = $('.hero'), c = criar('canvas', 'rede'), g = c.getContext('2d'); if (!g) return;
    c.setAttribute('aria-hidden', 'true'); hero.prepend(c);
    let L, A, pts = [], visivel = true, quadro = 0, mouse = null;
    const preparar = () => {
      const d = Math.min(2, devicePixelRatio || 1); L = hero.clientWidth; A = hero.clientHeight;
      c.width = L * d; c.height = A * d; g.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.min(64, Math.round(L * A / 17000));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * L, y: Math.random() * A, vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28 }));
    };
    const desenhar = () => {
      quadro = 0; g.clearRect(0, 0, L, A);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > L) p.vx *= -1; if (p.y < 0 || p.y > A) p.vy *= -1;
        p.x = Math.max(0, Math.min(L, p.x)); p.y = Math.max(0, Math.min(A, p.y));
      }
      g.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        for (let j = i + 1; j < pts.length; j++) { const q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y); if (d < 130) { g.strokeStyle = `rgba(56,189,248,${(.2 * (1 - d / 130)).toFixed(3)})`; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } }
        if (mouse) { const d = Math.hypot(p.x - mouse.x, p.y - mouse.y); if (d < 190) { g.strokeStyle = `rgba(167,139,250,${(.55 * (1 - d / 190)).toFixed(3)})`; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(mouse.x, mouse.y); g.stroke(); } }
        g.fillStyle = 'rgba(139,187,220,.5)'; g.beginPath(); g.arc(p.x, p.y, 1.6, 0, 6.3); g.fill();
      }
      seguir();
    };
    const seguir = () => { if (!quadro && visivel && !document.hidden) quadro = requestAnimationFrame(desenhar); };
    hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const r = hero.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; } }, { passive: true });
    hero.addEventListener('pointerleave', () => { mouse = null; });
    new IntersectionObserver(es => { visivel = es[0].isIntersecting; seguir(); }).observe(hero);
    document.addEventListener('visibilitychange', seguir);
    let larg = innerWidth; addEventListener('resize', () => { if (innerWidth !== larg || Math.abs(hero.clientHeight - A) > 40) { larg = innerWidth; preparar(); } });
    preparar(); seguir();
  });

  /* ---------- topo: números que contam e destaque dos projetos no ar ---------- */
  parte('vitrine', () => {
    if (CALMO) return;
    $$('.kpi b').forEach(b => {
      const final = b.textContent, t0 = performance.now();
      (function passo(t) { const p = Math.max(0, Math.min(1, (t - t0) / 1300)), k = 1 - Math.pow(1 - p, 3); b.textContent = p < 1 ? final.replace(/\d+/g, n => Math.round(n * k)) : final; if (p < 1) requestAnimationFrame(passo); })(t0);
    });
    const lista = $('.live'), itens = $$('.live a'); let i = -1;
    lista.style.setProperty('--tempo', '3s');
    const proximo = () => { itens.forEach(a => a.classList.remove('foco')); i = (i + 1) % itens.length; itens[i].classList.add('foco'); };
    lista.addEventListener('animationend', e => { if (e.animationName === 'enche') proximo(); });   // o próprio traço marca o tempo; ele para com o mouse em cima
    setTimeout(proximo, 1100);
  });

  /* ---------- projetos: busca, contagem, competências e reorganização ---------- */
  parte('projetos', () => {
    const caixa = $('.projects'), filtros = $('#projetos .filters'), cartoes = $$('.project', caixa);
    const texto = new Map(cartoes.map(p => [p, limpo(p.textContent)]));
    const tags = new Map(cartoes.map(p => [p, $$('.chip', p)]));
    $$('.filter', filtros).forEach(b => { const f = b.dataset.f; b.append(' ', criar('small', '', '(' + cartoes.filter(p => f === 'all' || p.dataset.cat.split(' ').includes(f)).length + ')')); });

    const barra = criar('div', 'busca-p', '<input type="search" id="buscaProjetos" placeholder="Buscar projeto ou ferramenta" aria-label="Buscar projeto ou ferramenta" autocomplete="off"><button type="button" hidden></button><output aria-live="polite"></output>');
    filtros.after(barra);
    const campo = $('input', barra), tira = $('button', barra), saida = $('output', barra);
    const vazio = criar('div', 'vazio', 'Nenhum projeto com esse filtro.<button type="button">Limpar</button>'); vazio.hidden = true; caixa.append(vazio);

    /* Só entram competências com projeto publicado que as comprove nas etiquetas. */
    const PROVA = { 'Power BI': /^Power BI$/, 'SQL': /SQL/, 'Python': /^Python$/, 'Excel': /^Excel$|SheetJS/, 'ETL': /ETL/, 'Modelagem de dados': /Star Schema/, 'Normas Anatel': /Anatel/, 'Compliance': /Compliance|LGPD/, 'Governança de dados': /^Governança$/, 'Agentes de IA': /Agentes de IA/, 'Engenharia de prompt': /Engenharia de Prompt/, 'Pesquisa de mercado': /Pesquisa de Mercado/, 'Marketing digital': /Marketing Digital/, 'Python para finanças': /Finanças Quantitativas/, 'Automação de processos': /^Automação$|GitHub Actions/, 'Segurança da informação': /MITRE|NIST|^SOC$|^Segurança$/ };
    let skill = null, botoes = [];
    const bate = (p, nome) => tags.get(p).filter(c => PROVA[nome].test(c.textContent));
    $$('.skill-card .chip').forEach(s => {
      const nome = s.textContent.trim(); if (!PROVA[nome]) return; const n = cartoes.filter(p => bate(p, nome).length).length; if (!n) return;
      const b = criar('button', 'chip'); b.type = 'button'; b.dataset.skill = nome; b.setAttribute('aria-pressed', 'false'); b.title = 'Ver ' + n + (n > 1 ? ' projetos' : ' projeto'); b.append(nome, criar('span', 'n', String(n)));
      b.onclick = () => { escolher(skill === nome ? null : nome); if (skill) $('#projetos').scrollIntoView({ behavior: SUAVE }); };
      s.replaceWith(b); botoes.push(b);
    });
    $('.skills').after(criar('p', 'dica-skill', 'Clique numa competência com número para ver os projetos que a usam.'));

    const aplicar = () => {
      const f = $('.filter.active', filtros).dataset.f, q = limpo(campo.value).split(/\s+/).filter(Boolean);
      animar(caixa, cartoes, () => {
        let n = 0;
        cartoes.forEach(p => {
          const ok = (f === 'all' || p.dataset.cat.split(' ').includes(f)) && q.every(w => texto.get(p).includes(w)) && (!skill || bate(p, skill).length > 0);
          p.classList.toggle('hide', !ok); if (ok) { n++; if (mexeu) p.classList.add('show'); }
          tags.get(p).forEach(c => c.classList.toggle('bate', !!skill && PROVA[skill].test(c.textContent)));
        });
        vazio.hidden = n > 0; tira.hidden = !skill; tira.textContent = skill ? skill + ' ✕' : ''; tira.setAttribute('aria-label', 'Tirar o filtro ' + (skill || ''));
        saida.textContent = n === cartoes.length ? n + ' projetos' : n + ' de ' + cartoes.length + ' projetos';
        botoes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.skill === skill)));
      });
    };
    let mexeu = false; aplicar(); mexeu = true;
    const escolher = nome => { skill = nome; if (nome) { campo.value = ''; $('.filter[data-f="all"]', filtros).click(); } else { guardar(caixa, cartoes); aplicar(); } };
    filtros.addEventListener('click', () => guardar(caixa, cartoes), true);       // antes de o filtro da página mexer nos cartões
    const agora = () => { guardar(caixa, cartoes); aplicar(); };
    filtros.addEventListener('click', e => { if (e.target.closest('.filter')) aplicar(); });
    campo.addEventListener('input', agora);
    campo.addEventListener('keydown', e => { if (e.key === 'Escape') { if (campo.value) { campo.value = ''; agora(); } else campo.blur(); } });
    tira.onclick = () => { escolher(null); campo.focus({ preventScroll: true }); };
    $('button', vazio).onclick = () => { campo.value = ''; skill = null; $('.filter[data-f="all"]', filtros).click(); };
  });

  /* Reorganiza com movimento: guarda onde cada cartão estava e o leva até o lugar novo. */
  function animar(caixa, itens, mudar) {
    const perto = r => r.bottom > -300 && r.top < innerHeight + 300;
    if (CALMO || !onde.get(caixa)) { mudar(); guardar(caixa, itens); return; }
    const antes = onde.get(caixa); mudar();
    itens.forEach(p => {
      if (p.classList.contains('hide')) return; const r = p.getBoundingClientRect(); if (!perto(r)) return;
      const a = antes.get(p), x = p.offsetLeft - caixa.offsetLeft, y = p.offsetTop - caixa.offsetTop;
      if (!a) p.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
      else if (Math.abs(a[0] - x) + Math.abs(a[1] - y) > 2) p.animate([{ transform: `translate(${a[0] - x}px, ${Math.max(-700, Math.min(700, a[1] - y))}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    guardar(caixa, itens);
  }
  function guardar(caixa, itens) {
    onde.set(caixa, new Map(itens.filter(p => !p.classList.contains('hide')).map(p => [p, [p.offsetLeft - caixa.offsetLeft, p.offsetTop - caixa.offsetTop]])));
  }

  /* ---------- projetos: inclinação com o mouse ---------- */
  parte('inclinação', () => {
    if (CALMO || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    $$('.project').forEach(p => {
      p.addEventListener('pointermove', e => {
        const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        p.style.setProperty('--ry', (x * 5).toFixed(2) + 'deg'); p.style.setProperty('--rx', (-y * 4).toFixed(2) + 'deg'); p.classList.remove('volta'); p.classList.add('inclina');
      }, { passive: true });
      p.addEventListener('pointerleave', () => { p.classList.add('volta'); p.classList.remove('inclina'); });
    });
  });

  /* ---------- apresentação automática (tecla P) ---------- */
  parte('apresentação', () => {
    const nProj = $$('.project').length, nDemo = $$('.project').filter(p => /\bdemo\b/.test(p.dataset.cat)).length;
    const CENAS = [
      ['.hero', 'Início', 'Quem é Matheus Oliveira e os projetos que estão no ar agora.'],
      ['#sobre', 'Sobre', 'Dados regulatórios de Telecom, da norma ao indicador.'],
      ['#competencias', 'Competências', 'As que têm número mostram os projetos que as usam.'],
      ['#projetos', 'Projetos', nProj + ' projetos, ' + nDemo + ' com demonstração para abrir no navegador.'],
      ['#galeria', 'Galeria', $$('.shot').length + ' telas de painéis e projetos. Clique para ampliar.'],
      ['#experiencia', 'Experiência', 'A trajetória, da mais recente para a mais antiga.'],
      ['#formacao', 'Formação', 'Cursos, certificações e idiomas.'],
      ['#contato', 'Contato', 'Gostou? É só chamar.']
    ].filter(c => $(c[0]));
    const TEMPO = 6500, palco = criar('div', 'palco', '<div><b></b><p></p></div><div class="ctl"><button type="button" data-a="ant" aria-label="Cena anterior">‹</button><button type="button" data-a="pausa"></button><button type="button" data-a="prox" aria-label="Próxima cena">›</button><button type="button" data-a="sair" aria-label="Sair da apresentação">✕</button></div><div class="fio"><i></i></div>');
    palco.hidden = true; palco.setAttribute('role', 'region'); palco.setAttribute('aria-label', 'Apresentação do portfólio'); document.body.append(palco);
    const fio = $('.fio i', palco), pausa = $('[data-a="pausa"]', palco);
    let i = 0, toca = false, feito = 0, ant = 0, laco = 0;
    const cena = n => {
      i = Math.max(0, Math.min(CENAS.length - 1, n)); feito = 0; const c = CENAS[i];
      $('b', palco).textContent = (i + 1) + ' de ' + CENAS.length + ' · ' + c[1]; $('p', palco).textContent = c[2];
      if (i) $(c[0]).scrollIntoView({ behavior: SUAVE }); else scrollTo({ top: 0, behavior: SUAVE }); pintar();
    };
    const pintar = () => { fio.style.transform = `scaleX(${(i + feito / TEMPO) / CENAS.length})`; };
    const andar = t => {
      laco = 0; if (!toca) return; if (!$('dialog[open]')) feito += Math.min(100, t - ant); ant = t;
      if (feito >= TEMPO) { if (i === CENAS.length - 1) { feito = TEMPO; pintar(); return tocar(false); } cena(i + 1); }
      pintar(); laco = requestAnimationFrame(andar);
    };
    const tocar = s => { toca = s; pausa.textContent = s ? '❚❚' : '▶'; pausa.setAttribute('aria-label', s ? 'Pausar' : 'Continuar'); if (s && !laco) { ant = performance.now(); laco = requestAnimationFrame(andar); } };
    const abrir = () => { palco.hidden = false; cena(0); tocar(true); };
    const sair = () => { palco.hidden = true; tocar(false); };
    const alternar = () => { if (palco.hidden) abrir(); else if (!toca && i === CENAS.length - 1 && feito >= TEMPO) { cena(0); tocar(true); } else tocar(!toca); };
    palco.addEventListener('click', e => { const a = e.target.closest('button')?.dataset.a; if (a === 'ant') cena(i - 1); else if (a === 'prox') cena(i + 1); else if (a === 'pausa') alternar(); else if (a === 'sair') sair(); });
    /* Se a pessoa assume a rolagem, a apresentação pausa em vez de disputar a tela. */
    ['wheel', 'touchmove'].forEach(ev => addEventListener(ev, () => { if (toca) tocar(false); }, { passive: true }));
    addEventListener('keydown', e => {
      if (palco.hidden || $('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'Escape') sair(); else if (e.key === 'ArrowRight') { e.preventDefault(); cena(i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); cena(i - 1); }
      else if (/^([1-7jkt]|ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/i.test(e.key)) tocar(false);
    });
    const b = criar('button', 'apres', '▶ Passeio automático'); b.type = 'button'; b.id = 'btApresentacao'; b.title = 'Passeio automático pela página (tecla P)'; b.onclick = alternar; $('.hero .cv-alt').append(b);
  });
})();
