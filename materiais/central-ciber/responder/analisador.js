/* Responder · leitor de e-mail (MIME), indicadores de phishing e exemplos fictícios.
   Tudo roda no navegador: nada é enviado a servidor nenhum. */
(function () {
  'use strict';
  var PH = window.PH = {};

  /* ---------- bytes e codificações ---------- */
  function bytesDeBin(bin) { var u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i) & 255; return u; }
  function b64Bytes(s) { try { return bytesDeBin(atob(s.replace(/[^A-Za-z0-9+/=]/g, ''))); } catch (e) { return new Uint8Array(0); } }
  function qpBytes(s, cabecalho) {
    if (cabecalho) s = s.replace(/_/g, ' ');
    s = s.replace(/=\r?\n/g, '');
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === '=' && /^[0-9A-Fa-f]{2}$/.test(s.substr(i + 1, 2))) { out.push(parseInt(s.substr(i + 1, 2), 16)); i += 2; }
      else { var cc = s.charCodeAt(i); if (cc < 128) out.push(cc); else { var u = new TextEncoder().encode(c); for (var k = 0; k < u.length; k++) out.push(u[k]); } }
    }
    return new Uint8Array(out);
  }
  function decod(bytes, cs) { try { return new TextDecoder((cs || 'utf-8').trim().toLowerCase()).decode(bytes); } catch (e) { return new TextDecoder('utf-8').decode(bytes); } }
  function palavrasCod(s) {
    if (!s) return '';
    s = s.replace(/(=\?[^?]+\?[BbQq]\?[^?]*\?=)\s+(?==\?)/g, '$1');
    return s.replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, function (m, cs, enc, txt) {
      return decod(enc.toUpperCase() === 'B' ? b64Bytes(txt) : qpBytes(txt, true), cs);
    });
  }
  PH.palavrasCod = palavrasCod;

  /* ---------- MIME ---------- */
  function cabecalhos(bloco) {
    var linhas = bloco.split('\n'), h = [];
    linhas.forEach(function (l) {
      if (/^[ \t]/.test(l) && h.length) h[h.length - 1][1] += ' ' + l.trim();
      else { var m = l.match(/^([!-9;-~]+):\s?(.*)$/); if (m) h.push([m[1].toLowerCase(), m[2]]); }
    });
    return h;
  }
  function param(v, nome) {
    var m = (v || '').match(new RegExp(nome + '\\*?=\\s*(?:"([^"]*)"|([^;\\s]+))', 'i'));
    if (!m) return '';
    var r = m[1] != null ? m[1] : m[2];
    if (/^[\w-]+''/.test(r)) { try { r = decodeURIComponent(r.replace(/^[\w-]+''/, '')); } catch (e) {} }
    return palavrasCod(r);
  }
  function separar(raw) {
    var i = raw.indexOf('\n\n');
    return i < 0 ? { cab: raw, corpo: '' } : { cab: raw.slice(0, i), corpo: raw.slice(i + 2) };
  }
  function lerParte(raw, saida, prof) {
    var s = separar(raw), h = cabecalhos(s.cab), get = function (n) { for (var i = 0; i < h.length; i++) if (h[i][0] === n) return h[i][1]; return ''; };
    var ct = get('content-type') || 'text/plain', tipo = ct.split(';')[0].trim().toLowerCase(), cte = get('content-transfer-encoding').trim().toLowerCase();
    if (/^multipart\//.test(tipo) && prof < 8) {
      var b = param(ct, 'boundary');
      if (b) {
        var partes = s.corpo.split(new RegExp('^--' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:--)?[ \\t]*$', 'm'));
        partes.slice(1).forEach(function (p) { p = p.replace(/^\n/, ''); if (p.trim()) lerParte(p, saida, prof + 1); });
        return;
      }
    }
    var bytes = cte === 'base64' ? b64Bytes(s.corpo) : cte === 'quoted-printable' ? qpBytes(s.corpo) : new TextEncoder().encode(s.corpo);
    var disp = get('content-disposition'), nomeArq = param(disp, 'filename') || param(ct, 'name');
    if (nomeArq || /^attachment/i.test(disp) || !/^text\//.test(tipo) && !/^message\//.test(tipo)) {
      saida.anexos.push({ nome: nomeArq || '(sem nome)', tipo: tipo, tamanho: bytes.length, bytes: bytes });
    } else if (tipo === 'text/html') saida.html += decod(bytes, param(ct, 'charset'));
    else saida.texto += decod(bytes, param(ct, 'charset'));
  }
  PH.ler = function (raw) {
    raw = String(raw || '').replace(/\r\n?/g, '\n').replace(/^\s+/, '');
    var temCab = /^[!-9;-~]+:[ \t]/.test(raw.split('\n')[0]);
    var msg = { cab: [], texto: '', html: '', anexos: [], temCab: temCab };
    if (!temCab) { if (/<(html|body|a|p|div|table)\b/i.test(raw)) msg.html = raw; else msg.texto = raw; return msg; }
    var s = separar(raw);
    msg.cab = cabecalhos(s.cab).map(function (x) { return [x[0], palavrasCod(x[1])]; });
    lerParte(raw, msg, 0);
    return msg;
  };

  /* ---------- utilidades de domínio ---------- */
  var SLD2 = /\.(com|net|org|gov|edu|mil|art|blog|eco|ind|inf|jus|leg|mp|nom|tv)\.(br)$|\.(co|com|org|gov|ac)\.(uk|jp|nz|za|in)$/i;
  function host(u) { try { return new URL(u).hostname.toLowerCase(); } catch (e) { return ''; } }
  function registravel(d) {
    d = (d || '').toLowerCase().replace(/\.$/, '');
    var p = d.split('.'); if (p.length <= 2) return d;
    return p.slice(SLD2.test(d) ? -3 : -2).join('.');
  }
  function rotulo(d) { return registravel(d).split('.')[0]; }
  function dominioDe(end) { var m = String(end || '').match(/@([A-Za-z0-9.\-]+)/); return m ? m[1].toLowerCase() : ''; }
  function emailDe(v) { var m = String(v || '').match(/<([^>]+)>/); return (m ? m[1] : String(v || '').trim()).toLowerCase(); }
  function nomeDe(v) { var m = String(v || '').match(/^\s*"?([^"<]*?)"?\s*</); return m ? m[1].trim() : ''; }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 3) return 9;
    var d = []; for (var i = 0; i <= a.length; i++) { d[i] = [i]; } for (var j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function normaliza(s) { return s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/-/g, ''); }
  PH.registravel = registravel;

  // marcas conhecidas: as fictícias dos exemplos e grandes marcas reais (só para comparar, nunca para imitar)
  PH.CONHECIDOS = [
    { nome: 'Telco Exemplo', dom: 'telcoexemplo.example' }, { nome: 'Banco Exemplo', dom: 'bancoexemplo.example' },
    { nome: 'NuvemOffice', dom: 'nuvemoffice.example' }, { nome: 'EntregaJá', dom: 'entregaja.example' },
    { nome: 'Google', dom: 'google.com' }, { nome: 'Microsoft', dom: 'microsoft.com' }, { nome: 'Apple', dom: 'apple.com' },
    { nome: 'PayPal', dom: 'paypal.com' }, { nome: 'Itaú', dom: 'itau.com.br' }, { nome: 'Banco do Brasil', dom: 'bb.com.br' },
    { nome: 'Caixa', dom: 'caixa.gov.br' }, { nome: 'Correios', dom: 'correios.com.br' }, { nome: 'Nubank', dom: 'nubank.com.br' },
    { nome: 'Mercado Livre', dom: 'mercadolivre.com.br' }, { nome: 'gov.br', dom: 'gov.br' }, { nome: 'Netflix', dom: 'netflix.com' }
  ];
  var FREEMAIL = /^(gmail\.com|hotmail\.com|outlook\.com|live\.com|yahoo\.com(\.br)?|bol\.com\.br|uol\.com\.br|icloud\.com|proton\.me|freemail\.test)$/i;
  var ENCURTADORES = /^(bit\.ly|tinyurl\.com|cutt\.ly|is\.gd|t\.co|goo\.gl|ow\.ly|rebrand\.ly|shorturl\.at|encurta\.test|rb\.gy|tiny\.cc)$/i;
  var TLD_RISCO = /\.(zip|mov|xyz|top|click|rest|country|gq|tk|ml|cf|ga|work|support|cam|icu|buzz|monster|sbs|cfd|lol)$/i;
  var EXT_RISCO = /\.(exe|scr|js|jse|vbs|vbe|bat|cmd|ps1|iso|img|vhd|lnk|hta|html?|svg|docm|xlsm|pptm|one|jar|msi|wsf|cpl|reg)$/i;

  function parecido(d) {
    d = (d || '').toLowerCase(); if (!d) return null;
    var reg = registravel(d), rot = rotulo(d), nrot = normaliza(rot);
    for (var i = 0; i < PH.CONHECIDOS.length; i++) {
      var k = PH.CONHECIDOS[i], kr = registravel(k.dom), kl = rotulo(k.dom);
      if (reg === kr || d === k.dom) return null;
      if (kl.length < 4) continue;
      var motivo = null;
      if (rot === kl) motivo = 'usa o nome "' + kl + '" com outra terminação (' + reg + ')';
      else if (nrot === normaliza(kl)) motivo = 'troca letras parecidas para imitar "' + k.dom + '"';
      else if (kl.length >= 5 && lev(rot, kl) <= 2) motivo = 'difere de "' + k.dom + '" por ' + lev(rot, kl) + ' letra(s)';
      else if (rot.indexOf(kl) >= 0 && rot !== kl) motivo = 'junta "' + kl + '" com outras palavras';
      else if (d.split('.').slice(0, -2).some(function (p) { return p === kl || p.indexOf(kl) >= 0; })) motivo = 'põe "' + kl + '" no começo de um domínio de terceiros';
      if (motivo) return { dominio: d, marca: k.nome, oficial: k.dom, motivo: motivo };
    }
    return null;
  }
  PH.parecido = parecido;

  /* ---------- indicadores ---------- */
  // cada indicador: id, peso, cat (cabecalho|link|anexo|texto), titulo, explicacao, tecnica ATT&CK
  PH.TECNICAS = {
    'T1566.001': 'Phishing com anexo malicioso', 'T1566.002': 'Phishing com link malicioso', 'T1598': 'Phishing para coletar informações (credenciais)',
    'T1656': 'Personificação (fingir ser alguém de confiança)', 'T1534': 'Phishing interno / BEC'
  };
  // \b do JavaScript não entende acentos: usa fronteiras próprias
  function P(corpo, flags) { return new RegExp('(?<![\\wÀ-ÿ])(?:' + corpo + ')(?![\\wÀ-ÿ])', flags || 'gi'); }
  var RX = {
    urgencia: P('urgente|urgência|imediatamente|em (até )?\\d+ ?h(oras)?|últim[oa] aviso|prazo final|ainda hoje|expira(m|r|rá|ção)?|o quanto antes'),
    ameaca: P('bloquead[oa]s?|bloqueio|suspens[ãa]o|suspen(sa|so|der|deremos)|cancelad[oa]s?|cancelamento|multa|protesto|negativa(do|ção)|desativad[oa]'),
    credenciais: P('senha|token|c[óo]digo de (verificação|seguran[çc]a)|confirm(e|ar) (seus|os) dados|atualiz(e|ar) (seu|o) cadastro|valid(e|ar) (sua|a) conta|fa[çc]a login|reative|regularize|regularizar|informe (seu|o) cpf'),
    dinheiro: P('pix|chave pix|transfer[êe]ncia|boleto|pagamento pendente|dep[óo]sito|taxa de libera[çc][ãa]o|ted'),
    premio: P('parab[ée]ns|voc[êe] ganhou|pr[êe]mio|sorteado|resgate (seu|o)|b[ôo]nus exclusivo'),
    generica: P('prezado cliente|caro usu[áa]rio|prezado usu[áa]rio|ol[áa] cliente|caro cliente'),
    sigilo: P('confidencial|sigilo|n[ãa]o comente|n[ãa]o compartilhe|estou em reuni[ãa]o|n[ãa]o posso atender|entre n[óo]s'),
    negacao: P('nunca (pede|pedimos|solicita|solicitamos|pediremos|pedir[áa])|n[ãa]o (pedimos|solicitamos) (sua )?senha', 'i'),
    macro: P('habilit(e|ar) (o )?conte[úu]do|habilit(e|ar) (as )?macros|ativ(e|ar) (a )?edi[çc][ãa]o'),
    zipsenha: P('senha (do|para abrir o) (arquivo|anexo)|arquivo protegido')
  };

  function texto(msg) {
    var t = msg.texto, links = [], form = false, script = false, pixel = 0, remotas = 0;
    if (msg.html) {
      var doc = new DOMParser().parseFromString(msg.html, 'text/html'); // documento inerte: não executa scripts nem baixa imagens
      script = !!doc.querySelector('script, iframe, object, embed');
      form = !!doc.querySelector('form, input[type=password]');
      doc.querySelectorAll('img[src]').forEach(function (i) { if (/^https?:/i.test(i.getAttribute('src'))) { remotas++; if (+i.getAttribute('width') <= 2 || /display:\s*none/i.test(i.getAttribute('style') || '')) pixel++; } });
      doc.querySelectorAll('a[href]').forEach(function (a) { links.push({ texto: a.textContent.trim().replace(/\s+/g, ' '), url: a.getAttribute('href').trim() }); });
      doc.querySelectorAll('script, style, head').forEach(function (n) { n.remove(); });
      doc.querySelectorAll('br, p, div, tr, li, h1, h2, h3, table').forEach(function (n) { n.insertAdjacentText('afterend', '\n'); });
      var vis = (doc.body ? doc.body.textContent : '').replace(/[ \t ]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
      if (!t.trim()) t = vis;
    }
    (t.match(/\bhttps?:\/\/[^\s<>"')\]]+/gi) || []).forEach(function (u) { if (!links.some(function (l) { return l.url === u; })) links.push({ texto: u, url: u }); });
    links = links.filter(function (l) { return /^https?:/i.test(l.url); });
    return { corpo: t.trim(), links: links, form: form, script: script, pixel: pixel, remotas: remotas };
  }

  PH.analisar = function (raw) {
    var msg = PH.ler(raw), get = function (n) { for (var i = 0; i < msg.cab.length; i++) if (msg.cab[i][0] === n) return msg.cab[i][1]; return ''; };
    var all = function (n) { return msg.cab.filter(function (x) { return x[0] === n; }).map(function (x) { return x[1]; }); };
    var T = texto(msg), ind = [];
    var add = function (o) { ind.push(o); };
    var from = get('from'), fromEmail = emailDe(from), fromDom = dominioDe(fromEmail), nome = nomeDe(from);
    var r = {
      msg: msg, de: from, deEmail: fromEmail, deDom: fromDom, nome: nome, para: get('to'), assunto: get('subject') || '(sem assunto)', data: get('date'),
      replyTo: get('reply-to'), returnPath: get('return-path'), messageId: get('message-id'), received: all('received').reverse(),
      corpo: T.corpo, links: T.links, anexos: msg.anexos, auth: {}, indicadores: ind
    };

    /* autenticação */
    var ar = all('authentication-results').join(' ') + ' ' + all('received-spf').map(function (x) { return 'spf=' + x.split(/\s/)[0]; }).join(' ');
    ['spf', 'dkim', 'dmarc'].forEach(function (k) { var m = ar.match(new RegExp(k + '=(\\w+)', 'i')); r.auth[k] = m ? m[1].toLowerCase() : null; });
    if (msg.temCab) {
      if (r.auth.spf === 'fail') add({ id: 'spf', peso: 15, cat: 'cabecalho', titulo: 'SPF falhou', exp: 'O servidor que entregou o e-mail não está autorizado a enviar pelo domínio do remetente.', ev: 'spf=fail', tec: 'T1656', campo: 'authentication-results' });
      else if (r.auth.spf === 'softfail') add({ id: 'spf', peso: 8, cat: 'cabecalho', titulo: 'SPF com falha leve (softfail)', exp: 'O domínio diz que este servidor provavelmente não deveria enviar por ele.', ev: 'spf=softfail', tec: 'T1656', campo: 'authentication-results' });
      if (r.auth.dkim === 'fail' || r.auth.dkim === 'none') add({ id: 'dkim', peso: r.auth.dkim === 'fail' ? 12 : 6, cat: 'cabecalho', titulo: r.auth.dkim === 'fail' ? 'Assinatura DKIM inválida' : 'Sem assinatura DKIM', exp: 'Não há prova criptográfica de que o conteúdo veio do domínio e não foi alterado.', ev: 'dkim=' + r.auth.dkim, tec: 'T1656', campo: 'authentication-results' });
      if (r.auth.dmarc === 'fail') add({ id: 'dmarc', peso: 15, cat: 'cabecalho', titulo: 'DMARC falhou', exp: 'O domínio do campo "De" não passou na política anti-falsificação que ele mesmo publica.', ev: 'dmarc=fail', tec: 'T1656', campo: 'authentication-results' });
      if (!r.auth.spf && !r.auth.dkim && !r.auth.dmarc) add({ id: 'semauth', peso: 3, cat: 'cabecalho', titulo: 'Sem resultado de autenticação', exp: 'O e-mail não traz o cabeçalho Authentication-Results; não dá para conferir SPF, DKIM e DMARC.', ev: 'cabeçalho ausente', tec: null, campo: null });
      if (r.auth.spf === 'pass' && r.auth.dkim === 'pass' && r.auth.dmarc === 'pass' && !FREEMAIL.test(fromDom) && !parecido(fromDom)) add({ id: 'authok', peso: -15, cat: 'cabecalho', titulo: 'SPF, DKIM e DMARC aprovados', exp: 'O e-mail veio de fato do domínio do remetente. Atenção: um golpista também passa nisso se usar um domínio próprio parecido.', ev: 'spf=pass dkim=pass dmarc=pass', tec: null, campo: 'authentication-results' });
    } else add({ id: 'semcab', peso: 0, cat: 'cabecalho', titulo: 'Só o corpo foi colado', exp: 'Sem os cabeçalhos não dá para checar remetente real, autenticação nem a rota. Copie a mensagem original ("mostrar original" no seu e-mail) para uma análise completa.', ev: 'sem cabeçalhos', tec: null, campo: null });

    /* remetente */
    var rt = emailDe(r.replyTo), rtDom = dominioDe(rt);
    if (rt && rtDom && registravel(rtDom) !== registravel(fromDom)) add({ id: 'replyto', peso: 15, cat: 'cabecalho', titulo: 'Resposta vai para outro endereço', exp: 'O "Responder para" (' + rt + ') é de outro domínio: a resposta não chega a quem diz enviar.', ev: rt, tec: 'T1656', campo: 'reply-to' });
    else if (rt && rt !== fromEmail && FREEMAIL.test(rtDom)) add({ id: 'replyto', peso: 10, cat: 'cabecalho', titulo: 'Resposta vai para outro endereço', exp: 'O "Responder para" (' + rt + ') é outra conta de e-mail gratuito, diferente do remetente.', ev: rt, tec: 'T1656', campo: 'reply-to' });
    var rp = emailDe(r.returnPath), rpDom = dominioDe(rp);
    if (rpDom && fromDom && registravel(rpDom) !== registravel(fromDom)) add({ id: 'returnpath', peso: 6, cat: 'cabecalho', titulo: 'Remetente técnico diferente', exp: 'O Return-Path (' + rp + ') não é do domínio do campo "De". Comum em ferramentas de envio, mas também em falsificações.', ev: rp, tec: null, campo: 'return-path' });
    if (FREEMAIL.test(fromDom) && nome && (/(banco|suporte|seguran|diretor|financeiro|rh|ti\b|atendimento|cobran|presid|ceo)/i.test(nome) || PH.CONHECIDOS.some(function (k) { return nome.toLowerCase().indexOf(k.nome.toLowerCase()) >= 0; })))
      add({ id: 'freemail', peso: 12, cat: 'cabecalho', titulo: 'Cargo ou empresa em e-mail gratuito', exp: 'O nome "' + nome + '" sugere uma empresa ou cargo, mas o endereço é de um provedor gratuito.', ev: fromEmail, tec: 'T1656', campo: 'from' });
    var marcaNome = PH.CONHECIDOS.filter(function (k) { return nome && nome.toLowerCase().indexOf(k.nome.toLowerCase()) >= 0; })[0];
    if (marcaNome && fromDom && registravel(fromDom) !== registravel(marcaNome.dom) && !FREEMAIL.test(fromDom)) add({ id: 'nomemarca', peso: 12, cat: 'cabecalho', titulo: 'Nome de exibição de outra empresa', exp: 'O nome mostra "' + marcaNome.nome + '", mas o endereço é de ' + fromDom + ', não de ' + marcaNome.dom + '.', ev: nome + ' <' + fromEmail + '>', tec: 'T1656', campo: 'from' });
    if (/@/.test(nome) && emailDe(nome) !== fromEmail) add({ id: 'nomeemail', peso: 12, cat: 'cabecalho', titulo: 'Nome de exibição com outro e-mail', exp: 'O nome exibido contém um endereço diferente do remetente real, para enganar quem só olha o nome.', ev: nome, tec: 'T1656', campo: 'from' });
    var pf = parecido(fromDom);
    if (pf) add({ id: 'parecido', peso: 20, cat: 'cabecalho', titulo: 'Domínio do remetente imita ' + pf.marca, exp: fromDom + ' ' + pf.motivo + '.', ev: fromDom, tec: 'T1656', campo: 'from' });
    if (/(^|\.)xn--/.test(fromDom) || /[^\x00-\x7f]/.test(fromDom)) add({ id: 'homografo', peso: 20, cat: 'cabecalho', titulo: 'Domínio com letras de outro alfabeto', exp: 'Letras cirílicas ou gregas idênticas às latinas fazem um domínio falso parecer o verdadeiro.', ev: fromDom, tec: 'T1656', campo: 'from' });
    if (TLD_RISCO.test(fromDom)) add({ id: 'tldrem', peso: 8, cat: 'cabecalho', titulo: 'Remetente com terminação de alto risco', exp: fromDom + ' usa uma terminação muito usada em golpes.', ev: fromDom, tec: null, campo: 'from' });
    var mid = dominioDe(r.messageId);
    if (mid && fromDom && registravel(mid) !== registravel(fromDom) && !pf) add({ id: 'msgid', peso: 3, cat: 'cabecalho', titulo: 'Message-ID de outro domínio', exp: 'A identificação da mensagem foi gerada em ' + mid + '.', ev: mid, tec: null, campo: 'message-id' });

    /* links */
    var vistos = {};
    T.links.forEach(function (l) {
      var h = host(l.url); if (!h) return;
      l.host = h; l.flags = [];
      var txtHost = /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(l.texto) ? host(/^https?:/i.test(l.texto) ? l.texto : 'http://' + l.texto) : '';
      var marca = function (id, peso, titulo, exp, tec) { l.flags.push(titulo); if (vistos[id]) return; vistos[id] = 1; add({ id: id, peso: peso, cat: 'link', titulo: titulo, exp: exp, ev: l.url, tec: tec, link: l.url }); };
      if (txtHost && registravel(txtHost) !== registravel(h)) marca('linkdif', 20, 'Link mostra um endereço e leva a outro', 'O texto diz ' + txtHost + ', mas o clique leva a ' + h + '.', 'T1566.002');
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || /^\[/.test(h)) marca('linkip', 15, 'Link para um endereço IP', 'Empresas legítimas usam nomes de domínio; links para IP direto são típicos de páginas falsas temporárias.', 'T1566.002');
      if (ENCURTADORES.test(h)) marca('encurtador', 10, 'Link encurtado', 'O encurtador esconde o destino real (' + h + ').', 'T1566.002');
      if (TLD_RISCO.test(h)) marca('tld', 8, 'Terminação de domínio de alto risco', h + ' usa uma terminação muito usada em golpes.', 'T1566.002');
      if (/^xn--|\.xn--/.test(h)) marca('linkhomo', 20, 'Link com letras de outro alfabeto', h + ' é a forma codificada (punycode) de um domínio com caracteres que imitam letras latinas.', 'T1566.002');
      if (/@/.test(l.url.replace(/^https?:\/\//i, '').split('/')[0])) marca('linkarroba', 12, 'Truque do @ no link', 'Tudo antes do @ é ignorado pelo navegador: o destino real é ' + h + '.', 'T1566.002');
      var pl = parecido(h); if (pl) marca('linkparecido', 20, 'Link imita ' + pl.marca, h + ' ' + pl.motivo + '.', 'T1566.002');
      if (/^http:/i.test(l.url) && /(login|senha|conta|seguran|acesso|pagar|pix|cadastro)/i.test(l.url + ' ' + l.texto)) marca('http', 5, 'Página de login sem HTTPS', 'Pede dados sensíveis numa página sem criptografia.', 'T1598');
    });
    if (T.form) add({ id: 'form', peso: 20, cat: 'link', titulo: 'Formulário dentro do e-mail', exp: 'O e-mail tem campos para digitar dados (até senha). Nenhuma empresa séria coleta dados assim.', ev: '<form>', tec: 'T1598' });
    if (T.script) add({ id: 'script', peso: 10, cat: 'link', titulo: 'Código ativo no HTML', exp: 'O e-mail traz script, iframe ou objeto embutido. Esta página não executou nada.', ev: '<script>/<iframe>', tec: 'T1566.002' });
    if (T.pixel) add({ id: 'pixel', peso: 3, cat: 'link', titulo: 'Pixel de rastreamento', exp: 'Imagem minúscula que avisa o remetente quando o e-mail é aberto. Esta página não carregou nenhuma imagem.', ev: T.pixel + ' imagem(ns)', tec: null });

    /* anexos */
    msg.anexos.forEach(function (a) {
      var n = a.nome.toLowerCase();
      if (EXT_RISCO.test(n)) add({ id: 'anexo:' + n, peso: 25, cat: 'anexo', titulo: 'Anexo de tipo perigoso: ' + a.nome, exp: /\.(docm|xlsm|pptm)$/.test(n) ? 'Documento Office com macros, que podem instalar malware ao habilitar o conteúdo.' : /\.html?$|\.svg$/.test(n) ? 'Página HTML anexada, muito usada para abrir uma tela de login falsa offline.' : 'Arquivo que executa código ao ser aberto.', ev: a.nome, tec: 'T1566.001' });
      if (/\.(pdf|docx?|xlsx?|jpe?g|png|txt)\.[a-z0-9]{2,4}$/i.test(n)) add({ id: 'dupla:' + n, peso: 10, cat: 'anexo', titulo: 'Extensão dupla: ' + a.nome, exp: 'O nome finge ser um documento comum, mas a extensão real é a última.', ev: a.nome, tec: 'T1566.001' });
      if (/\.(zip|rar|7z)$/.test(n)) add({ id: 'zip:' + n, peso: 6, cat: 'anexo', titulo: 'Arquivo compactado: ' + a.nome, exp: 'Compactados escondem o conteúdo de filtros, ainda mais com senha.', ev: a.nome, tec: 'T1566.001' });
    });

    /* linguagem */
    var corpo = r.assunto + '\n' + T.corpo;
    var conta = function (rx) { rx.lastIndex = 0; return (corpo.match(rx) || []).length; };
    var temNeg = RX.negacao.test(corpo);
    if (conta(RX.urgencia)) add({ id: 'urgencia', peso: 10, cat: 'texto', titulo: 'Pressão de tempo', exp: 'Pressa impede que a pessoa pare para conferir.', ev: (corpo.match(RX.urgencia) || []).slice(0, 3).join(', '), tec: null, rx: RX.urgencia });
    if (conta(RX.ameaca)) add({ id: 'ameaca', peso: 8, cat: 'texto', titulo: 'Ameaça de bloqueio ou punição', exp: 'O medo de perder algo é um dos gatilhos mais usados.', ev: (corpo.match(RX.ameaca) || []).slice(0, 3).join(', '), tec: null, rx: RX.ameaca });
    if (conta(RX.credenciais) && !temNeg) add({ id: 'credenciais', peso: 15, cat: 'texto', titulo: 'Pede senha, código ou dados', exp: 'Pedido de credenciais ou de "confirmar dados" é o objetivo da maioria dos golpes.', ev: (corpo.match(RX.credenciais) || []).slice(0, 3).join(', '), tec: 'T1598', rx: RX.credenciais });
    if (conta(RX.dinheiro)) add({ id: 'dinheiro', peso: 10, cat: 'texto', titulo: 'Pede pagamento ou transferência', exp: 'Pix, boleto e transferência são o caminho mais curto do golpe até o dinheiro.', ev: (corpo.match(RX.dinheiro) || []).slice(0, 3).join(', '), tec: null, rx: RX.dinheiro });
    if (conta(RX.premio)) add({ id: 'premio', peso: 8, cat: 'texto', titulo: 'Promessa de prêmio', exp: 'Ganho fácil e inesperado é isca clássica.', ev: (corpo.match(RX.premio) || []).slice(0, 3).join(', '), tec: null, rx: RX.premio });
    if (conta(RX.generica)) add({ id: 'generica', peso: 5, cat: 'texto', titulo: 'Saudação genérica', exp: 'Quem tem seu cadastro costuma chamar você pelo nome.', ev: (corpo.match(RX.generica) || [])[0], tec: null, rx: RX.generica });
    if (conta(RX.sigilo) && (conta(RX.dinheiro) || /\b(diretor|ceo|presidente|gerente)\b/i.test(corpo + nome))) add({ id: 'sigilo', peso: 20, cat: 'texto', titulo: 'Pedido sigiloso de chefe', exp: 'Fraude do "falso executivo" (BEC): pressa, segredo e dinheiro, sem passar pelos canais normais.', ev: (corpo.match(RX.sigilo) || []).slice(0, 2).join(', '), tec: 'T1534', rx: RX.sigilo });
    if (conta(RX.macro)) add({ id: 'macro', peso: 15, cat: 'texto', titulo: 'Pede para habilitar conteúdo ou macros', exp: 'Habilitar o conteúdo libera as macros do documento, que instalam o malware.', ev: (corpo.match(RX.macro) || [])[0], tec: 'T1566.001', rx: RX.macro });
    if (conta(RX.zipsenha)) add({ id: 'zipsenha', peso: 10, cat: 'texto', titulo: 'Senha para abrir o anexo', exp: 'Anexo com senha passa direto pelo antivírus do e-mail.', ev: (corpo.match(RX.zipsenha) || [])[0], tec: 'T1566.001', rx: RX.zipsenha });
    if (temNeg) add({ id: 'negacao', peso: -5, cat: 'texto', titulo: 'Avisa que nunca pede senha', exp: 'Comunicados legítimos costumam reforçar que a empresa não pede dados por e-mail.', ev: (corpo.match(RX.negacao) || [])[0], tec: null });

    PH.pontuar(r, {});
    return r;
  };
  PH.pontuar = function (r, desligados) {
    var s = 0; r.indicadores.forEach(function (i) { if (!desligados[i.id]) s += i.peso; });
    r.nota = Math.max(0, Math.min(100, s));
    r.veredito = r.nota >= 60 ? 'phishing' : r.nota >= 30 ? 'suspeito' : 'baixo';
    var t = {}; r.indicadores.forEach(function (i) { if (!desligados[i.id] && i.tec && i.peso > 0) t[i.tec] = 1; });
    if (r.veredito !== 'baixo' && r.anexos.length && t['T1566.001'] === undefined && r.indicadores.some(function (i) { return i.cat === 'anexo'; })) t['T1566.001'] = 1;
    r.tecnicas = Object.keys(t);
    return r;
  };

  /* ---------- IOCs ---------- */
  PH.defang = function (s) { return String(s).replace(/^http/i, 'hxxp').replace(/\./g, '[.]').replace(/@/g, '[@]'); };
  PH.iocs = function (r) {
    var o = { remetentes: [], dominios: [], urls: [], ips: [], anexos: [] }, add = function (k, v) { if (v && o[k].indexOf(v) < 0) o[k].push(v); };
    if (r.veredito === 'baixo') return o;
    add('remetentes', r.deEmail); if (r.replyTo) add('remetentes', emailDe(r.replyTo));
    if (r.deDom) add('dominios', r.deDom);
    r.links.forEach(function (l) { if (!l.host) return; add('urls', l.url); if (/^\d+(\.\d+){3}$/.test(l.host)) add('ips', l.host); else add('dominios', l.host); });
    r.received.forEach(function (x) { var m = x.match(/\[(\d{1,3}(?:\.\d{1,3}){3})\]/); if (m && !/^(10|127|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(m[1])) add('ips', m[1]); });
    r.anexos.forEach(function (a) { if (a.sha256) add('anexos', a.nome + ' · SHA-256 ' + a.sha256); });
    return o;
  };
  PH.hashes = function (r) {
    if (!window.crypto || !crypto.subtle) return Promise.resolve(r);
    return Promise.all(r.anexos.map(function (a) {
      return crypto.subtle.digest('SHA-256', a.bytes).then(function (h) { a.sha256 = Array.prototype.map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); });
    })).then(function () { return r; });
  };

  /* ---------- exemplos fictícios (marcas e domínios inventados; domínios reservados para teste) ---------- */
  function utf8b64(s) { return btoa(unescape(encodeURIComponent(s))); }
  function qp(s) {
    var b = new TextEncoder().encode(s), out = '', linha = '';
    for (var i = 0; i < b.length; i++) {
      var c = b[i], t = (c === 10) ? '\n' : (c > 126 || c === 61 || (c < 32 && c !== 9)) ? '=' + ('0' + c.toString(16).toUpperCase()).slice(-2) : String.fromCharCode(c);
      if (t === '\n') { out += linha + '\n'; linha = ''; continue; }
      if (linha.length + t.length > 75) { out += linha + '=\n'; linha = ''; }
      linha += t;
    }
    return out + linha;
  }
  function quebra76(s) { return s.replace(/(.{76})/g, '$1\n'); }
  function assunto(s) { return /[^\x00-\x7f]/.test(s) ? '=?UTF-8?B?' + utf8b64(s) + '?=' : s; }
  function mk(o) {
    var h = o.cab.slice(), ct = o.html ? 'text/html' : 'text/plain', corpo = o.html || o.texto, enc = o.enc || 'quoted-printable';
    var codif = function (t) { return enc === 'base64' ? quebra76(utf8b64(t)) : qp(t); };
    h.push('Subject: ' + assunto(o.assunto), 'MIME-Version: 1.0');
    if (!o.anexos) { h.push('Content-Type: ' + ct + '; charset="UTF-8"', 'Content-Transfer-Encoding: ' + enc); return h.join('\n') + '\n\n' + codif(corpo); }
    var b = '----=_Parte_' + o.id;
    var partes = ['Content-Type: ' + ct + '; charset="UTF-8"\nContent-Transfer-Encoding: ' + enc + '\n\n' + codif(corpo)];
    o.anexos.forEach(function (a) { partes.push('Content-Type: ' + a.tipo + '; name="' + a.nome + '"\nContent-Disposition: attachment; filename="' + a.nome + '"\nContent-Transfer-Encoding: base64\n\n' + quebra76(utf8b64(a.conteudo))); });
    h.push('Content-Type: multipart/mixed; boundary="' + b + '"');
    return h.join('\n') + '\n\nEsta é uma mensagem em várias partes.\n' + partes.map(function (p) { return '--' + b + '\n' + p; }).join('\n') + '\n--' + b + '--\n';
  }
  var MX = 'mx.telcoexemplo.example';
  function rec(de, ip, quando) { return 'Received: from ' + de + ' (' + de + ' [' + ip + '])\n\tby ' + MX + ' with ESMTPS; ' + quando; }
  PH.EXEMPLOS = [
    { id: 'banco', rotulo: 'phishing', titulo: 'Banco: "sua conta será bloqueada"', raw: mk({ id: 1, assunto: '⚠️ Sua conta será bloqueada em 24h',
      cab: ['Return-Path: <bounce@mailer-promo.test>', rec('mailer-promo.test', '203.0.113.45', 'Mon, 14 Dec 2026 08:12:03 -0300'),
        'Authentication-Results: ' + MX + '; spf=fail smtp.mailfrom=mailer-promo.test; dkim=none; dmarc=fail header.from=bancoexemp1o.test',
        'From: "Banco Exemplo - Segurança" <seguranca@bancoexemp1o.test>', 'Reply-To: atendimento.bancoexemplo@freemail.test', 'To: voce@telcoexemplo.example',
        'Date: Mon, 14 Dec 2026 08:12:01 -0300', 'Message-ID: <a1b2c3@mailer-promo.test>'],
      html: '<html><body><p>Prezado cliente,</p><p>Identificamos um acesso incomum à sua conta. Por segurança, ela será <b>bloqueada em até 24 horas</b>.</p><p>Para evitar o bloqueio, confirme seus dados e sua senha imediatamente:</p><p><a href="http://203.0.113.45/bancoexemplo/login.php">https://www.bancoexemplo.example/seguranca</a></p><p>Atenciosamente,<br>Central de Segurança Banco Exemplo</p><img src="http://203.0.113.45/p.gif" width="1" height="1"></body></html>' }) },
    { id: 'fatura', rotulo: 'phishing', titulo: 'Fatura em atraso com anexo', raw: mk({ id: 2, assunto: 'Fatura em atraso - pague via Pix hoje e evite o protesto', enc: 'base64',
      cab: ['Return-Path: <cobranca@telcoexemplo-faturas.test>', rec('smtp.telcoexemplo-faturas.test', '198.51.100.77', 'Tue, 15 Dec 2026 10:03:11 -0300'),
        'Authentication-Results: ' + MX + '; spf=pass smtp.mailfrom=telcoexemplo-faturas.test; dkim=none; dmarc=none',
        'From: "Telco Exemplo Cobrança" <cobranca@telcoexemplo-faturas.test>', 'To: voce@telcoexemplo.example', 'Date: Tue, 15 Dec 2026 10:03:09 -0300', 'Message-ID: <f77@telcoexemplo-faturas.test>'],
      texto: 'Olá cliente,\n\nSua fatura de dezembro está em atraso. Para evitar a suspensão da linha e o protesto do título, pague ainda hoje via Pix.\n\nA fatura atualizada, com a chave Pix, está no anexo.\n\nTelco Exemplo - Departamento de Cobrança',
      anexos: [{ nome: 'fatura_dezembro.pdf.html', tipo: 'text/html', conteudo: '<html><body>Exemplo fictício: aqui haveria uma tela de login falsa.</body></html>' }] }) },
    { id: 'linha', rotulo: 'phishing', titulo: 'Agência reguladora: "linha será bloqueada"', raw: mk({ id: 3, assunto: 'Aviso: sua linha será desativada pela agência reguladora',
      cab: ['Return-Path: <notifica@agencia-reguladora.xyz>', rec('agencia-reguladora.xyz', '203.0.113.200', 'Wed, 16 Dec 2026 07:40:52 -0300'),
        'Authentication-Results: ' + MX + '; spf=softfail smtp.mailfrom=agencia-reguladora.xyz; dkim=none; dmarc=none',
        'From: "Agência Reguladora - Notificações" <notifica@agencia-reguladora.xyz>', 'To: voce@telcoexemplo.example', 'Date: Wed, 16 Dec 2026 07:40:50 -0300', 'Message-ID: <n-9921@agencia-reguladora.xyz>'],
      html: '<p>Caro usuário,</p><p>Seu CPF está com cadastro irregular e sua linha móvel será desativada em 48 horas, com multa por uso irregular.</p><p>Regularize agora: <a href="https://encurta.test/r3gul4r">regularizar cadastro</a></p><p>Último aviso.</p>' }) },
    { id: 'ceo', rotulo: 'phishing', titulo: 'Pedido urgente do "diretor"', raw: mk({ id: 4, assunto: 'Preciso de um favor - confidencial',
      cab: ['Return-Path: <carlos.andrade.diretoria@freemail.test>', rec('out.freemail.test', '192.0.2.150', 'Thu, 17 Dec 2026 11:25:40 -0300'),
        'Authentication-Results: ' + MX + '; spf=pass smtp.mailfrom=freemail.test; dkim=pass header.d=freemail.test; dmarc=pass header.from=freemail.test',
        'From: "Carlos Andrade - Diretor Financeiro" <carlos.andrade.diretoria@freemail.test>', 'Reply-To: c.andrade.dir@freemail.test', 'To: ana.lima@telcoexemplo.example',
        'Date: Thu, 17 Dec 2026 11:25:38 -0300', 'Message-ID: <cc01@freemail.test>'],
      texto: 'Ana,\n\nEstou em reunião com o conselho e não posso atender o telefone. Preciso que você faça uma transferência urgente de R$ 48.700,00 para um fornecedor novo ainda hoje. É um assunto confidencial, não comente com ninguém da equipe por enquanto.\n\nTe mando os dados bancários assim que você confirmar. Me responda por aqui.\n\nCarlos\nEnviado do meu celular' }) },
    { id: 'nuvem', rotulo: 'phishing', titulo: 'Caixa de e-mail "cheia"', raw: mk({ id: 5, assunto: 'Sua caixa de correio atingiu 98% - ação necessária',
      cab: ['Return-Path: <no-reply@nuvernoffice.example>', rec('mail.nuvernoffice.example', '198.51.100.23', 'Fri, 18 Dec 2026 14:02:17 -0300'),
        'Authentication-Results: ' + MX + '; spf=pass smtp.mailfrom=nuvernoffice.example; dkim=pass header.d=nuvernoffice.example; dmarc=pass header.from=nuvernoffice.example',
        'From: "NuvemOffice Suporte" <no-reply@nuvernoffice.example>', 'To: voce@telcoexemplo.example', 'Date: Fri, 18 Dec 2026 14:02:15 -0300', 'Message-ID: <q98@nuvernoffice.example>'],
      html: '<p>Sua caixa de correio está quase cheia. Novas mensagens serão recusadas e excluídas em 24 horas.</p><p>Valide sua conta para liberar mais espaço:</p><form action="https://xn--nuvemffice-ivi.example/entrar"><input name="email"><input type="password" name="senha"><button>Liberar espaço</button></form><p>Ou acesse <a href="https://xn--nuvemffice-ivi.example/entrar">portal NuvemOffice</a>.</p>' }) },
    { id: 'entrega', rotulo: 'phishing', titulo: 'Encomenda retida, pague a taxa', raw: mk({ id: 6, assunto: 'Sua encomenda está retida - taxa de liberação pendente',
      cab: ['Return-Path: <rastreio@entregaja-rastreio.top>', rec('entregaja-rastreio.top', '203.0.113.88', 'Sat, 19 Dec 2026 09:15:00 -0300'),
        'Authentication-Results: ' + MX + '; spf=none; dkim=none; dmarc=none',
        'From: "EntregaJá Rastreamento" <rastreio@entregaja-rastreio.top>', 'To: voce@telcoexemplo.example', 'Date: Sat, 19 Dec 2026 09:14:58 -0300', 'Message-ID: <e5@entregaja-rastreio.top>'],
      html: '<p>Olá cliente,</p><p>Seu pacote BR4492013 está retido no centro de distribuição. Para liberar a entrega, pague a taxa de liberação de R$ 12,90 via Pix em até 24h ou ele será devolvido.</p><p><a href="http://entregaja-rastreio.top/pagar?id=BR4492013">Pagar taxa e liberar</a></p>' }) },
    { id: 'curriculo', rotulo: 'phishing', titulo: 'Currículo com macro', raw: mk({ id: 7, assunto: 'Currículo - vaga de analista de redes',
      cab: ['Return-Path: <joao.cand1dato@freemail.test>', rec('out.freemail.test', '192.0.2.151', 'Mon, 14 Dec 2026 16:40:02 -0300'),
        'Authentication-Results: ' + MX + '; spf=pass smtp.mailfrom=freemail.test; dkim=pass header.d=freemail.test; dmarc=pass header.from=freemail.test',
        'From: "João Souza" <joao.cand1dato@freemail.test>', 'To: rh@telcoexemplo.example', 'Date: Mon, 14 Dec 2026 16:40:00 -0300', 'Message-ID: <cv7@freemail.test>'],
      texto: 'Olá, equipe de RH!\n\nSegue meu currículo para a vaga de analista de redes. Para ver a formatação correta, clique em "Habilitar conteúdo" ao abrir o documento.\n\nO arquivo compactado é um arquivo protegido, a senha do arquivo é 2026.\n\nObrigado,\nJoão',
      anexos: [{ nome: 'curriculo_joao.docm', tipo: 'application/vnd.ms-word.document.macroEnabled.12', conteudo: 'conteúdo fictício de exemplo' }, { nome: 'portfolio.zip', tipo: 'application/zip', conteudo: 'conteúdo fictício de exemplo' }] }) },
    { id: 'extrato', rotulo: 'legitimo', titulo: 'Extrato mensal do banco', raw: mk({ id: 8, assunto: 'Seu extrato de dezembro já está disponível',
      cab: ['Return-Path: <avisos@bancoexemplo.example>', rec('envio.bancoexemplo.example', '198.51.100.5', 'Tue, 15 Dec 2026 06:00:12 -0300'),
        'Authentication-Results: ' + MX + '; spf=pass smtp.mailfrom=bancoexemplo.example; dkim=pass header.d=bancoexemplo.example; dmarc=pass header.from=bancoexemplo.example',
        'From: "Banco Exemplo" <avisos@bancoexemplo.example>', 'To: voce@telcoexemplo.example', 'Date: Tue, 15 Dec 2026 06:00:10 -0300', 'Message-ID: <ext-2026-12@bancoexemplo.example>'],
      html: '<p>Olá, Maria Silva.</p><p>Seu extrato de dezembro está disponível no aplicativo e no site <a href="https://www.bancoexemplo.example/extrato">www.bancoexemplo.example</a>.</p><p>Lembrete de segurança: o Banco Exemplo nunca pede sua senha, token ou código por e-mail, SMS ou telefone.</p>' }) },
    { id: 'manutencao', rotulo: 'legitimo', titulo: 'TI interna: manutenção programada', raw: mk({ id: 9, assunto: 'Manutenção programada da VPN hoje às 22h',
      cab: ['Return-Path: <ti@telcoexemplo.example>', 'Received: from smtp-int.telcoexemplo.example (smtp-int.telcoexemplo.example [10.0.0.25])\n\tby ' + MX + ' with ESMTPS; Wed, 16 Dec 2026 15:00:02 -0300',
        'Authentication-Results: ' + MX + '; spf=pass smtp.mailfrom=telcoexemplo.example; dkim=pass header.d=telcoexemplo.example; dmarc=pass header.from=telcoexemplo.example',
        'From: "TI Telco Exemplo" <ti@telcoexemplo.example>', 'To: todos@telcoexemplo.example', 'Date: Wed, 16 Dec 2026 15:00:00 -0300', 'Message-ID: <manut-1216@telcoexemplo.example>'],
      texto: 'Olá, pessoal.\n\nHoje, das 22h às 23h, faremos a atualização dos concentradores de VPN. O acesso remoto ficará indisponível nesse intervalo. Não é preciso fazer nada.\n\nDúvidas: abra um chamado no portal interno https://portal.telcoexemplo.example/chamados\n\nEquipe de TI' }) },
    { id: 'pedido', rotulo: 'legitimo', titulo: 'Pedido saiu para entrega', raw: mk({ id: 10, assunto: 'Seu pedido saiu para entrega', enc: 'base64',
      cab: ['Return-Path: <bounces@mail.entregaja.example>', rec('mail.entregaja.example', '198.51.100.60', 'Thu, 17 Dec 2026 08:31:44 -0300'),
        'Authentication-Results: ' + MX + '; spf=pass smtp.mailfrom=mail.entregaja.example; dkim=pass header.d=entregaja.example; dmarc=pass header.from=entregaja.example',
        'From: "EntregaJá" <rastreio@entregaja.example>', 'To: voce@telcoexemplo.example', 'Date: Thu, 17 Dec 2026 08:31:40 -0300', 'Message-ID: <r-88123@entregaja.example>'],
      html: '<p>Oi, Maria!</p><p>Seu pedido BR4492013 saiu para entrega e deve chegar hoje até as 18h.</p><p><a href="https://www.entregaja.example/rastreio/BR4492013">Acompanhar entrega</a></p><img src="https://img.entregaja.example/t.gif" width="1" height="1">' }) }
  ];
})();
