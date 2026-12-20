/* Responder · interface: analisador, campanha ao vivo, treinamento e roteiro de resposta */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STORE = 'centralCiber.responder.v1';
  var VER = {
    phishing: { nome: 'Phishing provável', ic: '🎣', cor: '#f87171', txt: 'Vários sinais fortes de golpe. Não clique, não responda e denuncie ao time de segurança.' },
    suspeito: { nome: 'Suspeito', ic: '⚠️', cor: '#fbbf24', txt: 'Há sinais de alerta. Confirme com o remetente por outro canal antes de qualquer ação.' },
    baixo: { nome: 'Baixo risco', ic: '✅', cor: '#34d399', txt: 'Poucos ou nenhum sinal de golpe. Ainda assim, desconfie de pedidos fora do comum.' }
  };
  var CAT = { cabecalho: 'Remetente e autenticação', link: 'Links e conteúdo', anexo: 'Anexo', texto: 'Linguagem' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString('pt-BR'); }
  function pad(n) { return ('0' + n).slice(-2); }
  function contar(el, para, ms) {
    var de = typeof el._v === 'number' ? el._v : 0; el._v = para;
    if (REDUZ || de === para) { el.textContent = fmt(para); return; }
    var t0 = performance.now(), dur = ms || 700;
    (function q(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(Math.round(de + (para - de) * e)); if (p < 1) requestAnimationFrame(q); })(t0);
  }
  function larguras(box) { requestAnimationFrame(function () { requestAnimationFrame(function () { box.querySelectorAll('[data-w]').forEach(function (i) { i.style.width = i.getAttribute('data-w'); }); }); }); }
  function toast(titulo, txt, cor, ms) {
    var box = $('#toasts'), t = document.createElement('div');
    t.className = 'toast'; t.style.setProperty('--c', cor || '#38bdf8'); t.innerHTML = '<b>' + titulo + '</b>' + txt; box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { t.classList.add('sai'); setTimeout(function () { t.remove(); }, 320); }, ms || 5000);
  }
  var est = { quiz: null, campanha: null, roteiro: null };
  function salvar() { try { localStorage.setItem(STORE, JSON.stringify(est)); } catch (e) {} }
  try { var s0 = JSON.parse(localStorage.getItem(STORE)); if (s0) { est.quiz = s0.quiz || null; est.campanha = s0.campanha || null; est.roteiro = s0.roteiro || null; } } catch (e) {}
  function baixar(nome, txt, tipo) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: tipo || 'text/plain;charset=utf-8' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function medidorSvg(cor) {
    var C = Math.PI * 80;
    return '<svg viewBox="0 0 200 120" aria-hidden="true"><path d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke="#1f2a3d" stroke-width="16" stroke-linecap="round"/>' +
      '<path class="arco" d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke="' + cor + '" stroke-width="16" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/>' +
      '<text class="nota" x="100" y="96" text-anchor="middle" fill="#e6e9ef" font-size="40" font-weight="700" font-family="Consolas,monospace">0</text>' +
      '<text x="100" y="116" text-anchor="middle" fill="#8b93a7" font-size="11" font-family="Segoe UI,sans-serif">nota de risco (0 a 100)</text></svg>';
  }

  /* =================== 1. Analisador =================== */
  var atual = null, desl = {}, ultimaAnalise = null;
  $('#galeria').innerHTML = PH.EXEMPLOS.map(function (e, i) {
    var de = (e.raw.match(/^From:.*<([^>]+)>/m) || [])[1] || '';
    return '<button class="amostra" data-i="' + i + '" style="animation-delay:' + i * 30 + 'ms">' + esc(e.titulo) + '<small>' + esc(de) + '</small></button>';
  }).join('');
  $('#galeria').addEventListener('click', function (e) {
    var b = e.target.closest('.amostra'); if (!b) return;
    $$('.amostra').forEach(function (x) { x.classList.toggle('sel', x === b); });
    $('#bruto').value = PH.EXEMPLOS[+b.getAttribute('data-i')].raw; analisar();
  });
  $('#btnAnalisar').addEventListener('click', analisar);
  $('#btnLimpar').addEventListener('click', function () { $('#bruto').value = ''; $('#resultado').hidden = true; $$('.amostra').forEach(function (x) { x.classList.remove('sel'); }); atual = null; });
  function lerArquivo(f) {
    if (!f) return; if (f.size > 5 * 1024 * 1024) { toast('Arquivo grande demais', 'O limite é 5 MB.', '#f87171'); return; }
    var fr = new FileReader(); fr.onload = function () { $('#bruto').value = String(fr.result); $$('.amostra').forEach(function (x) { x.classList.remove('sel'); }); analisar(); }; fr.readAsText(f);
  }
  $('#arquivo').addEventListener('change', function () { lerArquivo(this.files[0]); this.value = ''; });
  var drop = $('#drop');
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('sobre'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('sobre'); }); });
  drop.addEventListener('drop', function (e) { lerArquivo(e.dataTransfer.files[0]); });

  function analisar() {
    var raw = $('#bruto').value;
    if (!raw.trim()) { toast('Nada para analisar', 'Cole um e-mail ou escolha um exemplo.', '#fbbf24'); return; }
    var r; try { r = PH.analisar(raw); } catch (e) { toast('Não consegui ler este e-mail', esc(e.message), '#f87171'); return; }
    desl = {};
    PH.hashes(r).then(function (r2) { atual = r2; ultimaAnalise = r2; render(true); });
  }

  function render(animar) {
    var r = atual; PH.pontuar(r, desl);
    $('#resultado').hidden = false;
    veredito(animar); emailVis(animar); indicadores(animar); links(); rota(); anexos(); iocs();
    if (animar) $('#resultado').scrollIntoView({ behavior: REDUZ ? 'auto' : 'smooth', block: 'start' });
  }
  function veredito(animar) {
    var r = atual, v = VER[r.veredito], box = $('#veredito');
    if (animar || !box.querySelector('.medidor')) {
      box.innerHTML = '<div class="medidor">' + medidorSvg(v.cor) + '</div><div><h2 id="vNome"></h2><p id="vTxt" style="margin:0;color:#c9cfdb"></p>' +
        '<div class="resumo-cab"><span>De</span><span>' + esc(r.de || '(sem cabeçalho)') + '</span><span>Assunto</span><span>' + esc(r.assunto) + '</span>' + (r.data ? '<span>Data</span><span>' + esc(r.data) + '</span>' : '') + '</div><div class="tecs" id="vTecs"></div></div>';
    }
    box.style.setProperty('--c', v.cor);
    $('#vNome').textContent = v.ic + ' ' + v.nome; $('#vTxt').textContent = v.txt;
    $('#vTecs').innerHTML = r.tecnicas.length ? r.tecnicas.map(function (t) { return '<span class="tec" title="' + esc(PH.TECNICAS[t]) + '">' + t + ' · ' + esc(PH.TECNICAS[t]) + '</span>'; }).join('') : '<span class="mut">Nenhuma técnica do MITRE ATT&amp;CK associada.</span>';
    var arco = box.querySelector('.arco'), C = Math.PI * 80, n = box.querySelector('.nota');
    arco.style.stroke = v.cor;
    var aplicar = function () { arco.style.strokeDashoffset = C * (1 - r.nota / 100); contar(n, r.nota, 1100); };
    if (animar && !REDUZ) { n._v = 0; setTimeout(aplicar, 900); } else aplicar();
  }
  function ativos() { return atual.indicadores.filter(function (i) { return !desl[i.id]; }); }
  function emailVis(animar) {
    var r = atual, porCampo = {};
    ativos().forEach(function (i) { if (i.campo) (porCampo[i.campo] = porCampo[i.campo] || []).push(i); });
    var linha = function (rot, campo, val) {
      if (!val) return '';
      var is = porCampo[campo];
      return '<span>' + rot + '</span><span>' + (is ? '<mark class="cab-m" data-ind="' + is.map(function (i) { return esc(i.id); }).join(' ') + '">' + esc(val) + '</mark>' : esc(val)) + '</span>';
    };
    var auth = r.msg.temCab ? ['spf', 'dkim', 'dmarc'].map(function (k) { var v = r.auth[k]; return k.toUpperCase() + ': ' + (v || '—'); }).join(' · ') : '';
    $('#emailCab').innerHTML = r.msg.temCab ? linha('De', 'from', r.de) + linha('Resp. para', 'reply-to', r.replyTo) + linha('Return-Path', 'return-path', r.returnPath) +
      linha('Para', null, r.para) + linha('Assunto', null, r.assunto) + linha('Autenticação', 'authentication-results', auth) + linha('Message-ID', 'message-id', r.messageId)
      : '<span>Cabeçalhos</span><span class="mut">não informados: só o corpo foi colado</span>';
    // marcas no corpo
    var t = r.corpo, faixas = [];
    ativos().forEach(function (i) {
      if (i.rx) { i.rx.lastIndex = 0; var m; while ((m = i.rx.exec(t))) { faixas.push([m.index, m.index + m[0].length, i.id]); if (!m[0].length) i.rx.lastIndex++; } }
    });
    r.links.forEach(function (l) {
      if (!l.flags || !l.flags.length) return;
      [l.texto, l.url].forEach(function (s) { if (!s) return; var k = t.indexOf(s); if (k >= 0) faixas.push([k, k + s.length, ativos().filter(function (i) { return i.link === l.url || i.cat === 'link'; }).map(function (i) { return i.id; }).join(' ') || 'link']); });
    });
    faixas.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
    var h = '', pos = 0;
    faixas.forEach(function (f) { if (f[0] < pos) return; h += esc(t.slice(pos, f[0])) + '<mark data-ind="' + esc(f[2]) + '">' + esc(t.slice(f[0], f[1])) + '</mark>'; pos = f[1]; });
    h += esc(t.slice(pos));
    $('#emailCorpo').innerHTML = h || '<span class="mut">(corpo vazio)</span>';
    var marcas = $$('#email mark');
    if (animar && !REDUZ) {
      var v = $('#varredura'); v.classList.remove('ativa'); void v.offsetWidth; v.classList.add('ativa');
      marcas.forEach(function (m, k) { m.style.visibility = 'hidden'; setTimeout(function () { m.style.visibility = ''; m.classList.add('on'); }, 250 + k * 90); });
    }
  }
  function indicadores(animar) {
    var l = atual.indicadores.slice().sort(function (a, b) { return b.peso - a.peso; });
    $('#indicadores').innerHTML = l.length ? l.map(function (i, k) {
      var on = !desl[i.id], bom = i.peso < 0;
      return '<div class="ind' + (on ? '' : ' off') + (bom ? ' bom' : '') + (animar ? ' entra' : '') + '" data-id="' + esc(i.id) + '" style="animation-delay:' + (animar && !REDUZ ? 400 + k * 110 : 0) + 'ms">' +
        '<label class="sw" title="Ligar ou desligar este indicador"><input type="checkbox"' + (on ? ' checked' : '') + '><span></span></label>' +
        '<div><span class="cat">' + CAT[i.cat] + (i.tec ? ' · ' + i.tec : '') + '</span><br><b>' + esc(i.titulo) + '</b><p>' + esc(i.exp) + '</p>' + (i.ev ? '<span class="ev">' + esc(i.ev) + '</span>' : '') + '</div>' +
        '<span class="peso" style="color:' + (bom ? 'var(--ok)' : i.peso >= 15 ? 'var(--bad)' : i.peso ? 'var(--warn)' : 'var(--muted)') + '">' + (i.peso > 0 ? '+' : '') + i.peso + '</span></div>';
    }).join('') : '<p class="mut">Nenhum indicador encontrado.</p>';
  }
  $('#indicadores').addEventListener('change', function (e) {
    var d = e.target.closest('.ind'); if (!d) return; var id = d.getAttribute('data-id');
    if (e.target.checked) delete desl[id]; else desl[id] = 1;
    PH.pontuar(atual, desl); d.classList.toggle('off', !e.target.checked);
    veredito(false); emailVis(false); iocs();
  });
  $('#indicadores').addEventListener('mouseover', function (e) {
    var d = e.target.closest('.ind'); $$('#email mark').forEach(function (m) { m.classList.toggle('foco', !!d && (' ' + m.getAttribute('data-ind') + ' ').indexOf(' ' + d.getAttribute('data-id') + ' ') >= 0); });
  });
  $('#indicadores').addEventListener('mouseleave', function () { $$('#email mark').forEach(function (m) { m.classList.remove('foco'); }); });
  $('#email').addEventListener('mousemove', function (e) {
    var m = e.target.closest('mark'), tip = $('#tip'); if (!m || !atual) { tip.hidden = true; return; }
    var ids = m.getAttribute('data-ind').split(' '), is = atual.indicadores.filter(function (i) { return ids.indexOf(i.id) >= 0; });
    if (!is.length) { tip.hidden = true; return; }
    tip.innerHTML = is.map(function (i) { return '<b>' + esc(i.titulo) + ' (' + (i.peso > 0 ? '+' : '') + i.peso + ')</b>' + esc(i.exp); }).join('<br><br>');
    tip.hidden = false; var x = Math.min(e.clientX + 14, innerWidth - 320); tip.style.left = x + 'px'; tip.style.top = (e.clientY + 16) + 'px';
  });
  $('#email').addEventListener('mouseleave', function () { $('#tip').hidden = true; });

  function links() {
    var l = atual.links;
    $('#links').innerHTML = l.length ? l.map(function (x, k) {
      var mau = x.flags && x.flags.length;
      return '<div class="lnk" style="animation-delay:' + k * 60 + 'ms"><div class="t">' + esc(x.texto || '(sem texto)') + '</div><div class="u' + (mau ? ' mau' : '') + '">→ ' + esc(PH.defang(x.url)) + '</div>' +
        '<div class="f">' + (mau ? x.flags.map(function (f) { return '<span class="flag">' + esc(f) + '</span>'; }).join('') : '<span class="flag ok">sem alerta</span>') + '</div></div>';
    }).join('') : '<p class="mut">Nenhum link.</p>';
  }
  function rota() {
    var l = atual.received;
    $('#rota').innerHTML = l.length ? l.map(function (x, k) {
      var de = (x.match(/from\s+(\S+)/i) || [])[1] || '?', por = (x.match(/by\s+(\S+)/i) || [])[1] || '?', ip = (x.match(/\[([0-9a-f.:]+)\]/i) || [])[1] || '', qd = (x.split(';')[1] || '').trim();
      return '<div class="salto" style="animation-delay:' + k * 80 + 'ms"><i>' + (k + 1) + '</i><div><b>' + esc(de) + '</b> → ' + esc(por) + '<small>' + (ip ? 'IP ' + esc(ip) + ' · ' : '') + esc(qd) + '</small></div></div>';
    }).join('') + '<p class="mut" style="margin:4px 0 0">O primeiro salto é o servidor que de fato enviou a mensagem.</p>' : '<p class="mut">Sem cabeçalhos Received.</p>';
  }
  function anexos() {
    var l = atual.anexos;
    $('#anexos').innerHTML = l.length ? l.map(function (a) {
      var ruim = atual.indicadores.some(function (i) { return i.cat === 'anexo' && i.ev === a.nome; });
      return '<div class="lnk"><div class="t">📎 ' + esc(a.nome) + '</div><div class="u">' + esc(a.tipo) + ' · ' + fmt(a.tamanho) + ' bytes</div>' + (a.sha256 ? '<div class="u" title="SHA-256">SHA-256 ' + esc(a.sha256.slice(0, 32)) + '…</div>' : '') +
        '<div class="f">' + (ruim ? '<span class="flag">tipo perigoso</span>' : '<span class="flag ok">tipo comum</span>') + '</div></div>';
    }).join('') : '<p class="mut">Nenhum anexo.</p>';
  }
  function textoIocs(r) {
    var o = PH.iocs(r), linhas = [];
    if (r.veredito === 'baixo') return 'Veredito "baixo risco": nenhum IOC sugerido para bloqueio.';
    var sec = function (t, l, df) { if (l.length) { linhas.push('# ' + t); l.forEach(function (x) { linhas.push(df ? PH.defang(x) : x); }); linhas.push(''); } };
    sec('Remetentes', o.remetentes, true); sec('Domínios', o.dominios, true); sec('URLs', o.urls, true); sec('IPs', o.ips, true); sec('Anexos', o.anexos, false);
    return ('# Phishing: ' + r.assunto + '\n# Nota ' + r.nota + ' · ' + VER[r.veredito].nome + (r.tecnicas.length ? ' · ' + r.tecnicas.join(', ') : '') + '\n\n' + linhas.join('\n')).trim();
  }
  function iocs() { $('#iocs').textContent = textoIocs(atual); }
  $('#copiarIoc').addEventListener('click', function () { if (!atual) return; navigator.clipboard.writeText(textoIocs(atual)).then(function () { toast('📋 Copiado', 'IOCs na área de transferência.', '#34d399', 2500); }); });
  $('#baixarIoc').addEventListener('click', function () { if (atual) baixar('iocs-phishing.txt', textoIocs(atual)); });
  $('#abrirRoteiro').addEventListener('click', function () {
    if (!atual) return;
    novoRoteiro('Phishing: ' + atual.assunto, agoraLocal(), textoIocs(atual), 'analisador');
    abrirAba('roteiro'); toast('🧭 Roteiro aberto', 'Os IOCs do e-mail já estão no relatório.', '#38bdf8');
  });

  /* =================== 2. Campanha ao vivo =================== */
  var N = 250, FIM = 180;
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var NOMES = ['ana', 'bruno', 'carla', 'diego', 'elisa', 'felipe', 'gabi', 'heitor', 'iris', 'joao', 'karen', 'lucas', 'marina', 'nina', 'otavio', 'paula', 'rafa', 'sofia', 'tiago', 'vera'];
  var POP = (function () {
    var r = rng(4040), l = [];
    for (var i = 0; i < N; i++) {
      var o = { nome: NOMES[Math.floor(r() * NOMES.length)] + '.' + 'abcdefghijlmnoprstv'[Math.floor(r() * 19)] };
      o.entrega = Math.floor(i / 50) * 4 + r() * 1.5;
      o.abre = r() < 0.72 ? o.entrega + (-Math.log(1 - r()) * 26) : Infinity;
      o.uClique = r(); o.dClique = 0.3 + r() * 3; o.uSenha = r(); o.dSenha = 0.8 + r() * 3; o.uDen = r(); o.dDen = 1 + r() * 10; o.uRm = r();
      l.push(o);
    }
    return l;
  })();
  function simular(A) {
    // A: { bloquear, remover, link, alerta, senhas: [] } em minutos desde 09:00 (null = não feito)
    var ev = { entregue: [], abriu: [], clicou: [], bloqueado: [], senha: [], denuncia: [], contas: [] };
    var senhas = (A.senhas || []).slice().sort(function (a, b) { return a - b; });
    POP.forEach(function (o, i) {
      if (A.bloquear != null && o.entrega >= A.bloquear) return;
      ev.entregue.push({ t: o.entrega, i: i });
      var rm = A.remover != null ? Math.max(A.remover, o.entrega + 0.5) + o.uRm * 12 : Infinity;
      if (!(o.abre < rm) || o.abre > FIM) return;
      ev.abriu.push({ t: o.abre, i: i });
      var alertado = A.alerta != null && o.abre >= A.alerta;
      var clica = o.uClique < (alertado ? 0.07 : 0.22), tc = o.abre + o.dClique, tden;
      if (clica) {
        if (A.link != null && tc >= A.link) ev.bloqueado.push({ t: tc, i: i });
        else {
          ev.clicou.push({ t: tc, i: i });
          var ts = tc + o.dSenha;
          if (o.uSenha < 0.5 && !(A.link != null && ts >= A.link)) {
            ev.senha.push({ t: ts, i: i });
            var fim = FIM; for (var k = 0; k < senhas.length; k++) if (senhas[k] >= ts) { fim = senhas[k]; break; }
            ev.contas.push({ ini: ts, fim: fim, i: i });
          }
        }
      }
      var pDen = clica ? (alertado ? 0.5 : 0.25) : (alertado ? 0.35 : 0.08);
      if (o.uDen < pDen) { tden = (clica ? tc : o.abre) + o.dDen; if (tden <= FIM) ev.denuncia.push({ t: tden, i: i }); }
    });
    Object.keys(ev).forEach(function (k) { ev[k].sort(function (a, b) { return (a.t != null ? a.t : a.ini) - (b.t != null ? b.t : b.ini); }); });
    ev.dano = ev.contas.reduce(function (s, c) { return s + (c.fim - c.ini); }, 0);
    return ev;
  }
  PH.simular = simular;
  var BASE = simular({});
  var C = { t: 0, rodando: false, raf: 0, ult: 0, quadro: 0, A: { senhas: [] }, ev: BASE, fimMostrado: false, avisos: {} };
  var ACOES = [
    { id: 'bloquear', ic: '🚫', nome: 'Bloquear o remetente', det: 'Impede as próximas levas de e-mail' },
    { id: 'remover', ic: '🧹', nome: 'Remover os e-mails das caixas', det: 'Varre todas as caixas em ~12 min' },
    { id: 'link', ic: '🛡️', nome: 'Bloquear o link no proxy', det: 'Novos cliques não abrem a página falsa' },
    { id: 'alerta', ic: '📢', nome: 'Alertar todos os colaboradores', det: 'Menos cliques e mais denúncias' },
    { id: 'senhas', ic: '🔑', nome: 'Redefinir senhas e encerrar sessões', det: 'Contém as contas já comprometidas (pode repetir)' }
  ];
  function hora(m) { var t = 9 * 60 + Math.floor(m); return pad(Math.floor(t / 60)) + ':' + pad(t % 60); }
  function ate(l, t) { var n = 0; for (var i = 0; i < l.length; i++) if ((l[i].t != null ? l[i].t : l[i].ini) <= t) n++; return n; }
  function ativasEm(t) { return C.ev.contas.filter(function (c) { return c.ini <= t && c.fim > t; }).length; }
  var maxY = Math.max(BASE.clicou.length, BASE.denuncia.length, 10) * 1.15;
  function montarKpis() {
    $('#kpisCamp').innerHTML = [['Entregues', '#38bdf8'], ['Abriram', '#38bdf8'], ['Clicaram', '#fbbf24'], ['Digitaram a senha', '#f87171'], ['Contas comprometidas agora', '#a78bfa'], ['Denúncias', '#34d399']].map(function (k, i) {
      return '<div class="kpi" style="--c:' + k[1] + '"><small>' + k[0] + '</small><b id="ck' + i + '" style="color:' + k[1] + '">0</b><div class="det" id="ckd' + i + '"></div></div>';
    }).join('');
    $('#legCamp').innerHTML = [['Cliques', '#fbbf24'], ['Senhas digitadas', '#f87171'], ['Contas comprometidas', '#a78bfa'], ['Denúncias', '#34d399']].map(function (x) { return '<span><i style="background:' + x[1] + '"></i>' + x[0] + '</span>'; }).join('');
  }
  function kpisCamp() {
    var t = C.t, v = [ate(C.ev.entregue, t), ate(C.ev.abriu, t), ate(C.ev.clicou, t), ate(C.ev.senha, t), ativasEm(t), ate(C.ev.denuncia, t)];
    v.forEach(function (x, i) {
      var el = $('#ck' + i); if (el._v !== x && el._v != null && C.rodando) { var k = el.parentNode; k.classList.remove('pulse'); void k.offsetWidth; k.classList.add('pulse'); }
      el._v = x; el.textContent = fmt(x);
    });
    $('#ckd0').textContent = 'de ' + N + ' enviados'; $('#ckd1').textContent = v[0] ? Math.round(v[1] / v[0] * 100) + '% dos entregues' : '';
    $('#ckd2').textContent = (ate(C.ev.bloqueado, t) ? ate(C.ev.bloqueado, t) + ' bloqueados pelo proxy' : v[1] ? Math.round(v[2] / Math.max(v[1], 1) * 100) + '% de quem abriu' : '');
    $('#ckd3').textContent = 'contas em risco'; $('#ckd4').textContent = 'golpista com acesso'; $('#ckd5').textContent = 'colaboradores avisaram a TI';
  }
  function grafCamp() {
    var X0 = 40, X1 = 980, Y0 = 16, Y1 = 270, t = C.t, h = '';
    var x = function (m) { return X0 + m / FIM * (X1 - X0); }, y = function (n) { return Y1 - n / maxY * (Y1 - Y0); };
    [0, .5, 1].forEach(function (k) { var yy = Y1 - (Y1 - Y0) * k; h += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + yy + '" y2="' + yy + '" stroke="#1f2a3d"/><text x="' + (X0 - 6) + '" y="' + (yy + 4) + '" text-anchor="end" fill="#5b6478" font-size="11" font-family="Consolas,monospace">' + Math.round(maxY * k) + '</text>'; });
    for (var m = 0; m <= FIM; m += 30) h += '<text x="' + x(m) + '" y="' + (Y1 + 18) + '" text-anchor="middle" fill="#8b93a7" font-size="11" font-family="Consolas,monospace">' + hora(m) + '</text>';
    var serie = function (fn, cor, rot) {
      var pts = []; for (var m = 0; m <= t + 0.001; m += 1) pts.push(x(m) + ',' + y(fn(m)));
      pts.push(x(t) + ',' + y(fn(t)));
      var v = fn(t);
      return '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + cor + '" stroke-width="2.2" stroke-linejoin="round"/>' +
        (t > 3 ? '<circle cx="' + x(t) + '" cy="' + y(v) + '" r="4" fill="' + cor + '" stroke="#111827" stroke-width="2"/><text x="' + (x(t) + 8) + '" y="' + (y(v) + 4) + '" fill="#c9cfdb" font-size="11" font-family="Consolas,monospace">' + v + '</text>' : '');
    };
    // marcas das ações
    ACOES.forEach(function (a) {
      var ts = a.id === 'senhas' ? C.A.senhas : C.A[a.id] != null ? [C.A[a.id]] : [];
      ts.forEach(function (tt) { if (tt > t) return; h += '<line x1="' + x(tt) + '" x2="' + x(tt) + '" y1="' + Y0 + '" y2="' + Y1 + '" stroke="#38bdf8" stroke-dasharray="3 4" stroke-opacity=".6"/><text x="' + x(tt) + '" y="' + (Y0 + 2) + '" text-anchor="middle" font-size="13">' + a.ic + '</text>'; });
    });
    h += serie(function (m) { return ate(C.ev.clicou, m); }, '#fbbf24') + serie(function (m) { return ate(C.ev.senha, m); }, '#f87171') +
      serie(function (m) { return ativasEm(m); }, '#a78bfa') + serie(function (m) { return ate(C.ev.denuncia, m); }, '#34d399');
    if (t < FIM) h += '<rect x="' + x(t) + '" y="' + Y0 + '" width="' + (X1 - x(t)) + '" height="' + (Y1 - Y0) + '" fill="rgba(7,11,18,.35)"/><line x1="' + x(t) + '" x2="' + x(t) + '" y1="' + Y0 + '" y2="' + Y1 + '" stroke="#38bdf8" stroke-width="2"/>';
    $('#grafCamp').innerHTML = h;
  }
  var feedL = [];
  function feed(lin, cls, t) { feedL.unshift('<div class="' + (cls || '') + '"><span>' + hora(t) + '</span><span>' + lin + '</span></div>'); feedL = feedL.slice(0, 9); $('#feedCamp').innerHTML = feedL.join(''); }
  function eventosEntre(a, b) {
    var nome = function (i) { return POP[i].nome; };
    var lev = {}; C.ev.entregue.forEach(function (e) { if (e.t > a && e.t <= b) { var w = Math.floor(e.t / 4); if (!lev[w]) { lev[w] = 1; feed('📨 Leva ' + (w + 1) + ' de e-mails entregue', '', e.t); } } });
    C.ev.clicou.forEach(function (e) { if (e.t > a && e.t <= b) feed('🖱️ ' + nome(e.i) + ' clicou no link', '', e.t); });
    C.ev.bloqueado.forEach(function (e) { if (e.t > a && e.t <= b) feed('🛡️ clique de ' + nome(e.i) + ' bloqueado pelo proxy', 'bom', e.t); });
    C.ev.senha.forEach(function (e) {
      if (e.t > a && e.t <= b) { feed('🔑 ' + nome(e.i) + ' digitou a senha na página falsa', 'ruim', e.t); if (!C.avisos.senha) { C.avisos.senha = 1; toast('🔑 Primeira senha roubada · ' + hora(e.t), 'Uma conta já está nas mãos do golpista.', '#f87171'); } }
    });
    C.ev.contas.forEach(function (c) { var tg = c.ini + 6; if (tg > a && tg <= b && c.fim > tg) feed('👤 golpista entrou na conta de ' + nome(c.i), 'ruim', tg); });
    C.ev.denuncia.forEach(function (e) {
      if (e.t > a && e.t <= b) { feed('🚩 ' + nome(e.i) + ' denunciou o e-mail', 'bom', e.t); if (!C.avisos.den) { C.avisos.den = 1; toast('🚩 Primeira denúncia · ' + hora(e.t), 'Um colaborador reportou o e-mail suspeito. Hora de agir!', '#34d399', 6500); } }
    });
  }
  function acoesUi() {
    $('#acoesCamp').innerHTML = ACOES.map(function (a) {
      var feita = a.id === 'senhas' ? C.A.senhas.length : C.A[a.id] != null;
      var det = a.id === 'senhas' ? (feita ? 'Feito ' + C.A.senhas.length + 'x · última às ' + hora(C.A.senhas[C.A.senhas.length - 1]) : a.det) : feita ? 'Feito às ' + hora(C.A[a.id]) : a.det;
      return '<button class="ac' + (feita ? ' feita' : '') + '" data-a="' + a.id + '"' + (feita && a.id !== 'senhas' ? ' disabled' : '') + '><span class="ic">' + a.ic + '</span><span>' + a.nome + '<small>' + det + '</small></span></button>';
    }).join('');
  }
  $('#acoesCamp').addEventListener('click', function (e) {
    var b = e.target.closest('.ac'); if (!b || b.disabled) return;
    if (C.t >= FIM) { toast('A manhã já acabou', 'Clique em Recomeçar para tentar de novo.', '#fbbf24'); return; }
    var id = b.getAttribute('data-a'), t = C.t;
    if (id === 'senhas') { var n = ativasEm(t); C.A.senhas.push(t); feed('🔑 Senhas redefinidas: ' + n + ' conta(s) contida(s)', 'acao', t); }
    else { C.A[id] = t; feed(ACOES.filter(function (a) { return a.id === id; })[0].ic + ' ' + ACOES.filter(function (a) { return a.id === id; })[0].nome, 'acao', t); }
    C.ev = simular(C.A);
    if (!C.rodando && C.t === 0) iniciarCamp();
    acoesUi(); var nb = $('.ac[data-a="' + id + '"]'); if (nb) { nb.classList.add('flash'); }
    kpisCamp(); grafCamp();
  });
  function passoCamp(ts) {
    if (!C.rodando) return;
    var dt = Math.min(ts - C.ult, 100); C.ult = ts;
    var antes = C.t; C.t = Math.min(FIM, C.t + dt * FIM / +$('#velCamp').value);
    eventosEntre(antes, C.t);
    if (ts - C.quadro > 60 || C.t >= FIM) { C.quadro = ts; $('#relogioCamp').textContent = hora(C.t); kpisCamp(); grafCamp(); }
    if (C.t >= FIM) { fimCamp(); return; }
    C.raf = requestAnimationFrame(passoCamp);
  }
  function iniciarCamp() {
    if (C.t >= FIM) return;
    C.rodando = true; C.ult = performance.now(); $('#playCamp').textContent = '⏸ Pausar'; $('#relogioCamp').classList.add('vivo');
    $('#placar').hidden = true; C.raf = requestAnimationFrame(passoCamp);
  }
  function pausarCamp() { C.rodando = false; cancelAnimationFrame(C.raf); $('#playCamp').textContent = '▶ Continuar'; $('#relogioCamp').classList.remove('vivo'); }
  function reiniciarCamp() {
    pausarCamp(); C.t = 0; C.A = { senhas: [] }; C.ev = BASE; C.avisos = {}; feedL = []; $('#feedCamp').innerHTML = '<div><span>09:00</span><span>Aguardando o início do ataque…</span></div>';
    $('#playCamp').textContent = '▶ Iniciar o ataque'; $('#relogioCamp').textContent = '09:00'; $('#placar').hidden = true;
    $$('#kpisCamp b').forEach(function (b) { b._v = null; });
    acoesUi(); kpisCamp(); grafCamp();
  }
  $('#playCamp').addEventListener('click', function () { if (C.t >= FIM) { reiniciarCamp(); iniciarCamp(); } else if (C.rodando) pausarCamp(); else iniciarCamp(); });
  $('#reiniciarCamp').addEventListener('click', reiniciarCamp);
  function contencao() {
    // contido quando o link está bloqueado, os e-mails removidos e nenhuma conta segue comprometida
    if (C.A.link == null || C.A.remover == null) return null;
    var t = Math.max(C.A.link, C.A.remover + 12);
    C.ev.contas.forEach(function (c) { if (c.fim > t) t = c.fim; });
    return t >= FIM ? null : t;
  }
  function pontuacao() { return BASE.dano ? Math.max(0, Math.round((1 - C.ev.dano / BASE.dano) * 100)) : 100; }
  function fimCamp() {
    pausarCamp(); $('#playCamp').textContent = '↺ Jogar de novo'; $('#relogioCamp').textContent = '12:00';
    var p = pontuacao(), ct = contencao(), med = p >= 80 ? ['🥇', 'Contenção exemplar', '#34d399'] : p >= 55 ? ['🥈', 'Boa resposta', '#38bdf8'] : p >= 30 ? ['🥉', 'Resposta parcial', '#fbbf24'] : ['⚠️', 'O golpista levou a melhor', '#f87171'];
    var linha = function (rot, voce, base, cor) { var mx = Math.max(base, voce, 1); return '<div class="comp"><span>' + rot + '</span><div><div class="trilho" style="margin-bottom:3px"><i data-w="' + (voce / mx * 100) + '%" style="background:' + cor + '"></i></div><div class="trilho"><i data-w="' + (base / mx * 100) + '%" style="background:#5b6478"></i></div></div><b>' + fmt(voce) + '<br><span class="mut">' + fmt(base) + '</span></b></div>'; };
    var box = $('#placar'); box.hidden = false; box.style.setProperty('--c', med[2]);
    box.innerHTML = '<div class="medalha">' + med[0] + '</div><div><h3>' + med[1] + ' · ' + p + ' pontos</h3>' +
      '<p class="mut" style="margin:0 0 10px">Pontos = quanto você reduziu o tempo de contas nas mãos do golpista, comparado a não reagir. ' + (ct != null ? 'Ataque contido às <b style="color:var(--text)">' + hora(ct) + '</b>.' : 'O ataque não foi totalmente contido até as 12:00 (falta bloquear o link, remover os e-mails ou redefinir senhas).') + '</p>' +
      linha('Senhas roubadas', C.ev.senha.length, BASE.senha.length, '#f87171') + linha('Min. de conta exposta', Math.round(C.ev.dano), Math.round(BASE.dano), '#a78bfa') + linha('Cliques', C.ev.clicou.length, BASE.clicou.length, '#fbbf24') +
      '<p class="mut" style="margin:6px 0 10px">Barra colorida: você · barra cinza: sem nenhuma reação.</p><button class="btn small primary" id="levarRoteiro">Levar este incidente ao roteiro de resposta →</button></div>';
    larguras(box);
    var melhor = est.campanha && est.campanha.melhor || 0;
    est.campanha = { feita: true, ultima: p, melhor: Math.max(melhor, p), contencao: ct }; salvar(); sugestao();
    toast('🏁 Fim da manhã simulada', med[1] + ': ' + p + ' pontos.' + (p > melhor && melhor ? ' Novo recorde!' : ''), med[2], 6500);
  }
  $('#placar').addEventListener('click', function (e) {
    if (e.target.id !== 'levarRoteiro') return;
    var hoje = new Date(), base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 9, 0);
    var em = function (m) { return new Date(base.getTime() + m * 60000).toISOString(); };
    var d0 = C.ev.denuncia[0] ? C.ev.denuncia[0].t : 5;
    var r = PH.analisar(PH.EXEMPLOS.filter(function (x) { return x.id === 'nuvem'; })[0].raw);
    novoRoteiro('Campanha de phishing "caixa de correio cheia"', localDe(new Date(base.getTime() + d0 * 60000)), textoIocs(r), 'campanha');
    var mapa = { bloquear: 'c1', remover: 'c2', link: 'c3', alerta: 'm1' };
    Object.keys(mapa).forEach(function (k) { if (C.A[k] != null) est.roteiro.passos[mapa[k]] = em(C.A[k]); });
    if (C.A.senhas.length) est.roteiro.passos.c4 = em(C.A.senhas[0]);
    salvar(); abrirAba('roteiro'); toast('🧭 Roteiro preenchido', 'As ações da campanha viraram etapas concluídas, com horário.', '#38bdf8');
  });

  /* =================== 3. Treinamento =================== */
  var Q = null;
  function quizInicio() {
    var q = est.quiz;
    $('#quizBox').innerHTML = '<div class="q-fim"><div style="font-size:56px">🎣</div><h2 style="margin:6px 0">É phishing ou é legítimo?</h2>' +
      '<p class="mut" style="font-size:14px;max-width:560px;margin:0 auto 16px">10 e-mails, 30 segundos para cada. Passe o mouse nos links para ver o destino real, como num leitor de e-mail de verdade. No fim, a explicação de cada um.</p>' +
      (q ? '<p class="mut">Última: <b style="color:var(--text)">' + q.ultimo + '/10</b> · recorde: <b style="color:var(--text)">' + q.melhor + '/10</b></p>' : '') +
      '<button class="btn primary" id="qComecar" style="margin-top:6px">Começar o treinamento →</button></div>';
  }
  $('#quizBox').addEventListener('click', function (e) {
    if (e.target.id === 'qComecar' || e.target.id === 'qDeNovo') quizComecar();
    else if (e.target.closest('[data-resp]')) quizResponder(e.target.closest('[data-resp]').getAttribute('data-resp'));
    else if (e.target.id === 'qProx') quizProx();
    else if (e.target.closest('.qlink')) { var u = e.target.closest('.qlink').getAttribute('data-url'); toast('🖱️ Você clicou no link', 'Num e-mail real, isso abriria ' + esc(PH.defang(u)) + '. Na dúvida, não clique: passe o mouse e confira.', '#fbbf24', 6000); }
  });
  $('#quizBox').addEventListener('mouseover', function (e) { var l = e.target.closest('.qlink'), sb = $('#qStatus'); if (sb) sb.textContent = l ? l.getAttribute('data-url') : ''; });
  function quizComecar() {
    var ordem = PH.EXEMPLOS.map(function (x, i) { return i; });
    for (var i = ordem.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = ordem[i]; ordem[i] = ordem[j]; ordem[j] = t; }
    Q = { ordem: ordem, i: 0, acertos: 0, seq: 0, melhorSeq: 0, res: [], t0: 0, tm: 0 };
    quizPergunta();
  }
  function quizPergunta() {
    var ex = PH.EXEMPLOS[Q.ordem[Q.i]], r = PH.analisar(ex.raw); Q.r = r; Q.ex = ex; Q.respondida = false;
    var corpo = esc(r.corpo);
    r.links.forEach(function (l) { if (!l.texto) return; var k = corpo.indexOf(esc(l.texto)); var tag = '<span class="qlink" data-url="' + esc(l.url) + '">' + esc(l.texto) + '</span>'; if (k >= 0) corpo = corpo.slice(0, k) + tag + corpo.slice(k + esc(l.texto).length); else corpo += '\n' + tag; });
    $('#quizBox').innerHTML = '<div class="q-topo"><div class="q-prog">' + Q.ordem.map(function (x, k) { return '<i class="' + (k < Q.i ? (Q.res[k] ? 'ok' : 'erro') : k === Q.i ? 'atual' : '') + '"></i>'; }).join('') + '</div>' +
      '<span class="q-placar">✔ ' + Q.acertos + ' · 🔥 ' + Q.seq + ' · <span id="qSeg">30</span> s</span></div>' +
      '<div class="q-tempo"><i id="qBarra" style="width:100%"></i></div>' +
      '<div class="cliente" id="qCarta"><div class="cc"><b>' + esc(r.assunto) + '</b><small>' + esc(r.nome || r.deEmail) + ' &lt;' + esc(r.deEmail) + '&gt; · para ' + esc(r.para) + '</small></div>' +
      '<div class="cb">' + corpo + '</div>' + r.anexos.map(function (a) { return '<span class="anx">📎 ' + esc(a.nome) + '</span>'; }).join('') +
      '<div class="statusbar" id="qStatus"></div></div>' +
      '<div class="q-botoes" id="qBotoes"><button class="btn" data-resp="phishing">🎣 É phishing</button><button class="btn" data-resp="legitimo">✅ É legítimo</button></div><div id="qResp"></div>';
    Q.t0 = performance.now(); clearInterval(Q.tm);
    Q.tm = setInterval(function () {
      var rest = Math.max(0, 30 - (performance.now() - Q.t0) / 1000);
      var s = $('#qSeg'), b = $('#qBarra'); if (!s) { clearInterval(Q.tm); return; }
      s.textContent = Math.ceil(rest); b.style.width = (rest / 30 * 100) + '%'; b.style.background = rest < 8 ? 'var(--bad)' : rest < 15 ? 'var(--warn)' : 'var(--accent)';
      if (rest <= 0) quizResponder(null);
    }, 200);
  }
  function quizResponder(resp) {
    if (Q.respondida) return; Q.respondida = true; clearInterval(Q.tm);
    var certo = resp === Q.ex.rotulo; Q.res.push(certo);
    if (certo) { Q.acertos++; Q.seq++; Q.melhorSeq = Math.max(Q.melhorSeq, Q.seq); } else { Q.seq = 0; var c = $('#qCarta'); c.classList.add('chacoalha'); }
    $$('#qBotoes .btn').forEach(function (b) { b.disabled = true; if (b.getAttribute('data-resp') === Q.ex.rotulo) b.classList.add('primary'); });
    var motivos = Q.r.indicadores.filter(function (i) { return Q.ex.rotulo === 'phishing' ? i.peso > 0 : i.peso <= 0 || i.id === 'pixel'; }).sort(function (a, b) { return Math.abs(b.peso) - Math.abs(a.peso); }).slice(0, 3);
    if (Q.ex.rotulo === 'legitimo' && !motivos.length) motivos = [{ titulo: 'Remetente e links do domínio oficial', exp: 'Nada pede dados, pagamento ou pressa.' }];
    var cor = certo ? '#34d399' : '#f87171';
    $('#qResp').innerHTML = '<div class="q-resp" style="--c:' + cor + '"><h4>' + (resp === null ? '⏰ Tempo esgotado! ' : certo ? '✔ Acertou! ' : '✘ Não foi dessa vez. ') + 'Era ' + (Q.ex.rotulo === 'phishing' ? 'phishing' : 'legítimo') + '.</h4>' +
      '<ul>' + motivos.map(function (m) { return '<li><b>' + esc(m.titulo) + '.</b> ' + esc(m.exp) + '</li>'; }).join('') + '</ul>' +
      '<button class="btn small primary" id="qProx">' + (Q.i < Q.ordem.length - 1 ? 'Próximo e-mail →' : 'Ver resultado →') + '</button></div>';
    $('.q-placar').innerHTML = '✔ ' + Q.acertos + ' · 🔥 ' + Q.seq;
  }
  function quizProx() { Q.i++; if (Q.i < Q.ordem.length) quizPergunta(); else quizFim(); }
  function quizFim() {
    var n = Q.acertos, msg = n === 10 ? 'Perfeito! Olho de analista.' : n >= 8 ? 'Muito bom! Poucos golpes passariam por você.' : n >= 6 ? 'Bom começo. Revise os sinais que escaparam.' : 'Atenção: vale refazer e prestar atenção nos links e remetentes.';
    var melhor = est.quiz ? est.quiz.melhor : 0;
    est.quiz = { ultimo: n, melhor: Math.max(melhor, n), seq: Q.melhorSeq }; salvar(); sugestao();
    $('#quizBox').innerHTML = '<div class="q-fim"><div class="grande" style="color:' + (n >= 8 ? 'var(--ok)' : n >= 6 ? 'var(--warn)' : 'var(--bad)') + '"><span id="qN">0</span>/10</div><h2 style="margin:4px 0">' + msg + '</h2>' +
      '<p class="mut">Maior sequência: ' + Q.melhorSeq + ' · recorde: ' + est.quiz.melhor + '/10' + (n > melhor && melhor ? ' · novo recorde! 🎉' : '') + '</p>' +
      '<div class="q-prog" style="justify-content:center;margin:12px 0">' + Q.res.map(function (x) { return '<i class="' + (x ? 'ok' : 'erro') + '"></i>'; }).join('') + '</div>' +
      '<button class="btn primary" id="qDeNovo">Treinar de novo ↺</button></div>';
    contar($('#qN'), n, 900);
    if (n >= 8 && !REDUZ) confete();
  }
  function confete() {
    var cores = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f87171'];
    for (var i = 0; i < 70; i++) { var c = document.createElement('i'); c.className = 'confete'; c.style.left = Math.random() * 100 + 'vw'; c.style.background = cores[i % 5]; c.style.animationDelay = Math.random() * .6 + 's'; c.style.animationDuration = 1.2 + Math.random() + 's'; document.body.appendChild(c); setTimeout(function (x) { x.remove(); }.bind(null, c), 2600); }
  }

  /* =================== 4. Roteiro de resposta =================== */
  var FASES = [
    { nome: 'Conter', passos: [['c1', 'Bloquear o remetente e o domínio no gateway de e-mail'], ['c2', 'Remover a mensagem de todas as caixas'], ['c3', 'Bloquear URLs e IPs no proxy e no DNS'], ['c4', 'Redefinir senhas e encerrar sessões das contas que digitaram dados'], ['c5', 'Isolar máquinas que abriram anexos']] },
    { nome: 'Erradicar', passos: [['e1', 'Buscar outros destinatários e variações da campanha'], ['e2', 'Revisar regras de encaminhamento criadas nas caixas comprometidas'], ['e3', 'Revisar os logins das contas afetadas (veja o Mini-SOC)'], ['e4', 'Confirmar MFA ativo nas contas afetadas']] },
    { nome: 'Comunicar', passos: [['m1', 'Avisar os colaboradores sobre o golpe'], ['m2', 'Decidir sobre a comunicação à ANPD e aos titulares'], ['m3', 'Decidir sobre a comunicação à Anatel'], ['m4', 'Registrar o incidente no controle interno']] },
    { nome: 'Aprender', passos: [['l1', 'Identificar a causa raiz'], ['l2', 'Adicionar os IOCs aos filtros e listas de bloqueio'], ['l3', 'Treinamento direcionado para quem clicou'], ['l4', 'Aprovar o relatório pós-incidente']] }
  ];
  var TOTAL = FASES.reduce(function (s, f) { return s + f.passos.length; }, 0);
  var FERIADOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
  var MOVEIS = ['2026-04-03', '2027-03-26', '2028-04-14'];
  function util(d) { var w = d.getDay(), md = pad(d.getMonth() + 1) + '-' + pad(d.getDate()), iso = d.getFullYear() + '-' + md; return w !== 0 && w !== 6 && FERIADOS.indexOf(md) < 0 && MOVEIS.indexOf(iso) < 0; }
  function prazoUteis(ini, n) { var d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate()); while (n > 0) { d.setDate(d.getDate() + 1); if (util(d)) n--; } d.setHours(23, 59, 59); return d; }
  function localDe(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function agoraLocal() { return localDe(new Date()); }
  function novoRoteiro(nome, inicio, iocsTxt, origem) { est.roteiro = { nome: nome, inicio: inicio, arv: {}, passos: {}, iocs: iocsTxt || '', origem: origem, relatorio: false }; salvar(); renderRoteiro(); }
  function rot() { if (!est.roteiro) novoRoteiro('Incidente de phishing', agoraLocal(), '', 'manual'); return est.roteiro; }
  function dur(ms) { var neg = ms < 0; ms = Math.abs(ms); var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return (neg ? '-' : '') + (d ? d + 'd ' : '') + pad(h) + 'h ' + pad(m) + 'min'; }
  function relogios() {
    var R = rot(), ini = new Date(R.inicio), agora = new Date(), a = R.arv;
    var anpd = a.dados === 'sim' && a.risco === 'sim', anatel = a.telecom === 'sim', pz = prazoUteis(ini, 3), falta = pz - agora;
    var dataBr = function (d) { return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
    $('#relogios').innerHTML =
      '<div class="rel" style="--c:#38bdf8"><small>⏱️ Desde a detecção</small><b>' + dur(agora - ini) + '</b><span>início ' + dataBr(ini) + '</span></div>' +
      '<div class="rel' + (anpd ? '' : ' inativo') + '" style="--c:' + (falta < 0 ? '#f87171' : falta < 864e5 ? '#fbbf24' : '#a78bfa') + '"><small>🏛️ ANPD e titulares · 3 dias úteis</small><b>' + (anpd ? (falta < 0 ? 'vencido há ' + dur(-falta) : dur(falta)) : 'não se aplica') + '</b><span>' + (anpd ? 'prazo ' + dataBr(pz) + ' (Res. CD/ANPD 15/2024)' : a.dados ? 'sem risco relevante: registrar internamente' : 'responda a árvore') + '</span></div>' +
      '<div class="rel' + (anatel ? '' : ' inativo') + '" style="--c:#fbbf24"><small>📡 Anatel · incidente relevante</small><b>' + (anatel ? 'comunicar' : 'não se aplica') + '</b><span>' + (anatel ? 'seguir o procedimento da Anatel (Res. 740/2020)' : a.telecom ? 'sem impacto em telecom' : 'responda a árvore') + '</span></div>';
  }
  function arvore() {
    var a = rot().arv, no = function (k, txt, opc, ativo) {
      return '<div class="no' + (ativo ? ' ativo' : ' inativo') + '"><p>' + txt + '</p><div class="opc">' + opc.map(function (o) { return '<button data-k="' + k + '" data-v="' + o[0] + '"' + (a[k] === o[0] ? ' class="sel"' : '') + (ativo ? '' : ' disabled') + '>' + o[1] + '</button>'; }).join('') + '</div></div>';
    };
    var fim = function (cor, t, s) { return '<div class="no fim ativo" style="--c:' + cor + '"><b>' + t + '</b><p class="mut" style="margin:4px 0 0">' + s + '</p></div>'; };
    var h = no('dados', '1. O incidente envolveu <b>dados pessoais</b>? (ex.: contas com acesso a dados de clientes ou colaboradores)', [['sim', 'Sim'], ['nao', 'Não'], ['talvez', 'Ainda não sei']], true);
    if (a.dados === 'sim') {
      h += '<div class="seta">↓</div>' + no('risco', '2. Pode causar <b>risco ou dano relevante</b> aos titulares? (dados sensíveis, financeiros ou de autenticação, muitos titulares…)', [['sim', 'Sim'], ['nao', 'Não']], true);
      if (a.risco === 'sim') h += '<div class="seta">↓</div>' + fim('#a78bfa', '🏛️ Comunicar a ANPD e os titulares em até 3 dias úteis', 'Res. CD/ANPD nº 15/2024. O relógio acima já está contando.');
      else if (a.risco === 'nao') h += '<div class="seta">↓</div>' + fim('#34d399', '📝 Registrar o incidente internamente', 'Mesmo sem comunicação, o registro deve ser mantido (Res. CD/ANPD nº 15/2024).');
    } else if (a.dados === 'talvez') h += '<div class="seta">↓</div>' + fim('#fbbf24', '🔎 Investigar primeiro', 'Descubra o que as contas comprometidas acessavam. O prazo conta da ciência do incidente.');
    h += '<div class="seta">·</div>' + no('telecom', '3. Afetou <b>serviços de telecomunicações</b>, a rede ou sistemas que dão suporte a eles?', [['sim', 'Sim'], ['nao', 'Não']], true);
    if (a.telecom === 'sim') h += '<div class="seta">↓</div>' + fim('#fbbf24', '📡 Possível incidente relevante: comunicar à Anatel', 'Conforme o procedimento da agência (Res. nº 740/2020) e o plano de resposta.');
    $('#arvore').innerHTML = h;
  }
  $('#arvore').addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]'); if (!b) return; var R = rot(), k = b.getAttribute('data-k');
    R.arv[k] = b.getAttribute('data-v'); if (k === 'dados' && R.arv.dados !== 'sim') delete R.arv.risco;
    if (k === 'risco' || (k === 'dados' && R.arv.dados === 'nao')) R.passos.m2 = R.passos.m2 || new Date().toISOString();
    if (k === 'telecom') R.passos.m3 = R.passos.m3 || new Date().toISOString();
    salvar(); renderRoteiro();
  });
  var justFeito = null;
  function etapas() {
    var R = rot(), feitos = Object.keys(R.passos).length, C2 = 2 * Math.PI * 18;
    $('#anel').innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="#1f2a3d" stroke-width="5"/><circle class="arco" cx="22" cy="22" r="18" fill="none" stroke="#34d399" stroke-width="5" stroke-linecap="round" transform="rotate(-90 22 22)" stroke-dasharray="' + C2 + '" stroke-dashoffset="' + C2 * (1 - feitos / TOTAL) + '"/></svg>' + feitos + '/' + TOTAL;
    $('#etapas').innerHTML = FASES.map(function (f) {
      var n = f.passos.filter(function (p) { return R.passos[p[0]]; }).length;
      return '<div class="fase"><h4><span>' + f.nome + '</span><span>' + n + '/' + f.passos.length + '</span></h4>' + f.passos.map(function (p) {
        var t = R.passos[p[0]];
        return '<label class="passo' + (t ? ' ok' : '') + (justFeito === p[0] ? ' just' : '') + '"><input type="checkbox" data-p="' + p[0] + '"' + (t ? ' checked' : '') + '><span>' + (p[0] === 'e3' ? 'Revisar os logins das contas afetadas (<a href="../detectar/">veja o Mini-SOC</a>)' : esc(p[1])) + '</span><small>' + (t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '') + '</small></label>';
      }).join('') + '</div>';
    }).join('');
    justFeito = null;
    var pend = TOTAL - feitos; $('#contRot').textContent = pend; $('#contRot').hidden = !est.roteiro || !pend;
  }
  $('#etapas').addEventListener('change', function (e) {
    var id = e.target.getAttribute('data-p'); if (!id) return; var R = rot();
    if (e.target.checked) { R.passos[id] = new Date().toISOString(); justFeito = id; } else delete R.passos[id];
    salvar(); renderRoteiro();
    if (Object.keys(R.passos).length === TOTAL) toast('🏁 Todas as etapas concluídas', 'Baixe o relatório para fechar as lições aprendidas.', '#34d399');
  });
  function relatorio() {
    var R = rot(), a = R.arv, ini = new Date(R.inicio), l = [];
    var nomeP = {}; FASES.forEach(function (f) { f.passos.forEach(function (p) { nomeP[p[0]] = f.nome + ': ' + p[1]; }); });
    l.push('# Relatório pós-incidente', '', '**Incidente:** ' + R.nome, '**Detectado em:** ' + ini.toLocaleString('pt-BR'), '**Etapas concluídas:** ' + Object.keys(R.passos).length + ' de ' + TOTAL, '');
    l.push('## Decisões de comunicação');
    l.push('- Dados pessoais envolvidos: ' + ({ sim: 'sim', nao: 'não', talvez: 'em apuração' }[a.dados] || 'não avaliado'));
    if (a.dados === 'sim') l.push('- Risco ou dano relevante: ' + ({ sim: 'sim → comunicar ANPD e titulares até ' + prazoUteis(ini, 3).toLocaleDateString('pt-BR') + ' (Res. CD/ANPD 15/2024)', nao: 'não → registro interno' }[a.risco] || 'não avaliado'));
    l.push('- Impacto em serviços de telecomunicações: ' + ({ sim: 'sim → comunicar à Anatel conforme o procedimento da agência', nao: 'não' }[a.telecom] || 'não avaliado'), '');
    l.push('## Linha do tempo');
    var ts = Object.keys(R.passos).map(function (k) { return [R.passos[k], k]; }).sort();
    if (ts.length) ts.forEach(function (x) { l.push('- ' + new Date(x[0]).toLocaleString('pt-BR') + ' · ' + nomeP[x[1]]); }); else l.push('- (nenhuma etapa concluída)');
    var pend = []; FASES.forEach(function (f) { f.passos.forEach(function (p) { if (!R.passos[p[0]]) pend.push('- [ ] ' + f.nome + ': ' + p[1]); }); });
    if (pend.length) { l.push('', '## Pendências'); l = l.concat(pend); }
    l.push('', '## Indicadores de comprometimento', '```', R.iocs || '(nenhum: analise o e-mail na aba Analisador e use "Abrir roteiro de resposta")', '```');
    return l.join('\n');
  }
  function renderRoteiro() {
    var R = rot();
    $('#incNome').value = R.nome; $('#incInicio').value = R.inicio;
    relogios(); arvore(); etapas(); $('#previaRel').textContent = relatorio(); sugestao();
  }
  $('#incNome').addEventListener('input', function () { rot().nome = this.value; salvar(); $('#previaRel').textContent = relatorio(); });
  $('#incInicio').addEventListener('change', function () { if (!this.value) return; rot().inicio = this.value; salvar(); renderRoteiro(); });
  $('#baixarRel').addEventListener('click', function () { baixar('relatorio-pos-incidente.md', relatorio(), 'text/markdown;charset=utf-8'); rot().relatorio = true; salvar(); sugestao(); });
  $('#zerarRot').addEventListener('click', function () { novoRoteiro('Incidente de phishing', agoraLocal(), '', 'manual'); toast('Novo incidente', 'Roteiro zerado.', '#38bdf8', 2500); });
  setInterval(function () { if (!$('#roteiro').hidden) relogios(); }, 30000);

  /* =================== Governar =================== */
  function sugestao() {
    var q = est.quiz, c = est.campanha, R = est.roteiro;
    var n3 = q && q.melhor >= 9 && c && c.melhor >= 55 ? 3 : (q && q.melhor >= 7) || (c && c.feita) ? 2 : q ? 1 : 0;
    var feitos = R ? Object.keys(R.passos).length : 0, apr = R && ['l1', 'l2', 'l3', 'l4'].every(function (k) { return R.passos[k]; });
    var n4 = apr && R.relatorio ? 3 : feitos >= TOTAL / 2 ? 2 : feitos ? 1 : 0;
    var atual = {}; try { var g = JSON.parse(localStorage.getItem(CC.STORAGE)); if (g && g.respostas) atual = g.respostas; } catch (e) {}
    var resp = function (id) { return typeof atual[id] === 'number' ? 'Sua resposta atual no Governar é <b style="color:var(--text)">' + atual[id] + ' · ' + CC.NIVEIS[atual[id]].nome + '</b>.' : 'Você ainda não respondeu o ' + id + ' no Governar.'; };
    $('#sugestao').innerHTML = '<h3 style="margin-bottom:8px">Sugestão para o Governar</h3>' +
      '<div class="sug"><div class="nv">' + n3 + '</div><div style="flex:1;min-width:240px"><b>PR-3 · Conscientização e treinamento</b><p class="mut" style="margin:4px 0 0">' +
      (q ? 'Recorde no treinamento: ' + q.melhor + '/10. ' : 'Treinamento ainda não feito. ') + (c && c.feita ? 'Simulação de campanha feita (recorde ' + c.melhor + ' pontos). ' : 'Simulação de campanha ainda não feita. ') +
      'Isso indica nível <b style="color:var(--text)">' + n3 + ' · ' + CC.NIVEIS[n3].nome + '</b> (3 pede 9/10 no treinamento e 55 pontos na campanha). ' + resp('PR-3') + '</p></div></div>' +
      '<div class="sug"><div class="nv">' + n4 + '</div><div style="flex:1;min-width:240px"><b>RS-4 · Análise e lições aprendidas</b><p class="mut" style="margin:4px 0 0">' + feitos + ' de ' + TOTAL + ' etapas do roteiro concluídas' + (apr ? ', lições aprendidas fechadas' : '') + (R && R.relatorio ? ' e relatório baixado' : '') + '. Isso indica nível <b style="color:var(--text)">' + n4 + ' · ' + CC.NIVEIS[n4].nome + '</b> (3 pede todas as etapas de Aprender e o relatório). ' + resp('RS-4') + '</p></div></div>' +
      '<p class="mut" style="margin:10px 0 0">A sugestão não altera suas respostas. O nível 4 exige medição contínua, que este laboratório não comprova. <a href="../governar/#questionario">Abrir o Governar →</a></p>';
  }

  /* =================== Abas =================== */
  function abrirAba(aba, inicio) {
    if (!document.getElementById(aba) || !$('[data-aba="' + aba + '"]')) aba = 'analisar';
    $$('#abas button').forEach(function (b) { b.classList.toggle('ativa', b.getAttribute('data-aba') === aba); });
    $$('.aba').forEach(function (s) { s.hidden = s.id !== aba; });
    if (!inicio) history.replaceState(null, '', '#' + aba);
    if (aba !== 'campanha' && C.rodando) pausarCamp();
    if (aba === 'roteiro') renderRoteiro();
    if (aba === 'quiz' && (!Q || !$('#quizBox').innerHTML)) quizInicio();
    if (aba === 'campanha') grafCamp();
  }
  $('#abas').addEventListener('click', function (e) { var b = e.target.closest('[data-aba]'); if (b) abrirAba(b.getAttribute('data-aba')); });

  montarKpis(); reiniciarCamp(); quizInicio(); sugestao();
  if (est.roteiro) { var pend = TOTAL - Object.keys(est.roteiro.passos).length; $('#contRot').textContent = pend; $('#contRot').hidden = !pend; }
  abrirAba((location.hash || '#analisar').slice(1), true);
  window.RS_ = { C: C, BASE: BASE, simular: simular, est: est, get atual() { return atual; } };
})();
