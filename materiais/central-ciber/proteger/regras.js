/* Proteger · motor de nota dos cabeçalhos de segurança (window.PT)
   Lê cabeçalhos colados (curl -I, curl -IL, DevTools), avalia cada proteção com peso
   explicado, aplica penalidades e gera a configuração para vários servidores. */
(function () {
  'use strict';
  var PT = window.PT = {};

  PT.RECOMENDADO = {
    'strict-transport-security': 'max-age=31536000; includeSubDomains; preload',
    'content-security-policy': "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests",
    'x-frame-options': 'DENY',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'cross-origin-opener-policy': 'same-origin',
    'cross-origin-resource-policy': 'same-origin'
  };
  PT.NOMES = {
    'strict-transport-security': 'Strict-Transport-Security', 'content-security-policy': 'Content-Security-Policy',
    'content-security-policy-report-only': 'Content-Security-Policy-Report-Only', 'x-frame-options': 'X-Frame-Options',
    'x-content-type-options': 'X-Content-Type-Options', 'referrer-policy': 'Referrer-Policy', 'permissions-policy': 'Permissions-Policy',
    'cross-origin-opener-policy': 'Cross-Origin-Opener-Policy', 'cross-origin-resource-policy': 'Cross-Origin-Resource-Policy',
    'cross-origin-embedder-policy': 'Cross-Origin-Embedder-Policy', 'x-xss-protection': 'X-XSS-Protection', 'server': 'Server',
    'x-powered-by': 'X-Powered-By', 'x-aspnet-version': 'X-AspNet-Version', 'access-control-allow-origin': 'Access-Control-Allow-Origin', 'set-cookie': 'Set-Cookie'
  };
  PT.nome = function (k) { return PT.NOMES[k] || k.replace(/(^|-)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); };

  PT.CHECKS = [
    { id: 'hsts', cab: 'strict-transport-security', peso: 20, nome: 'HTTPS obrigatório (HSTS)', demo: 'hsts',
      protege: 'Obriga o navegador a usar sempre HTTPS neste site, mesmo se alguém digitar http:// ou clicar num link antigo.',
      risco: 'Num Wi-Fi falso, o primeiro acesso em HTTP pode ser interceptado e rebaixado (SSL stripping), expondo senha e sessão.' },
    { id: 'csp', cab: 'content-security-policy', peso: 25, nome: 'Política de conteúdo (CSP)', demo: 'xss',
      protege: 'Diz de onde a página pode carregar scripts, estilos e frames. É a principal barreira contra injeção de script (XSS).',
      risco: 'Um comentário ou parâmetro malicioso pode rodar script na página e roubar a sessão do usuário.' },
    { id: 'frame', cab: 'x-frame-options', peso: 15, nome: 'Proteção contra clickjacking', demo: 'click',
      protege: 'Impede que outro site carregue este dentro de um frame invisível (X-Frame-Options ou CSP frame-ancestors).',
      risco: 'O usuário clica num botão inocente e, sem saber, aciona algo neste site escondido por baixo.' },
    { id: 'nosniff', cab: 'x-content-type-options', peso: 10, nome: 'Sem adivinhar o tipo (nosniff)', demo: 'mime',
      protege: 'Proíbe o navegador de "adivinhar" o tipo do arquivo: vale o que o servidor declarou.',
      risco: 'Um arquivo enviado como imagem pode ser interpretado como HTML ou script e rodar na origem do site.' },
    { id: 'referrer', cab: 'referrer-policy', peso: 10, nome: 'Política de referência', demo: 'referer',
      protege: 'Controla quanto do endereço atual vai para outros sites quando o usuário clica num link ou a página carrega um recurso.',
      risco: 'Endereços com token, e-mail ou número de pedido vazam para terceiros, como anúncios e CDNs.' },
    { id: 'permissions', cab: 'permissions-policy', peso: 10, nome: 'Recursos do navegador (Permissions-Policy)',
      protege: 'Desliga recursos que o site não usa: câmera, microfone, localização, pagamento, USB.',
      risco: 'Um script de terceiro ou injetado pode pedir esses acessos em nome do site.' },
    { id: 'coop', cab: 'cross-origin-opener-policy', peso: 5, nome: 'Isolamento de janela (COOP)',
      protege: 'Separa a janela do site das janelas abertas por outros sites.',
      risco: 'Ataques entre janelas, como XS-Leaks e variantes do Spectre, ficam mais fáceis.' },
    { id: 'corp', cab: 'cross-origin-resource-policy', peso: 5, nome: 'Recursos entre sites (CORP)',
      protege: 'Diz quais sites podem embutir os recursos deste, como imagens e scripts.',
      risco: 'Outros sites podem carregar os recursos e explorar vazamentos laterais.' }
  ];

  /* ---------- leitura ---------- */
  // Aceita "Nome: valor", "Nome\tvalor", o formato do DevTools (nome numa linha, valor na outra)
  // e várias respostas seguidas (curl -IL): vale a última; um 30x de http:// para https:// conta como redirecionamento.
  PT.ler = function (txt) {
    var linhas = String(txt || '').replace(/\r/g, '').split('\n');
    var blocos = [], atual = null, https = null, redir = null, url = null;
    var novo = function (st) { atual = { status: st, h: [] }; blocos.push(atual); };
    var urlM = /^\s*(?:curl\s+(?:-\S+\s+)*)?(https?):\/\/([^\s/]+)/i;
    for (var i = 0; i < linhas.length; i++) {
      var l = linhas[i].trim(); if (!l) continue;
      var m = l.match(urlM); if (m && !url) { url = m[1].toLowerCase() + '://' + m[2]; if (/curl/i.test(l) || i === 0) continue; }
      if ((m = l.match(/^HTTP\/[\d.]+\s+(\d{3})/i))) { novo(+m[1]); continue; }
      if (!atual) novo(null);
      var k, v;
      if ((m = l.match(/^([A-Za-z0-9-]+)\s*:\s*(.*)$/))) { k = m[1]; v = m[2]; }
      else if ((m = l.match(/^([A-Za-z0-9-]+)\t+(.*)$/))) { k = m[1]; v = m[2]; }
      else if (/^[A-Za-z0-9-]+$/.test(l) && i + 1 < linhas.length && linhas[i + 1].trim() && !/^[A-Za-z0-9-]+\s*:/.test(linhas[i + 1].trim())) { k = l; v = linhas[++i].trim(); }
      else continue;
      atual.h.push([k.toLowerCase(), v]);
    }
    blocos = blocos.filter(function (b) { return b.h.length || b.status; });
    if (!blocos.length) return { h: [], https: null, http: null, status: null, blocos: 0 };
    var ult = blocos[blocos.length - 1];
    blocos.slice(0, -1).forEach(function (b) {
      var loc = (b.h.filter(function (x) { return x[0] === 'location'; })[0] || [])[1] || '';
      if (b.status >= 300 && b.status < 400 && /^https:\/\//i.test(loc)) redir = true;
    });
    if (url) https = /^https/.test(url);
    if (redir) https = true;
    if (url && /^http:/.test(url) && blocos.length === 1) { redir = false; https = false; }
    return { h: ult.h, https: https, http: redir, status: ult.status, blocos: blocos.length, url: url };
  };

  function valores(h, k) { return h.filter(function (x) { return x[0] === k; }).map(function (x) { return x[1]; }); }
  function um(h, k) { var v = valores(h, k); return v.length ? v.join(', ') : null; }

  /* ---------- CSP ---------- */
  PT.csp = function (pol) {
    var d = {};
    String(pol || '').split(';').forEach(function (p) {
      var t = p.trim().split(/\s+/).filter(Boolean); if (!t.length) return;
      var n = t[0].toLowerCase(); if (!(n in d)) d[n] = t.slice(1).map(function (s) { return /^'.*'$/.test(s) ? s.toLowerCase() : s; });
    });
    var scr = d['script-src'] || d['default-src'], obj = d['object-src'] || d['default-src'], av = [], pts;
    var temNonce = scr && scr.some(function (s) { return /^'(nonce-|sha(256|384|512)-)/.test(s) || s === "'strict-dynamic'"; });
    var inline = scr && scr.indexOf("'unsafe-inline'") >= 0 && !temNonce;
    var curinga = scr && scr.some(function (s) { return s === '*' || /^(https?|data|blob):$/i.test(s); });
    var evalU = scr && scr.indexOf("'unsafe-eval'") >= 0;
    var objOk = obj && (obj.indexOf("'none'") >= 0 || (obj.length === 1 && obj[0] === "'self'"));
    if (!scr) { av.push('Não controla scripts: falta script-src ou default-src.'); pts = 8; }
    else if (inline || curinga) { pts = 12; if (inline) av.push("'unsafe-inline' em scripts anula a proteção contra XSS (use nonce ou hash)."); if (curinga) av.push('Fonte coringa (*, https: ou data:) em scripts deixa carregar código de qualquer lugar.'); }
    else { pts = 25; if (evalU) { pts -= 4; av.push("'unsafe-eval' permite transformar texto em código."); } if (!objOk) { pts -= 3; av.push("Falta object-src 'none' (plugins como Flash e applets)."); } }
    if (!d['base-uri'] && scr) av.push("Sem base-uri: uma tag <base> injetada pode redirecionar scripts relativos.");
    var fa = d['frame-ancestors'];
    return { d: d, pts: pts, avisos: av, frame: fa ? fa.indexOf('*') < 0 : false, forte: pts >= 21 };
  };

  /* ---------- avaliação ---------- */
  PT.avaliar = function (e) {
    var h = e.h || [], res = [], pen = [], soma = 0;
    var cspV = valores(h, 'content-security-policy'), cspA = cspV.map(PT.csp).sort(function (a, b) { return b.pts - a.pts; })[0] || null;
    var cspRO = um(h, 'content-security-policy-report-only');
    PT.CHECKS.forEach(function (c) {
      var v = um(h, c.cab), pts = 0, estado = 'falta', obs = '';
      if (c.id === 'hsts') {
        if (v && e.https !== false) {
          var ma = +((v.match(/max-age\s*=\s*"?(\d+)/i) || [])[1] || 0), sub = /includesubdomains/i.test(v), pre = /preload/i.test(v);
          pts = ma >= 31536000 ? 20 : ma >= 15552000 ? 16 : ma > 0 ? 8 : 0;
          obs = ma ? 'Vale por ' + Math.round(ma / 86400) + ' dias' + (sub ? ', inclui subdomínios' : ', sem subdomínios') + (pre ? ', pedido de preload.' : '.') : 'max-age=0 desliga o HSTS.';
          if (ma >= 31536000 && sub && pre) obs += ' Pronto para a lista de pré-carga dos navegadores.';
          else if (ma >= 31536000) obs += ' Para a pré-carga faltam ' + [!sub && 'includeSubDomains', !pre && 'preload'].filter(Boolean).join(' e ') + '.';
        } else if (v) obs = 'Ignorado: o navegador só aceita HSTS recebido por HTTPS.';
      } else if (c.id === 'csp') {
        if (cspA) { pts = cspA.pts; obs = cspA.avisos.join(' ') || 'Política forte: scripts só de fontes conhecidas.'; v = cspV.join(' | '); }
        else if (cspRO) { pts = 5; v = cspRO; obs = 'Só em modo de teste (Report-Only): registra violações, mas não bloqueia nada.'; }
      } else if (c.id === 'frame') {
        var x = v ? v.split(',').map(function (s) { return s.trim().toUpperCase(); }).filter(function (s, i, a) { return s && a.indexOf(s) === i; }) : [];
        if (cspA && cspA.frame) { pts = 15; obs = 'Protegido por CSP frame-ancestors' + (v ? ' e X-Frame-Options.' : '.'); v = v || 'frame-ancestors ' + cspA.d['frame-ancestors'].join(' '); }
        else if (x.length === 1 && (x[0] === 'DENY' || x[0] === 'SAMEORIGIN')) { pts = 15; obs = x[0] === 'DENY' ? 'Nenhum site pode exibir esta página num frame.' : 'Só o próprio site pode exibir esta página num frame.'; }
        else if (x.length > 1) { pts = 4; obs = 'Valores conflitantes: o navegador descarta o cabeçalho.'; }
        else if (x.length && /^ALLOW-FROM/.test(x[0])) { pts = 4; obs = 'ALLOW-FROM é obsoleto e ignorado pelos navegadores atuais: use frame-ancestors.'; }
      } else if (c.id === 'nosniff') {
        if (v && /^\s*nosniff\s*$/i.test(v.split(',')[0])) { pts = 10; obs = 'O navegador respeita o tipo declarado.'; } else if (v) obs = 'Valor inválido: o único aceito é nosniff.';
      } else if (c.id === 'referrer') {
        if (v) {
          var ok = ['no-referrer', 'same-origin', 'strict-origin', 'strict-origin-when-cross-origin'], med = ['origin', 'origin-when-cross-origin'];
          var tok = v.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(function (s) { return ok.concat(med, ['no-referrer-when-downgrade', 'unsafe-url']).indexOf(s) >= 0; }).pop();
          pts = !tok ? 0 : ok.indexOf(tok) >= 0 ? 10 : med.indexOf(tok) >= 0 ? 7 : tok === 'no-referrer-when-downgrade' ? 3 : 0;
          obs = !tok ? 'Valor não reconhecido.' : tok === 'unsafe-url' ? 'unsafe-url manda o endereço completo para qualquer site.' : pts === 10 ? 'Endereço completo só fica dentro do próprio site.' : 'Ainda envia mais do que o necessário.';
        } else obs = 'Sem o cabeçalho, vale o padrão do navegador (nos atuais, strict-origin-when-cross-origin), mas navegadores antigos vazam o endereço completo.';
      } else if (c.id === 'permissions') {
        if (v && v.trim()) { pts = 10; obs = (v.match(/=\(\)/g) || []).length + ' recurso(s) desligado(s).'; }
        else if (um(h, 'feature-policy')) { pts = 4; v = um(h, 'feature-policy'); obs = 'Feature-Policy é o nome antigo: troque por Permissions-Policy.'; }
      } else if (c.id === 'coop') {
        var cv = (v || '').trim().toLowerCase();
        pts = cv === 'same-origin' ? 5 : cv === 'same-origin-allow-popups' ? 3 : 0;
        if (v) obs = pts === 5 ? 'Janela isolada.' : pts ? 'Isolada, mas mantém o vínculo com pop-ups abertos pelo site.' : 'unsafe-none não isola.';
      } else if (c.id === 'corp') {
        var rv = (v || '').trim().toLowerCase();
        pts = ['same-origin', 'same-site', 'cross-origin'].indexOf(rv) >= 0 ? 5 : 0;
        if (v) obs = rv === 'cross-origin' ? 'Liberado de propósito para outros sites (comum em CDNs).' : pts ? 'Só o próprio site pode embutir os recursos.' : 'Valor inválido.';
      }
      estado = pts >= c.peso ? 'ok' : pts > 0 ? 'parcial' : 'falta';
      soma += pts;
      res.push({ id: c.id, cab: c.cab, nome: c.nome, peso: c.peso, pts: pts, estado: estado, valor: v, obs: obs, protege: c.protege, risco: c.risco, demo: c.demo });
    });

    // penalidades e alertas
    if (e.https === false) pen.push({ id: 'https', pts: 0, fatal: true, titulo: 'Sem HTTPS', exp: 'Tudo trafega em texto aberto: qualquer um na rede lê e altera a página.', corrige: 'Ative HTTPS (certificado gratuito com Let’s Encrypt).' });
    if (e.http === false && e.https !== false) pen.push({ id: 'redir', pts: -10, titulo: 'HTTP não redireciona para HTTPS', exp: 'Quem digita o endereço sem https:// fica numa versão sem criptografia.', corrige: 'Redirecione todo http:// para https:// com 301.' });
    var vaz = [];
    var srv = um(h, 'server'); if (srv && /\d/.test(srv)) vaz.push('Server: ' + srv);
    ['x-powered-by', 'x-aspnet-version'].forEach(function (k) { var x = um(h, k); if (x) vaz.push(PT.nome(k) + ': ' + x); });
    if (vaz.length) pen.push({ id: 'versao', pts: -Math.min(6, vaz.length * 3), titulo: 'Versão do software exposta', exp: 'Diz ao atacante qual software e versão procurar no catálogo de falhas (veja o módulo Identificar). ' + vaz.join(' · '), corrige: 'Esconda a versão (server_tokens off; ServerTokens Prod; remova X-Powered-By).', remover: true });
    var cks = valores(h, 'set-cookie'), semSec = cks.filter(function (c) { return !/;\s*secure/i.test(c); }).length, semHttp = cks.filter(function (c) { return !/;\s*httponly/i.test(c); }).length;
    if (semSec && e.https !== false) pen.push({ id: 'cookie', pts: -Math.min(8, semSec * 4), titulo: semSec + ' cookie(s) sem Secure', exp: 'O cookie pode ir por HTTP sem criptografia e ser capturado.', corrige: 'Marque os cookies com Secure (e HttpOnly quando o JavaScript não precisa ler).' });
    var alertas = [];
    if (semHttp) alertas.push({ titulo: semHttp + ' cookie(s) sem HttpOnly', exp: 'Um script injetado consegue ler esses cookies. Normal para cookies de preferência; grave para cookies de sessão.' });
    var xx = um(h, 'x-xss-protection'); if (xx && /^\s*1/.test(xx)) alertas.push({ titulo: 'X-XSS-Protection ativado', exp: 'Cabeçalho obsoleto: os navegadores removeram o filtro e ele já foi usado para vazar dados. Hoje o recomendado é 0 ou não enviar, e usar CSP.' });
    if (um(h, 'access-control-allow-origin') === '*') alertas.push({ titulo: 'CORS aberto (Access-Control-Allow-Origin: *)', exp: 'Qualquer site pode ler as respostas. Tudo bem para conteúdo público e estático; perigoso em APIs com dados de usuário.' });
    var t = e.tls;
    if (t && t.versao && /TLSv1(\.[01])?$/.test(t.versao)) pen.push({ id: 'tls', pts: -20, titulo: 'TLS antigo (' + t.versao + ')', exp: 'Versões anteriores ao TLS 1.2 têm falhas conhecidas e foram abandonadas pelos navegadores.', corrige: 'Aceite só TLS 1.2 e 1.3.' });
    var dias = t && t.vence ? Math.floor((new Date(t.vence + 'T00:00:00Z') - (e.agora || new Date())) / 864e5) : null;
    if (dias != null && dias < 0) pen.push({ id: 'cert', pts: 0, fatal: true, titulo: 'Certificado vencido', exp: 'O navegador mostra um alerta de segurança e muitos usuários desistem.', corrige: 'Renove o certificado e automatize a renovação.' });
    else if (dias != null && dias < 15) alertas.push({ titulo: 'Certificado vence em ' + dias + ' dia(s)', exp: 'Renove já e confirme que a renovação automática está funcionando.' });

    var nota = Math.max(0, Math.min(100, soma + pen.reduce(function (s, p) { return s + p.pts; }, 0)));
    var fatal = pen.some(function (p) { return p.fatal; });
    if (fatal) nota = Math.min(nota, 20);
    var grade = fatal ? 'F' : nota >= 95 && !pen.length ? 'A+' : nota >= 85 ? 'A' : nota >= 70 ? 'B' : nota >= 55 ? 'C' : nota >= 40 ? 'D' : 'F';
    var hsts = res[0];
    var pr4 = e.https === false ? 0 : hsts.pts >= 20 && t && t.versao && /1\.[23]/.test(t.versao) && (dias == null || dias >= 15) && e.http !== false ? 3 : hsts.pts > 0 ? 2 : e.https ? 1 : 0;
    var pr5 = nota >= 85 ? 3 : nota >= 55 ? 2 : nota >= 25 ? 1 : 0;
    return { nota: nota, grade: grade, checks: res, pen: pen, alertas: alertas, dias: dias, tls: t || null, https: e.https, http: e.http, pr4: pr4, pr5: pr5 };
  };
  PT.COR = { 'A+': '#34d399', A: '#34d399', B: '#a3e635', C: '#fbbf24', D: '#fb923c', F: '#f87171' };

  /* ---------- configuração ---------- */
  PT.config = function (hs, remover, fmt) {
    var ks = Object.keys(hs), q = function (s) { return s.replace(/"/g, '\\"'); };
    if (fmt === 'nginx') return '# dentro do bloco server { } (HTTPS)\n' + ks.map(function (k) { return 'add_header ' + PT.nome(k) + ' "' + q(hs[k]) + '" always;'; }).join('\n') + (remover.length ? '\nserver_tokens off;' : '') + '\n\n# redirecionar HTTP para HTTPS (bloco server da porta 80)\n# return 301 https://$host$request_uri;';
    if (fmt === 'apache') return '# .htaccess ou VirtualHost (requer mod_headers)\n' + ks.map(function (k) { return 'Header always set ' + PT.nome(k) + ' "' + q(hs[k]) + '"'; }).join('\n') + (remover.length ? '\nHeader always unset X-Powered-By\n# no httpd.conf: ServerTokens Prod / ServerSignature Off' : '');
    if (fmt === 'netlify') return '# arquivo _headers na raiz publicada (Netlify e Cloudflare Pages)\n/*\n' + ks.map(function (k) { return '  ' + PT.nome(k) + ': ' + hs[k]; }).join('\n');
    if (fmt === 'iis') return '<!-- web.config -->\n<configuration>\n  <system.webServer>\n    <httpProtocol>\n      <customHeaders>\n' + (remover.length ? '        <remove name="X-Powered-By" />\n' : '') + ks.map(function (k) { return '        <add name="' + PT.nome(k) + '" value="' + hs[k].replace(/"/g, '&quot;') + '" />'; }).join('\n') + '\n      </customHeaders>\n    </httpProtocol>\n  </system.webServer>\n</configuration>';
    if (fmt === 'meta') {
      var l = ['<!-- GitHub Pages e outros hospedeiros sem cabeçalhos: só CSP e Referrer funcionam por meta -->'];
      if (hs['content-security-policy']) { var c = hs['content-security-policy'].split(';').map(function (s) { return s.trim(); }).filter(function (s) { return s && !/^(frame-ancestors|report-uri|report-to|sandbox)\b/i.test(s); }).join('; '); l.push('<meta http-equiv="Content-Security-Policy" content="' + c.replace(/"/g, '&quot;') + '">'); }
      if (hs['referrer-policy']) l.push('<meta name="referrer" content="' + hs['referrer-policy'] + '">');
      l.push('<!-- Sem efeito por meta: HSTS, X-Frame-Options, frame-ancestors, nosniff, Permissions-Policy, COOP e CORP. -->');
      return l.join('\n');
    }
    return '';
  };

  /* ---------- exemplos fictícios (para colar) ---------- */
  PT.EXEMPLOS = [
    { id: 'forte', titulo: 'Loja bem configurada', host: 'loja.example', txt: 'curl -IL http://loja.example\nHTTP/1.1 301 Moved Permanently\nLocation: https://loja.example/\n\nHTTP/2 200\ncontent-type: text/html; charset=utf-8\nstrict-transport-security: max-age=63072000; includeSubDomains; preload\ncontent-security-policy: default-src \'self\'; script-src \'self\' \'nonce-r4nd0m\'; object-src \'none\'; base-uri \'self\'; frame-ancestors \'none\'; form-action \'self\'; upgrade-insecure-requests\nx-frame-options: DENY\nx-content-type-options: nosniff\nreferrer-policy: strict-origin-when-cross-origin\npermissions-policy: camera=(), microphone=(), geolocation=(), payment=(self)\ncross-origin-opener-policy: same-origin\ncross-origin-resource-policy: same-origin\nset-cookie: sessao=…; Path=/; Secure; HttpOnly; SameSite=Lax\nserver: nginx' },
    { id: 'meio', titulo: 'Portal com CSP fraca', host: 'portal.example', txt: 'curl -IL http://portal.example\nHTTP/1.1 301 Moved Permanently\nLocation: https://portal.example/\n\nHTTP/2 200\nStrict-Transport-Security: max-age=15768000\nContent-Security-Policy: default-src \'self\' https:; script-src \'self\' \'unsafe-inline\' \'unsafe-eval\' https://cdn.example\nX-Frame-Options: SAMEORIGIN\nX-Content-Type-Options: nosniff\nX-XSS-Protection: 1; mode=block\nSet-Cookie: JSESSIONID=…; Path=/; HttpOnly\nServer: Apache' },
    { id: 'legado', titulo: 'Sistema legado', host: 'intranet.example', txt: 'curl -I http://intranet.example\nHTTP/1.1 200 OK\nDate: Mon, 14 Dec 2026 10:00:00 GMT\nServer: Apache/2.4.29 (Ubuntu) OpenSSL/1.1.1\nX-Powered-By: PHP/7.2.24\nX-Frame-Options: ALLOW-FROM https://parceiro.example\nSet-Cookie: PHPSESSID=…; path=/\nContent-Type: text/html; charset=UTF-8' }
  ];
})();
