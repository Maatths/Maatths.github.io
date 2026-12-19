/* Mini-SOC · gerador de logs de autenticação sintéticos.
   Tudo é fictício: empresa, usuários e IPs. Os IPs vêm das faixas reservadas
   para documentação (RFC 5737: 192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24).
   A mesma semente gera sempre o mesmo cenário. */
window.SOC = window.SOC || {};

(function () {
  'use strict';

  /* PRNG determinístico (mulberry32) e hash da semente */
  function hashSemente(txt) {
    var h = 1779033703 ^ txt.length;
    for (var i = 0; i < txt.length; i++) { h = Math.imul(h ^ txt.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }
  function prng(seed) {
    var a = seed >>> 0;
    var r = function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    r.int = function (min, max) { return min + Math.floor(r() * (max - min + 1)); };
    r.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    r.chance = function (p) { return r() < p; };
    return r;
  }

  var CIDADES = {
    'São Paulo':      { pais: 'BR', lat: -23.55, lon: -46.63 },
    'Rio de Janeiro': { pais: 'BR', lat: -22.91, lon: -43.17 },
    'Belo Horizonte': { pais: 'BR', lat: -19.92, lon: -43.94 },
    'Curitiba':       { pais: 'BR', lat: -25.43, lon: -49.27 },
    'Porto Alegre':   { pais: 'BR', lat: -30.03, lon: -51.23 },
    'Recife':         { pais: 'BR', lat: -8.05,  lon: -34.88 },
    'Salvador':       { pais: 'BR', lat: -12.97, lon: -38.50 },
    'Brasília':       { pais: 'BR', lat: -15.79, lon: -47.88 },
    'Fortaleza':      { pais: 'BR', lat: -3.73,  lon: -38.52 },
    'Manaus':         { pais: 'BR', lat: -3.12,  lon: -60.02 },
    'Amsterdã':       { pais: 'NL', lat: 52.37,  lon: 4.90 },
    'Ashburn':        { pais: 'US', lat: 39.04,  lon: -77.49 },
    'Singapura':      { pais: 'SG', lat: 1.35,   lon: 103.82 },
    'Frankfurt':      { pais: 'DE', lat: 50.11,  lon: 8.68 },
    'São Petersburgo':{ pais: 'RU', lat: 59.93,  lon: 30.36 },
    'Lagos':          { pais: 'NG', lat: 6.52,   lon: 3.38 }
  };
  var BR = ['São Paulo', 'São Paulo', 'São Paulo', 'São Paulo', 'Rio de Janeiro', 'Rio de Janeiro', 'Belo Horizonte', 'Curitiba', 'Porto Alegre', 'Recife', 'Salvador', 'Brasília', 'Fortaleza', 'Manaus'];
  var EXTERIOR = ['Amsterdã', 'Ashburn', 'Singapura', 'Frankfurt', 'São Petersburgo', 'Lagos'];
  var ESCRITORIO = { 'São Paulo': '198.51.100.10', 'Rio de Janeiro': '198.51.100.20' };

  var NOMES = ['ana', 'bruno', 'carla', 'diego', 'elisa', 'felipe', 'gabriela', 'heitor', 'isabela', 'joao', 'karina', 'lucas', 'marina', 'nicolas', 'olivia', 'paulo', 'quiteria', 'rafael', 'sofia', 'tiago', 'ursula', 'vitor', 'wesley', 'yasmin', 'zeca', 'beatriz', 'caio', 'debora', 'enzo', 'fernanda', 'gustavo', 'helena', 'igor', 'julia', 'leonardo', 'manuela'];
  var SOBRENOMES = ['silva', 'santos', 'oliveira', 'souza', 'lima', 'pereira', 'costa', 'rodrigues', 'almeida', 'nascimento', 'araujo', 'ribeiro', 'carvalho', 'gomes', 'martins', 'rocha', 'barbosa', 'teixeira', 'moreira', 'cardoso', 'freitas', 'dias', 'campos', 'vieira', 'monteiro', 'mendes', 'nunes', 'pinto'];
  var FALSOS = ['admin', 'teste', 'suporte', 'backup', 'root', 'administrador', 'ti', 'scanner', 'guest', 'helpdesk'];

  SOC.CIDADES = CIDADES;
  SOC.DIA = Date.UTC(2026, 11, 15, 0, 0, 0);   // dia simulado: terça-feira, 15/12/2026 (horário local tratado como UTC)
  SOC.MIN = 60000; SOC.HORA = 3600000;

  SOC.TIPOS = {
    forca_bruta:         { nome: 'Força bruta',                     tecnica: 'T1110.001' },
    spraying:            { nome: 'Password spraying',               tecnica: 'T1110.003' },
    sucesso_apos_falhas: { nome: 'Invasão por força bruta (sucesso após falhas)', tecnica: 'T1110' },
    viagem:              { nome: 'Sessão roubada (viagem impossível)', tecnica: 'T1078' },
    mfa_fadiga:          { nome: 'Fadiga de MFA',                   tecnica: 'T1621' },
    privilegiada:        { nome: 'Conta privilegiada de madrugada', tecnica: 'T1078.002' }
  };

  SOC.CONFIG_PADRAO = {
    semente: 'soc-2026',
    usuarios: 300,
    ataques: { forca_bruta: 2, spraying: 1, sucesso_apos_falhas: 1, viagem: 1, mfa_fadiga: 1, privilegiada: 1 }
  };

  SOC.gerar = function (cfg) {
    var r = prng(hashSemente(String(cfg.semente)));
    var D = SOC.DIA, M = SOC.MIN, H = SOC.HORA;
    var ev = [];
    function add(o) {
      var c = CIDADES[o.cidade];
      ev.push({
        ts: Math.round(o.ts), usuario: o.usuario, ip: o.ip, cidade: o.cidade, pais: c.pais, lat: c.lat, lon: c.lon,
        app: o.app || 'SSO', resultado: o.resultado, motivo: o.motivo || '', mfa: o.mfa || '',
        priv: !!o.priv, ataque: o.ataque || null
      });
    }

    /* ---- Usuários ---- */
    var nomes = [];
    NOMES.forEach(function (n) { SOBRENOMES.forEach(function (s) { nomes.push(n + '.' + s); }); });
    for (var i = nomes.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = nomes[i]; nomes[i] = nomes[j]; nomes[j] = t; }
    var n = Math.max(20, Math.min(1000, cfg.usuarios | 0));
    var usuarios = [];
    for (var k = 0; k < n; k++) {
      var nome = k < nomes.length ? nomes[k] : nomes[k % nomes.length] + (Math.floor(k / nomes.length) + 1);
      var cidade = r.pick(BR);
      var escritorio = ESCRITORIO[cidade] && r.chance(0.65);
      usuarios.push({
        nome: nome, cidade: cidade, escritorio: !!escritorio,
        ip: escritorio ? ESCRITORIO[cidade] : '192.0.2.' + r.int(2, 254),
        logins: r.int(3, 14)
      });
    }
    var admins = usuarios.slice(0, 6).map(function (u) {
      return { nome: 'adm.' + u.nome, cidade: u.cidade, ip: ESCRITORIO[u.cidade] || '198.51.100.10', dono: u };
    });
    // viajantes legítimos (voo doméstico: velocidade aparente abaixo de 900 km/h)
    var viajantes = usuarios.slice(6, 8);

    /* ---- Tráfego normal ---- */
    function horaTrabalho() {
      var x = r();
      if (x < 0.05) return r.int(6, 7) * H + r.int(0, 59) * M;
      if (x < 0.12) return r.int(19, 22) * H + r.int(0, 59) * M;
      return 8 * H + r() * 11 * H;
    }
    function loginNormal(u, ts, ip, cidade) {
      var app = u.escritorio ? 'SSO' : (r.chance(0.3) ? 'VPN' : 'SSO');
      var t = ts;
      if (r.chance(0.06)) {                                   // erro de digitação seguido de sucesso
        var erros = r.int(1, 2);
        for (var e = 0; e < erros; e++) {
          add({ ts: t, usuario: u.nome, ip: ip, cidade: cidade, app: app, resultado: 'falha', motivo: 'senha incorreta' });
          t += r.int(8, 45) * 1000;
        }
      }
      if (r.chance(0.03)) {                                   // MFA negado por engano
        add({ ts: t, usuario: u.nome, ip: ip, cidade: cidade, app: app, resultado: 'falha', motivo: 'MFA negado', mfa: 'negado' });
        t += r.int(15, 60) * 1000;
      }
      add({ ts: t, usuario: u.nome, ip: ip, cidade: cidade, app: app, resultado: 'sucesso', mfa: 'aprovado' });
    }
    usuarios.forEach(function (u, idx) {
      var viaja = viajantes.indexOf(u) >= 0;
      var destino = u.cidade === 'Recife' ? 'Fortaleza' : 'Recife';
      var corte = 12 * H + r.int(0, 90) * M;                 // chega ao destino 4h depois de sair
      var horas = [];
      for (var q = 0; q < u.logins; q++) horas.push(horaTrabalho());
      if (viaja) { horas.push(7.5 * H + r.int(0, 30) * M); horas.push(corte - 4 * H); horas.push(corte + 10 * M); }
      horas.sort(function (a, b) { return a - b; });
      horas.forEach(function (h) {
        if (viaja && h > corte - 4 * H && h < corte) return;   // em voo
        if (viaja && h >= corte) loginNormal(u, D + h, '192.0.2.' + (200 + idx % 50), destino);
        else loginNormal(u, D + h, u.ip, u.cidade);
      });
    });
    // esqueceu a senha: falhas seguidas sem sucesso (vai redefinir pelo help desk)
    for (var f = 0; f < Math.max(1, Math.round(n / 120)); f++) {
      var u2 = r.pick(usuarios.slice(8)), t2 = D + 8 * H + r() * 9 * H, qtd = r.int(5, 7);
      for (var g = 0; g < qtd; g++) { add({ ts: t2, usuario: u2.nome, ip: u2.ip, cidade: u2.cidade, resultado: 'falha', motivo: 'senha incorreta' }); t2 += r.int(20, 70) * 1000; }
    }
    // administradores: horário comercial e um plantão legítimo às 21h
    admins.forEach(function (a, i) {
      var vezes = r.int(2, 4);
      for (var v = 0; v < vezes; v++) add({ ts: D + 8 * H + r() * 10.5 * H, usuario: a.nome, ip: a.ip, cidade: a.cidade, resultado: 'sucesso', mfa: 'aprovado', priv: true });
      if (i === 0) add({ ts: D + 21 * H + r.int(20, 50) * M, usuario: a.nome, ip: a.dono.escritorio ? '192.0.2.' + r.int(2, 254) : a.dono.ip, cidade: a.cidade, resultado: 'sucesso', mfa: 'aprovado', priv: true });
    });

    /* ---- Ataques injetados (gabarito) ---- */
    var ataques = [], seq = 0;
    function ipAtacante() { return '203.0.113.' + r.int(2, 254); }
    function novo(tipo, alvo, ip, cidade, ini) {
      var a = { id: 'A' + (++seq), tipo: tipo, alvo: alvo, ip: ip, cidade: cidade, ini: ini, fim: ini };
      ataques.push(a); return a;
    }
    function addAtq(a, o) { o.ataque = a.id; add(o); a.fim = Math.max(a.fim, o.ts); }
    var normais = usuarios.slice(8);
    var A = cfg.ataques || {};

    for (var b = 0; b < (A.forca_bruta || 0); b++) {
      var alvo = r.pick(normais), ip = ipAtacante(), cid = r.pick(EXTERIOR), t0 = D + r.int(0, 23) * H + r.int(0, 40) * M;
      var at = novo('forca_bruta', alvo.nome, ip, cid, t0), tt = t0;
      for (var x = r.int(20, 40); x > 0; x--) { addAtq(at, { ts: tt, usuario: alvo.nome, ip: ip, cidade: cid, app: 'SSO', resultado: 'falha', motivo: 'senha incorreta' }); tt += r.int(8, 20) * 1000; }
    }
    for (var s = 0; s < (A.spraying || 0); s++) {
      var ips = ipAtacante(), cids = r.pick(EXTERIOR), ts0 = D + r.int(0, 22) * H + r.int(0, 30) * M;
      var as = novo('spraying', 'vários usuários', ips, cids, ts0), tsx = ts0;
      var alvos = normais.slice().sort(function () { return r() - 0.5; }).slice(0, r.int(20, 28)).map(function (u) { return u.nome; })
        .concat(FALSOS.slice(0, r.int(4, 7)));
      alvos.sort(function () { return r() - 0.5; }).forEach(function (nm) {
        addAtq(as, { ts: tsx, usuario: nm, ip: ips, cidade: cids, app: 'VPN', resultado: 'falha', motivo: FALSOS.indexOf(nm) >= 0 ? 'usuário inexistente' : 'senha incorreta' });
        tsx += r.int(30, 60) * 1000;
      });
    }
    for (var c = 0; c < (A.sucesso_apos_falhas || 0); c++) {
      var alvoc = r.pick(normais), ipc = ipAtacante(), cidc = r.pick(EXTERIOR), tc = D + r.int(0, 22) * H + r.int(0, 40) * M;
      var ac = novo('sucesso_apos_falhas', alvoc.nome, ipc, cidc, tc);
      for (var y = r.int(12, 16); y > 0; y--) { addAtq(ac, { ts: tc, usuario: alvoc.nome, ip: ipc, cidade: cidc, app: 'VPN', resultado: 'falha', motivo: 'senha incorreta' }); tc += r.int(15, 30) * 1000; }
      addAtq(ac, { ts: tc, usuario: alvoc.nome, ip: ipc, cidade: cidc, app: 'VPN', resultado: 'sucesso', mfa: 'não exigido (VPN legada)' });
    }
    for (var v2 = 0; v2 < (A.viagem || 0); v2++) {
      var alvov = r.pick(normais);
      var legit = ev.filter(function (e) { return e.usuario === alvov.nome && e.resultado === 'sucesso' && !e.ataque && e.ts < D + 21 * H; });
      var base = legit.length ? r.pick(legit).ts : D + 10 * H;
      var ipv = ipAtacante(), cidv = r.pick(EXTERIOR), tv = base + r.int(30, 90) * M;
      var av = novo('viagem', alvov.nome, ipv, cidv, tv);
      addAtq(av, { ts: tv, usuario: alvov.nome, ip: ipv, cidade: cidv, app: 'SSO', resultado: 'sucesso', mfa: 'aprovado (token reutilizado)' });
      addAtq(av, { ts: tv + r.int(5, 20) * M, usuario: alvov.nome, ip: ipv, cidade: cidv, app: 'SSO', resultado: 'sucesso', mfa: 'aprovado (token reutilizado)' });
    }
    for (var m = 0; m < (A.mfa_fadiga || 0); m++) {
      var alvom = r.pick(normais), ipm = ipAtacante(), cidm = r.pick(EXTERIOR), tm = D + r.int(19, 22) * H + r.int(0, 30) * M;
      var am = novo('mfa_fadiga', alvom.nome, ipm, cidm, tm);
      for (var z = r.int(8, 12); z > 0; z--) { addAtq(am, { ts: tm, usuario: alvom.nome, ip: ipm, cidade: cidm, app: 'SSO', resultado: 'falha', motivo: 'MFA negado', mfa: 'negado' }); tm += r.int(40, 90) * 1000; }
      addAtq(am, { ts: tm, usuario: alvom.nome, ip: ipm, cidade: cidm, app: 'SSO', resultado: 'sucesso', mfa: 'aprovado' });
    }
    for (var p = 0; p < (A.privilegiada || 0); p++) {
      var adm = admins[(p + 1) % admins.length], ipp = ipAtacante(), cidp = r.pick(EXTERIOR), tp = D + 2 * H + r.int(0, 150) * M;
      var ap = novo('privilegiada', adm.nome, ipp, cidp, tp);
      for (var w = r.int(2, 4); w > 0; w--) { addAtq(ap, { ts: tp, usuario: adm.nome, ip: ipp, cidade: cidp, app: 'VPN', resultado: 'sucesso', mfa: 'aprovado', priv: true }); tp += r.int(4, 12) * M; }
    }

    ev.sort(function (a1, a2) { return a1.ts - a2.ts; });
    ev.forEach(function (e, i3) { e.id = i3; });
    return { eventos: ev, ataques: ataques, rotulado: true, origem: 'sintetico', usuarios: n, admins: admins.length };
  };
})();
