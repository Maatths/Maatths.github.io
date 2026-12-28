/* Laboratório Purple Team · fase 2: gerador de telemetria sintética.
   Tudo é inventado. As linhas de comando vêm mascaradas e nada aqui executa ou ensina a executar um ataque:
   o arquivo só fabrica os rastros que cada passo deixaria nos logs. IPs das faixas de documentação
   (RFC 5737) e domínios .example (RFC 2606).

   gerar({ semente, nivel, passos }) devolve:
     eventos  -> lista em ordem de tempo, sem nenhuma marca de ataque
     gabarito -> { id do evento: { passo, rastros } } ou { id: { legitimo } } para o que só parece ataque
   A mesma configuração sempre devolve o mesmo resultado. Cada passo tem o próprio sorteio, então
   ligar ou desligar um passo não muda os demais eventos. */
(function (raiz) {
  'use strict';
  var MIN = 60000, HORA = 3600000, DIA = 24 * HORA;
  var D1 = Date.UTC(2026, 2, 10, 3, 0, 0);          // D1 = 10/03/2026 00:00 em Brasília (UTC-3)

  function t(dia, h, m, s) { return D1 + dia * DIA + h * HORA + (m || 0) * MIN + (s || 0) * 1000; }

  var JANELAS = [
    { nome: 'D-7', rotulo: 'D-7 · noite', ini: t(-7, 20), fim: t(-7, 24) },
    { nome: 'D1', rotulo: 'D1 · madrugada e manhã', ini: t(0, 0), fim: t(0, 10) },
    { nome: 'D2', rotulo: 'D2 · madrugada', ini: t(1, 0), fim: t(1, 4) }
  ];
  var INICIO = [t(-7, 22, 40), t(0, 2, 14), t(0, 2, 31), t(0, 3, 5), t(0, 3, 40), t(0, 4, 10), t(0, 4, 22),
    t(0, 5, 0), t(0, 5, 35), t(1, 1, 12), t(1, 1, 30), t(1, 1, 48)];

  var HOSTS = {
    'vpn-borda-01':    { ip: '10.10.0.10', so: 'Appliance' },
    'web-portal-02':   { ip: '10.10.0.22', so: 'Linux' },
    'ws-noc-12':       { ip: '10.20.5.12', so: 'Windows' },
    'ws-adm-04':       { ip: '10.20.5.4',  so: 'Windows' },
    'ws-fin-07':       { ip: '10.20.6.7',  so: 'Windows' },
    'jump-01':         { ip: '10.20.1.5',  so: 'Windows' },
    'dc-01':           { ip: '10.20.1.10', so: 'Windows' },
    'mon-01':          { ip: '10.20.1.30', so: 'Linux' },
    'oss-core-01':     { ip: '10.30.2.1',  so: 'Linux' },
    'oss-gerencia-03': { ip: '10.30.2.3',  so: 'Linux' },
    'bkp-01':          { ip: '10.30.9.9',  so: 'Linux' }
  };
  var ESTACOES = ['ws-noc-12', 'ws-adm-04', 'ws-fin-07'];
  var WINDOWS = ['ws-noc-12', 'ws-adm-04', 'ws-fin-07', 'jump-01', 'dc-01'];
  var LINUX = ['web-portal-02', 'mon-01', 'oss-core-01', 'oss-gerencia-03', 'bkp-01'];
  var DONO = { 'ws-noc-12': 'ana.lima', 'ws-adm-04': 'bruno.reis', 'ws-fin-07': 'carla.nunes' };
  var CATS = { web: 'Web', auth: 'Autenticação', process: 'Processo', file: 'Arquivo', service: 'Serviço', dns: 'DNS', proxy: 'Proxy', network: 'Rede' };
  var NIVEIS = {
    barulhento: { nome: 'Barulhento', desc: 'Rápido e sem cuidado: muito volume e rastros óbvios.' },
    normal:     { nome: 'Normal', desc: 'Ritmo moderado, com rastros claros para quem procura.' },
    furtivo:    { nome: 'Furtivo', desc: 'Devagar e em pouca quantidade, imitando a rotina.' }
  };
  var SCAN = '203.0.113.77', C2IP = '203.0.113.140', C2 = 'cdn-atualiza.example';
  var UA = ['Mozilla/5.0 (Windows NT 10.0) Navegador/128', 'Mozilla/5.0 (Android 15) Navegador/127', 'AppOperadora/7.2 (iOS)'];
  var UA_SCAN = 'scanner-generico/1.0';

  var LEGITIMOS = {
    varredura:  'Varredura de vulnerabilidades contratada, feita pela própria empresa',
    deploy:     'Publicação aprovada de uma nova versão do portal',
    backup:     'Backup noturno: compacta com senha e envia para o cofre externo',
    plantao:    'Administrador de plantão numa mudança aprovada',
    inventario: 'Ferramenta de inventário que usa PowerShell codificado',
    monitor:    'Agente de monitoramento que fala com o fabricante em intervalo fixo',
    antivirus:  'Proteção de endpoint consultando o LSASS',
    atualizacao:'Atualização do agente de segurança, que para e volta sozinho',
    sonda:      'Servidor de monitoramento testando se os hosts respondem'
  };

  /* ---------- sorteio com semente ---------- */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function sorteio(s) {
    var a = hash(s);
    function r() { a = (a + 0x6D2B79F5) | 0; var x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }
    return { n: r, int: function (a1, b1) { return a1 + Math.floor(r() * (b1 - a1 + 1)); }, um: function (l) { return l[Math.floor(r() * l.length)]; }, chance: function (p) { return r() < p; } };
  }

  function gerar(cfg) {
    cfg = cfg || {};
    var semente = String(cfg.semente || 'mare-01');
    var nivel = NIVEIS[cfg.nivel] ? cfg.nivel : 'normal';
    var passos = Array.isArray(cfg.passos) ? cfg.passos : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    var ligado = {}; passos.forEach(function (p) { ligado[p] = true; });
    var L = { barulhento: 0, normal: 1, furtivo: 2 }[nivel];
    var bruto = [], ordem = 0;

    function dentro(ts) { return JANELAS.some(function (j) { return ts >= j.ini && ts < j.fim; }); }
    function ev(ts, cat, host, campos, marca) {
      ts = Math.round(ts); if (!dentro(ts)) return;
      bruto.push({ ts: ts, o: ordem++, cat: cat, host: host, c: campos, m: marca || null });
    }
    function atq(p, r) { return { passo: p, rastros: r }; }
    function leg(k) { return { legitimo: k }; }

    /* ---------- rotina da operadora ---------- */
    (function rotina() {
      var R = sorteio(semente + ':rotina');
      function hora() {                                  // mais movimento de noite cedo e a partir das 7h
        for (;;) {
          var j = JANELAS[R.um([0, 0, 1, 1, 1, 1, 2])], ts = j.ini + R.n() * (j.fim - j.ini);
          var h = new Date(ts - 3 * HORA).getUTCHours();
          var peso = h >= 7 && h < 20 ? 1 : h >= 20 ? 0.6 : h === 6 ? 0.45 : 0.22;
          if (R.chance(peso)) return ts;
        }
      }
      function estacao() { return R.um(ESTACOES); }
      var i, h, ts;
      for (i = 0; i < 1500; i++) {
        var st = R.chance(0.94) ? 200 : R.um([302, 404, 404, 403, 500]);
        ev(hora(), 'web', R.chance(0.6) ? 'vpn-borda-01' : 'web-portal-02', { src_ip: '192.0.2.' + R.int(100, 250), method: R.chance(0.8) ? 'GET' : 'POST',
          path: R.um(['/portal/', '/portal/entrar', '/portal/fatura', '/portal/ajuda', '/portal/planos', '/portal/estilo.css']), status: st, user_agent: R.um(UA), bytes: R.int(600, 48000) });
      }
      for (i = 0; i < 950; i++) {
        h = estacao(); var dom = R.um(['mail.operadora.example', 'intranet.operadora.example', 'noticias.example', 'update.fabricante.example', 'mapas.example']);
        ts = hora();
        if (R.chance(0.45)) ev(ts, 'dns', h, { user: DONO[h], query: dom, tipo: 'A', resposta: 'ok' });
        else ev(ts, 'proxy', h, { user: DONO[h], src_ip: HOSTS[h].ip, dominio: dom, dst_ip: '192.0.2.' + R.int(10, 40), idade_dominio_dias: R.int(900, 5200), method: 'GET', bytes_out: R.int(300, 9000), bytes_in: R.int(2000, 900000) });
      }
      for (i = 0; i < 700; i++) {
        if (R.chance(0.6)) {
          h = R.um(WINDOWS);
          ev(hora(), 'process', h, { EventID: 1, user: DONO[h] || 'SYSTEM', Image: R.um(['C:\\Windows\\System32\\svchost.exe', 'C:\\Program Files\\Navegador\\navegador.exe', 'C:\\Windows\\explorer.exe', 'C:\\Program Files\\Escritorio\\planilha.exe']), ParentImage: R.um(['C:\\Windows\\System32\\services.exe', 'C:\\Windows\\explorer.exe']), CommandLine: '[rotina]' });
        } else {
          h = R.um(LINUX);
          ev(hora(), 'process', h, { user: R.um(['root', 'svc-app']), Image: R.um(['/usr/bin/python3', '/usr/sbin/logrotate', '/usr/bin/find', '/usr/sbin/cron']), ParentImage: '/usr/sbin/cron', CommandLine: '[rotina]' });
        }
      }
      for (i = 0; i < 420; i++) {
        h = R.chance(0.75) ? estacao() : 'dc-01';
        var ok = R.chance(0.94);
        ev(hora(), 'auth', h, { EventID: ok ? 4624 : 4625, user: DONO[h] || R.um(Object.keys(DONO).map(function (k) { return DONO[k]; })), src_ip: DONO[h] ? HOSTS[h].ip : HOSTS[estacao()].ip, origem: h, LogonType: R.um([2, 3, 7]), resultado: ok ? 'sucesso' : 'falha', mfa: true });
      }
      for (i = 0; i < 380; i++) {
        h = R.um(Object.keys(HOSTS)); var alvo = R.um(['dc-01', 'mon-01', 'oss-core-01', 'bkp-01']);
        ev(hora(), 'network', h, { src_ip: HOSTS[h].ip, dst_ip: HOSTS[alvo].ip, dst_port: R.um([443, 389, 53, 123, 9100]), duracao_ms: R.int(80, 9000), bytes_out: R.int(200, 60000) });
      }
      for (i = 0; i < 260; i++) {
        h = R.chance(0.7) ? estacao() : R.um(LINUX);
        ev(hora(), 'file', h, { EventID: 11, user: DONO[h] || 'svc-app', acao: R.um(['criado', 'lido', 'alterado']), TargetFilename: DONO[h] ? 'C:\\Users\\' + DONO[h] + '\\Documentos\\relatorio-' + R.int(1, 90) + '.xlsx' : '/var/log/app-' + R.int(1, 40) + '.log', tamanho_mb: R.int(1, 24) });
      }
    })();

    /* ---------- sinal de vida do agente de segurança (a cada 30 min) ---------- */
    (function sinais() {
      var R = sorteio(semente + ':sinais');
      var volta = [Infinity, INICIO[6] + 3 * HORA, INICIO[6] + 75 * MIN][L];
      Object.keys(HOSTS).forEach(function (h) {
        if (h === 'vpn-borda-01') return;                // o appliance de borda não aceita agente
        var fase = R.int(0, 29) * MIN;
        JANELAS.forEach(function (j) {
          for (var ts = j.ini + fase; ts < j.fim; ts += 30 * MIN) {
            if (ligado[7] && h === 'jump-01' && ts >= INICIO[6] && ts < volta) continue;
            ev(ts, 'service', h, { servico: 'protecao-endpoint', estado: 'sinal de vida', versao: '8.4' });
          }
        });
      });
    })();

    /* ---------- parece ataque, mas é legítimo ---------- */
    (function legitimos() {
      var R = sorteio(semente + ':legitimos'), i, ts;
      for (i = 0; i < 90; i++) ev(t(-7, 21, 10) + i * 5000 + R.int(0, 2500), 'web', 'vpn-borda-01', { src_ip: '192.0.2.50', method: 'GET', path: '/verificacao/' + R.int(1000, 9999), status: R.chance(0.85) ? 404 : 200, user_agent: 'varredura-autorizada/3.1', bytes: R.int(200, 900) }, leg('varredura'));
      for (i = 0; i < 14; i++) ev(t(-7, 23, 5) + i * 4000, 'file', 'web-portal-02', { EventID: 11, user: 'svc-deploy', acao: 'criado', TargetFilename: '/var/www/portal/pagina-' + (i + 1) + '.jsp', Image: '/usr/bin/publicador', mudanca: 'CHG-1038', tamanho_mb: 1 }, leg('deploy'));
      [0, 1].forEach(function (d) {
        ts = t(d, 2, R.int(0, 8));
        ev(ts, 'process', 'bkp-01', { user: 'svc-backup', Image: '/usr/bin/compactador', ParentImage: '/usr/sbin/agendador-backup', CommandLine: 'compactador --senha [MASCARADO] copia-diaria' }, leg('backup'));
        ev(ts + 9 * MIN, 'file', 'bkp-01', { EventID: 11, user: 'svc-backup', acao: 'criado', TargetFilename: '/backup/copia-d' + (d + 1) + '.arq', tamanho_mb: R.int(5200, 6800) }, leg('backup'));
        for (i = 0; i < 10; i++) ev(ts + 10 * MIN + i * 2 * MIN, 'proxy', 'bkp-01', { user: 'svc-backup', src_ip: HOSTS['bkp-01'].ip, dominio: 'cofre-backup.example', dst_ip: '192.0.2.80', idade_dominio_dias: 3100, method: 'PUT', bytes_out: R.int(480, 640) * 1048576, bytes_in: 900 }, leg('backup'));
      });
      ts = t(0, 3, R.int(15, 25));
      ev(ts, 'auth', 'jump-01', { EventID: 4624, user: 'adm.rede02', src_ip: HOSTS['ws-adm-04'].ip, origem: 'ws-adm-04', LogonType: 10, resultado: 'sucesso', mfa: true, mudanca: 'CHG-1042' }, leg('plantao'));
      ev(ts + 3 * MIN, 'auth', 'oss-gerencia-03', { user: 'adm.rede02', src_ip: HOSTS['jump-01'].ip, origem: 'jump-01', metodo: 'ssh', resultado: 'sucesso', mfa: true, mudanca: 'CHG-1042' }, leg('plantao'));
      for (i = 0; i < 4; i++) ev(ts + (5 + i * 2) * MIN, 'process', 'oss-gerencia-03', { user: 'adm.rede02', Image: '/usr/bin/gestor-config', ParentImage: '/usr/sbin/sshd', CommandLine: 'gestor-config ler [MASCARADO]', mudanca: 'CHG-1042' }, leg('plantao'));
      WINDOWS.forEach(function (h, k) {
        ev(t(0, 6, 10 + k * 3), 'process', h, { EventID: 1, user: 'SYSTEM', Image: 'C:\\Windows\\System32\\powershell.exe', ParentImage: 'C:\\Program Files\\Inventario\\gestao-endpoint.exe', CommandLine: 'powershell.exe -EncodedCommand [MASCARADO]' }, leg('inventario'));
      });
      JANELAS.forEach(function (j) {
        for (ts = j.ini + 4 * MIN; ts < j.fim; ts += 10 * MIN) ev(ts + R.int(-2000, 2000), 'proxy', 'mon-01', { user: 'svc-monitor', src_ip: HOSTS['mon-01'].ip, dominio: 'telemetria.fabricante.example', dst_ip: '192.0.2.21', idade_dominio_dias: 2900, method: 'POST', bytes_out: R.int(1800, 2400), bytes_in: 320 }, leg('monitor'));
      });
      WINDOWS.forEach(function (h) {
        JANELAS.forEach(function (j) { ev(j.ini + R.n() * (j.fim - j.ini), 'process', h, { EventID: 10, user: 'SYSTEM', SourceImage: 'C:\\Program Files\\Protecao\\protecao-endpoint.exe', TargetImage: 'C:\\Windows\\System32\\lsass.exe', GrantedAccess: '0x1000' }, leg('antivirus')); });
      });
      ts = t(0, 7, R.int(20, 40));
      ev(ts, 'service', 'ws-adm-04', { EventID: 7036, servico: 'protecao-endpoint', estado: 'parado', user: 'SYSTEM', motivo: 'atualizacao 8.4.1' }, leg('atualizacao'));
      ev(ts + 90000, 'service', 'ws-adm-04', { EventID: 7036, servico: 'protecao-endpoint', estado: 'iniciado', user: 'SYSTEM', motivo: 'atualizacao 8.4.1' }, leg('atualizacao'));
      for (i = 0; i < 40; i++) ev(t(0, 1, 0) + i * 3000, 'network', 'mon-01', { src_ip: HOSTS['mon-01'].ip, dst_ip: '10.30.2.' + (i + 1), dst_port: 9100, duracao_ms: R.int(4, 30), bytes_out: 64 }, leg('sonda'));
    })();

    /* ---------- passos do adversário ---------- */
    var P = {
      1: function (R, z) {
        var n = [320, 140, 45][L], dur = [4, 12, 85][L] * MIN;
        for (var i = 0; i < n; i++) {
          var scan = L === 2 ? i % 9 === 0 : L === 1 ? i % 2 === 0 : true, erro = i % 8 !== 0, r = [0];
          if (erro) r.push(1); if (scan) r.push(2);
          ev(z + dur * i / n + R.int(0, 400), 'web', 'vpn-borda-01', { src_ip: SCAN, method: 'GET', path: '/recurso-' + R.int(1000, 9999), status: erro ? R.um([404, 404, 403]) : 200, user_agent: scan ? UA_SCAN : UA[0], bytes: R.int(180, 900) }, atq(1, r));
        }
      },
      2: function (R, z) {
        var n = [5, 2, 1][L];
        for (var i = 0; i < n; i++) ev(z + i * 9000, 'web', 'vpn-borda-01', { src_ip: SCAN, method: 'POST', path: '/portal/sessao', status: 500, user_agent: L === 0 ? UA_SCAN : UA[0], bytes: [98000, 42000, 16000][L] + R.int(0, 900), corpo: '[MASCARADO]' }, atq(2, [0]));
        ev(z + n * 9000, 'service', 'vpn-borda-01', { servico: 'vpn-web', estado: 'erro', motivo: 'falha inesperada no processo de sessão' }, atq(2, [1]));
        ev(z + n * 9000 + 2500, 'process', 'vpn-borda-01', { user: 'vpn-web', Image: L === 2 ? '/usr/bin/vpn-diag' : '/bin/sh', ParentImage: '/usr/sbin/vpn-web', CommandLine: '[MASCARADO]' }, atq(2, [2]));
      },
      3: function (R, z) {
        var pag = ['/var/www/portal/x9.jsp', '/var/www/portal/ajuda2.jsp', '/var/www/portal/estilo-antigo.jsp'][L], url = pag.replace('/var/www', '');
        ev(z, 'file', 'web-portal-02', { EventID: 11, user: 'www-data', acao: 'criado', TargetFilename: pag, Image: '/usr/sbin/httpd', tamanho_mb: 1 }, atq(3, [0]));
        var n = [40, 18, 7][L], sh = [8, 4, 1][L], dur = [15, 25, 30][L] * MIN;
        for (var i = 0; i < n; i++) ev(z + 40000 + dur * i / n + R.int(0, 5000), 'web', 'web-portal-02', { src_ip: HOSTS['vpn-borda-01'].ip, method: 'POST', path: url, status: 200, user_agent: UA[0], bytes: R.int(60, 240) }, atq(3, [2]));
        for (i = 0; i < sh; i++) ev(z + 41500 + dur * i / sh, 'process', 'web-portal-02', { user: 'www-data', Image: '/bin/sh', ParentImage: '/usr/sbin/httpd', CommandLine: '[MASCARADO]' }, atq(3, [1]));
      },
      4: function (R, z) {
        var n = [4, 2, 1][L], pai = ['C:\\Program Files\\Escritorio\\editor.exe', 'C:\\Program Files\\Escritorio\\editor.exe', 'C:\\Windows\\System32\\wbem\\WmiPrvSE.exe'][L];
        for (var i = 0; i < n; i++) {
          var a = z + i * 75000 + R.int(0, 4000);
          ev(a, 'process', 'ws-noc-12', { EventID: 1, user: 'ana.lima', Image: 'C:\\Windows\\System32\\powershell.exe', ParentImage: pai, CommandLine: 'powershell.exe ' + (L === 2 ? '-enc' : '-EncodedCommand') + ' [MASCARADO]' }, atq(4, [1]));
          ev(a + 700, 'process', 'ws-noc-12', { EventID: 4104, user: 'ana.lima', Image: 'C:\\Windows\\System32\\powershell.exe', ScriptBlockText: '[conteúdo decodificado, MASCARADO]' }, atq(4, [0]));
          ev(a + 2600, 'proxy', 'ws-noc-12', { user: 'ana.lima', src_ip: HOSTS['ws-noc-12'].ip, dominio: C2, dst_ip: C2IP, idade_dominio_dias: 3, method: 'GET', bytes_out: R.int(300, 800), bytes_in: R.int(180000, 2400000) }, atq(4, [2]));
        }
      },
      5: function (R, z) {
        var n = [3, 1, 1][L], img = ['C:\\Users\\Public\\ferramenta.exe', 'C:\\Users\\Public\\ferramenta.exe', 'C:\\Windows\\Temp\\diagnostico.exe'][L];
        ev(z, 'auth', 'ws-noc-12', { EventID: 4703, user: 'ana.lima', privilegio: 'SeDebugPrivilege', resultado: 'ativado', Image: img }, atq(5, [2]));
        for (var i = 0; i < n; i++) ev(z + 3000 + i * 8000, 'process', 'ws-noc-12', { EventID: 10, user: 'ana.lima', SourceImage: img, TargetImage: 'C:\\Windows\\System32\\lsass.exe', GrantedAccess: '0x1410' }, atq(5, [0]));
        ev(z + 3000 + n * 8000, 'file', 'ws-noc-12', { EventID: 11, user: 'ana.lima', acao: 'criado', TargetFilename: L === 2 ? 'C:\\Windows\\Temp\\registro.tmp' : 'C:\\Users\\Public\\memoria.dmp', Image: img, tamanho_mb: R.int(48, 70) }, atq(5, [1]));
      },
      6: function (R, z) {
        var n = [6, 3, 1][L];
        for (var i = 0; i < n; i++) ev(z + i * 60000 + R.int(0, 9000), 'auth', 'jump-01', { EventID: 4624, user: 'adm.rede01', src_ip: HOSTS['ws-noc-12'].ip, origem: 'ws-noc-12', LogonType: 10, resultado: 'sucesso', mfa: false }, atq(6, [0, 1, 2]));
      },
      7: function (R, z) {
        ev(z, 'service', 'jump-01', { EventID: 7040, servico: 'protecao-endpoint', estado: 'inicialização alterada para desativada', user: 'adm.rede01' }, atq(7, [0, 2]));
        for (var i = 0; i < [3, 1, 1][L]; i++) ev(z + 4000 + i * 6000, 'service', 'jump-01', { EventID: 7036, servico: 'protecao-endpoint', estado: 'parado', user: 'adm.rede01' }, atq(7, [0]));
      },
      8: function (R, z) {
        var n = [120, 60, 18][L], dur = [2, 8, 30][L] * MIN;
        for (var i = 0; i < n; i++) {
          var a = z + dur * i / n + R.int(0, 300), ip = '10.30.2.' + (i + 1);
          ev(a, 'dns', 'jump-01', { user: 'adm.rede01', query: (i + 1) + '.2.30.10.in-addr.arpa', tipo: 'PTR', resposta: R.chance(0.3) ? 'ok' : 'inexistente' }, atq(8, [1, 2]));
          ev(a + 350, 'network', 'jump-01', { src_ip: HOSTS['jump-01'].ip, dst_ip: ip, dst_port: 22, duracao_ms: R.int(5, 60), bytes_out: 64 }, atq(8, [0, 1, 2]));
        }
      },
      9: function (R, z) {
        var n = [4, 2, 1][L], c = [12, 6, 3][L];
        for (var i = 0; i < n; i++) ev(z + i * 4 * MIN, 'auth', 'oss-gerencia-03', { user: 'adm.rede01', src_ip: HOSTS['jump-01'].ip, origem: 'jump-01', metodo: 'ssh', resultado: 'sucesso', mfa: false, mudanca: null }, atq(9, [0, 1]));
        for (i = 0; i < c; i++) ev(z + 30000 + i * [8000, 25000, 240000][L], 'process', 'oss-gerencia-03', { user: 'adm.rede01', Image: '/usr/bin/gestor-config', ParentImage: '/usr/sbin/sshd', CommandLine: 'gestor-config ler [MASCARADO]', mudanca: null }, atq(9, [2]));
      },
      10: function (R, z) {
        var n = [200, 80, 25][L], dur = [2, 5, 13][L] * MIN;
        for (var i = 0; i < n; i++) ev(z + dur * i / n, 'file', 'oss-gerencia-03', { EventID: 11, user: 'adm.rede01', acao: 'lido', TargetFilename: '/etc/rede/elemento-' + (i + 1) + '.conf', tamanho_mb: 1 }, atq(10, [2]));
        ev(z + dur + 5000, 'process', 'oss-gerencia-03', { user: 'adm.rede01', Image: '/usr/bin/compactador', ParentImage: '/bin/sh', CommandLine: 'compactador --senha [MASCARADO] [MASCARADO]' }, atq(10, [0]));
        ev(z + dur + 90000, 'file', 'oss-gerencia-03', { EventID: 11, user: 'adm.rede01', acao: 'criado', TargetFilename: ['/tmp/pacote.arq', '/tmp/pacote.arq', '/var/tmp/.cache-0310'][L], tamanho_mb: [2400, 2400, 480][L] }, atq(10, [1]));
      },
      11: function (R, z) {
        var passo = [60000, 300000, 900000][L], jit = [0.01, 0.06, 0.15][L];
        for (var a = z; a < JANELAS[2].fim; a += passo * (1 + (R.n() * 2 - 1) * jit)) {
          ev(a - 400, 'dns', 'oss-gerencia-03', { user: 'adm.rede01', query: C2, tipo: 'A', resposta: 'ok' }, atq(11, [1]));
          ev(a, 'proxy', 'oss-gerencia-03', { user: 'adm.rede01', src_ip: HOSTS['oss-gerencia-03'].ip, dominio: C2, dst_ip: C2IP, idade_dominio_dias: 4, method: 'POST', bytes_out: R.int(400, 700), bytes_in: R.int(200, 420) }, atq(11, [0, 1, 2]));
        }
      },
      12: function (R, z) {
        var n = [6, 24, 40][L], mb = [400, 100, 12][L], dur = [6, 45, 110][L] * MIN;
        for (var i = 0; i < n; i++) ev(z + dur * i / n + R.int(0, 4000), 'proxy', 'oss-gerencia-03', { user: 'adm.rede01', src_ip: HOSTS['oss-gerencia-03'].ip, dominio: C2, dst_ip: C2IP, idade_dominio_dias: 4, method: 'POST', bytes_out: mb * 1048576 + R.int(0, 90000), bytes_in: R.int(200, 420) }, atq(12, [0, 1, 2]));
      }
    };
    for (var k = 1; k <= 12; k++) if (ligado[k]) P[k](sorteio(semente + ':p' + k + ':' + nivel), INICIO[k - 1]);

    /* ---------- ordem, IDs e gabarito ---------- */
    bruto.sort(function (a, b) { return a.ts - b.ts || a.o - b.o; });
    var gabarito = {}, eventos = bruto.map(function (b, i) {
      var id = 'E' + ('0000' + (i + 1)).slice(-5);
      if (b.m) gabarito[id] = b.m;
      var e = { id: id, ts: b.ts, hora: iso(b.ts), categoria: b.cat, host: b.host };
      Object.keys(b.c).forEach(function (c) { e[c] = b.c[c]; });
      return e;
    });
    return { semente: semente, nivel: nivel, passos: Object.keys(ligado).map(Number).sort(function (a, b) { return a - b; }), eventos: eventos, gabarito: gabarito };
  }
  function iso(ts) { return new Date(ts - 3 * HORA).toISOString().slice(0, 19) + '-03:00'; }

  var api = { gerar: gerar, iso: iso, JANELAS: JANELAS, INICIO: INICIO, HOSTS: HOSTS, CATS: CATS, NIVEIS: NIVEIS, LEGITIMOS: LEGITIMOS, D1: D1 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.PT_TEL = api;
})(typeof window !== 'undefined' ? window : this);
