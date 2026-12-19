/* Mini-SOC · motor de regras de detecção e avaliação contra o gabarito. */
window.SOC = window.SOC || {};

(function () {
  'use strict';
  var MIN = 60000;

  SOC.TATICAS = {
    TA0001: 'Acesso inicial', TA0003: 'Persistência', TA0004: 'Escalada de privilégio',
    TA0005: 'Evasão de defesa', TA0006: 'Acesso a credenciais'
  };

  SOC.REGRAS = [
    { id: 'BF', nome: 'Força bruta contra uma conta', sev: 'media',
      tecnica: 'T1110.001', tecnicaNome: 'Brute Force: Password Guessing', taticas: ['TA0006'],
      desc: 'Muitas falhas de senha para o mesmo usuário vindas do mesmo IP numa janela curta.',
      params: [
        { k: 'n', nome: 'Falhas mínimas', min: 3, max: 30, passo: 1, padrao: 10 },
        { k: 'w', nome: 'Janela (min)', min: 1, max: 60, passo: 1, padrao: 10 }
      ],
      resposta: ['Bloquear temporariamente o IP de origem no WAF/firewall', 'Confirmar com o usuário se houve tentativa legítima', 'Verificar se a conta está protegida por MFA'] },
    { id: 'PS', nome: 'Password spraying', sev: 'alta',
      tecnica: 'T1110.003', tecnicaNome: 'Brute Force: Password Spraying', taticas: ['TA0006'],
      desc: 'Um mesmo IP falha em muitos usuários diferentes. Falhas corrigidas por um sucesso logo depois (erro de digitação) não contam, o que evita alarmes nos IPs do escritório.',
      params: [
        { k: 'n', nome: 'Usuários distintos', min: 3, max: 30, passo: 1, padrao: 8 },
        { k: 'w', nome: 'Janela (min)', min: 5, max: 120, passo: 5, padrao: 30 }
      ],
      resposta: ['Bloquear o IP e a faixa de origem', 'Listar contas que tiveram sucesso a partir do mesmo IP', 'Forçar troca de senha das contas válidas tentadas, se houver indício de vazamento'] },
    { id: 'SF', nome: 'Sucesso após várias falhas', sev: 'critica',
      tecnica: 'T1110', tecnicaNome: 'Brute Force', taticas: ['TA0006'],
      desc: 'Um login bem-sucedido precedido de muitas falhas do mesmo usuário e IP: sinal de senha descoberta.',
      params: [
        { k: 'n', nome: 'Falhas antes do sucesso', min: 2, max: 20, passo: 1, padrao: 8 },
        { k: 'w', nome: 'Janela (min)', min: 5, max: 60, passo: 5, padrao: 15 }
      ],
      resposta: ['Encerrar as sessões ativas e bloquear a conta', 'Trocar a senha e revisar o MFA da conta', 'Investigar o que a conta acessou após o login'] },
    { id: 'VI', nome: 'Viagem impossível', sev: 'alta',
      tecnica: 'T1078', tecnicaNome: 'Valid Accounts', taticas: ['TA0001', 'TA0003', 'TA0004', 'TA0005'],
      desc: 'Dois logins bem-sucedidos do mesmo usuário em lugares tão distantes que exigiriam uma velocidade impossível.',
      params: [
        { k: 'v', nome: 'Velocidade máx. (km/h)', min: 300, max: 2000, passo: 50, padrao: 900 },
        { k: 'd', nome: 'Distância mín. (km)', min: 100, max: 2000, passo: 50, padrao: 500 }
      ],
      resposta: ['Revogar tokens e sessões do usuário', 'Confirmar com o usuário onde ele está', 'Verificar dispositivos registrados no MFA'] },
    { id: 'MF', nome: 'Fadiga de MFA', sev: 'alta',
      tecnica: 'T1621', tecnicaNome: 'Multi-Factor Authentication Request Generation', taticas: ['TA0006'],
      desc: 'Várias notificações de MFA negadas para o mesmo usuário em pouco tempo: alguém já tem a senha e insiste até a vítima aprovar.',
      params: [
        { k: 'n', nome: 'Negações mínimas', min: 2, max: 15, passo: 1, padrao: 5 },
        { k: 'w', nome: 'Janela (min)', min: 5, max: 60, passo: 5, padrao: 15 }
      ],
      resposta: ['Trocar a senha imediatamente (ela já vazou)', 'Ativar MFA com número correspondente (number matching)', 'Se houve aprovação, revogar a sessão e investigar'] },
    { id: 'PH', nome: 'Conta privilegiada fora do horário', sev: 'alta',
      tecnica: 'T1078.002', tecnicaNome: 'Valid Accounts: Domain Accounts', taticas: ['TA0001', 'TA0003', 'TA0004', 'TA0005'],
      desc: 'Login bem-sucedido de conta administrativa fora da janela de operação.',
      params: [
        { k: 'ini', nome: 'Início da janela (h)', min: 0, max: 12, passo: 1, padrao: 7 },
        { k: 'fim', nome: 'Fim da janela (h)', min: 13, max: 24, passo: 1, padrao: 22 }
      ],
      resposta: ['Confirmar se existe mudança ou plantão aprovado para o horário', 'Se não houver, desativar a conta e revisar as ações executadas', 'Revisar o uso de cofre de senhas (PAM) para contas administrativas'] }
  ];
  SOC.REGRA = {}; SOC.REGRAS.forEach(function (r) { SOC.REGRA[r.id] = r; });
  SOC.SEV = { critica: { nome: 'Crítica', ordem: 0, cor: '#f87171' }, alta: { nome: 'Alta', ordem: 1, cor: '#fb923c' }, media: { nome: 'Média', ordem: 2, cor: '#fbbf24' } };

  SOC.paramsPadrao = function () {
    var p = {};
    SOC.REGRAS.forEach(function (r) { p[r.id] = { ativa: true }; r.params.forEach(function (x) { p[r.id][x.k] = x.padrao; }); });
    return p;
  };

  function distKm(a, b) {
    var R = 6371, toR = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toR, dLon = (b.lon - a.lon) * toR;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  SOC.distKm = distKm;

  /* Agrupa eventos por chave numa janela deslizante. Abre alerta quando a medida atinge n
     e continua somando eventos enquanto o intervalo entre eles for menor que a janela. */
  function janela(eventos, chave, medida, n, w, criar) {
    var grupos = {}, alertas = [];
    eventos.forEach(function (e) {
      var k = chave(e); if (k === null) return;
      var g = grupos[k] || (grupos[k] = { fila: [], aberto: null });
      if (g.aberto) {
        if (e.ts - g.aberto.fim <= w) { g.aberto.eventos.push(e.id); g.aberto.fim = e.ts; return; }
        g.aberto = null; g.fila = [];
      }
      g.fila.push(e);
      while (g.fila.length && e.ts - g.fila[0].ts > w) g.fila.shift();
      if (medida(g.fila) >= n) {
        var a = criar(g.fila);
        a.eventos = g.fila.map(function (x) { return x.id; });
        a.ini = g.fila[0].ts; a.fim = e.ts; a.disparo = e.ts;
        alertas.push(a); g.aberto = a;
      }
    });
    return alertas;
  }

  SOC.detectar = function (dados, P) {
    var ev = dados.eventos, alertas = [];
    // marca falhas "corrigidas": mesmo usuário e IP com sucesso até 5 min depois
    var ultimoSucesso = {};
    for (var i = ev.length - 1; i >= 0; i--) {
      var e = ev[i], k = e.usuario + '|' + e.ip;
      if (e.resultado === 'sucesso') ultimoSucesso[k] = e.ts;
      else e._corrigida = ultimoSucesso[k] !== undefined && ultimoSucesso[k] - e.ts <= 5 * MIN;
    }
    var falhasSenha = ev.filter(function (e) { return e.resultado === 'falha' && e.motivo !== 'MFA negado'; });

    if (P.BF.ativa) alertas = alertas.concat(janela(falhasSenha,
      function (e) { return e.usuario + '|' + e.ip; },
      function (f) { return f.length; }, P.BF.n, P.BF.w * MIN,
      function (f) { return { regra: 'BF', usuario: f[0].usuario, ip: f[0].ip }; }));

    if (P.PS.ativa) alertas = alertas.concat(janela(falhasSenha.filter(function (e) { return !e._corrigida; }),
      function (e) { return e.ip; },
      function (f) { var u = {}; f.forEach(function (x) { u[x.usuario] = 1; }); return Object.keys(u).length; }, P.PS.n, P.PS.w * MIN,
      function (f) { return { regra: 'PS', usuario: 'vários', ip: f[0].ip }; }));

    if (P.MF.ativa) alertas = alertas.concat(janela(ev.filter(function (e) { return e.motivo === 'MFA negado'; }),
      function (e) { return e.usuario; },
      function (f) { return f.length; }, P.MF.n, P.MF.w * MIN,
      function (f) { return { regra: 'MF', usuario: f[0].usuario, ip: f[0].ip }; }));

    if (P.SF.ativa) {
      var hist = {};
      ev.forEach(function (e) {
        var k = e.usuario + '|' + e.ip, h = hist[k] || (hist[k] = []);
        if (e.resultado === 'falha' && e.motivo !== 'MFA negado') { h.push(e); return; }
        if (e.resultado !== 'sucesso') return;
        var antes = h.filter(function (x) { return e.ts - x.ts <= P.SF.w * MIN; });
        if (antes.length >= P.SF.n) {
          alertas.push({ regra: 'SF', usuario: e.usuario, ip: e.ip, ini: antes[0].ts, fim: e.ts, disparo: e.ts, eventos: antes.map(function (x) { return x.id; }).concat(e.id) });
        }
        hist[k] = [];
      });
    }

    if (P.VI.ativa) {
      var porUsuario = {};
      ev.forEach(function (e) { if (e.resultado === 'sucesso' && typeof e.lat === 'number' && typeof e.lon === 'number') (porUsuario[e.usuario] = porUsuario[e.usuario] || []).push(e); });
      Object.keys(porUsuario).forEach(function (u) {
        var l = porUsuario[u], atual = null;
        for (var j = 1; j < l.length; j++) {
          var a = l[j - 1], b = l[j], d = distKm(a, b), h = Math.max((b.ts - a.ts) / 3600000, 1 / 60);
          var vel = d / h;
          if (d >= P.VI.d && vel > P.VI.v) {
            // ida e volta do mesmo episódio (até 6 h depois) viram um único alerta
            if (atual && a.ts - atual.fim <= 6 * 60 * MIN) {
              if (atual.eventos.indexOf(a.id) < 0) atual.eventos.push(a.id);
              atual.eventos.push(b.id); atual.fim = b.ts; atual.velMax = Math.max(atual.velMax, vel);
            } else { atual = { regra: 'VI', usuario: u, ip: b.ip, ini: a.ts, fim: b.ts, disparo: b.ts, eventos: [a.id, b.id], velMax: vel, de: a.cidade, para: b.cidade, km: d }; alertas.push(atual); }
          }
        }
      });
    }

    if (P.PH.ativa) {
      var abertos = {};
      ev.forEach(function (e) {
        if (!e.priv || e.resultado !== 'sucesso') return;
        var hora = new Date(e.ts).getUTCHours();
        if (hora >= P.PH.ini && hora < P.PH.fim) return;
        var a = abertos[e.usuario];
        if (a && e.ts - a.fim <= 60 * MIN) { a.eventos.push(e.id); a.fim = e.ts; return; }
        abertos[e.usuario] = { regra: 'PH', usuario: e.usuario, ip: e.ip, ini: e.ts, fim: e.ts, disparo: e.ts, eventos: [e.id] };
        alertas.push(abertos[e.usuario]);
      });
    }

    // severidade, resumo e veredito pelo gabarito
    alertas.forEach(function (a) {
      var r = SOC.REGRA[a.regra];
      a.sev = r.sev;
      a.disparo = a.disparo || a.ini;   // momento em que o alerta dispararia em tempo real
      if (a.regra === 'MF') {
        var ult = a.eventos[a.eventos.length - 1], depois = ev.slice(ult + 1, ult + 40).filter(function (x) { return x.usuario === a.usuario && x.resultado === 'sucesso' && x.ts - ev[ult].ts <= 10 * MIN; })[0];
        if (depois) { a.eventos.push(depois.id); a.fim = depois.ts; a.sev = 'critica'; a.aprovado = true; }
      }
      var ataques = {};
      a.eventos.forEach(function (id) { if (ev[id].ataque) ataques[ev[id].ataque] = 1; });
      a.ataques = Object.keys(ataques);
      a.vp = dados.rotulado ? a.ataques.length > 0 : null;
      a.chave = a.regra + '|' + a.usuario + '|' + a.ip + '|' + a.ini;
      a.resumo = resumo(a, ev);
    });
    alertas.sort(function (x, y) { return SOC.SEV[x.sev].ordem - SOC.SEV[y.sev].ordem || x.ini - y.ini; });
    alertas.forEach(function (a, i2) { a.n = i2 + 1; });
    return alertas;
  };

  function resumo(a, ev) {
    var q = a.eventos.length;
    switch (a.regra) {
      case 'BF': return q + ' falhas de senha para ' + a.usuario + ' a partir de ' + a.ip;
      case 'PS': var u = {}; a.eventos.forEach(function (id) { u[ev[id].usuario] = 1; }); return Object.keys(u).length + ' usuários diferentes tentados a partir de ' + a.ip;
      case 'SF': return (q - 1) + ' falhas seguidas de login bem-sucedido de ' + a.usuario;
      case 'VI': return a.de + ' → ' + a.para + ' (' + Math.round(a.km).toLocaleString('pt-BR') + ' km) a ' + Math.round(a.velMax).toLocaleString('pt-BR') + ' km/h' + (q > 2 ? ' · ida e volta' : '');
      case 'MF': return (a.aprovado ? q - 1 : q) + ' notificações de MFA negadas para ' + a.usuario + (a.aprovado ? ', depois aprovada' : '');
      case 'PH': return q + ' login' + (q > 1 ? 's' : '') + ' de ' + a.usuario + ' às ' + SOC.hora(a.ini);
    }
    return '';
  }

  SOC.hora = function (ts) { var d = new Date(ts); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  SOC.dataHora = function (ts) { var d = new Date(ts); return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + ' ' + SOC.hora(ts) + ':' + String(d.getUTCSeconds()).padStart(2, '0'); };

  /* Métricas contra o gabarito */
  var PRIMARIA = { forca_bruta: 'BF', spraying: 'PS', sucesso_apos_falhas: 'SF', viagem: 'VI', mfa_fadiga: 'MF', privilegiada: 'PH' };
  SOC.PRIMARIA = PRIMARIA;
  SOC.avaliar = function (dados, alertas) {
    var porRegra = {};
    SOC.REGRAS.forEach(function (r) { porRegra[r.id] = { alertas: 0, vp: 0, fp: 0, esperados: 0, detectados: 0 }; });
    alertas.forEach(function (a) { var m = porRegra[a.regra]; m.alertas++; if (a.vp === true) m.vp++; if (a.vp === false) m.fp++; });
    var ataques = (dados.ataques || []).map(function (at) {
      var reg = PRIMARIA[at.tipo];
      var porQualquer = alertas.filter(function (a) { return a.ataques.indexOf(at.id) >= 0; });
      var pelaPrimaria = porQualquer.some(function (a) { return a.regra === reg; });
      porRegra[reg].esperados++; if (pelaPrimaria) porRegra[reg].detectados++;
      return { at: at, detectado: porQualquer.length > 0, primaria: pelaPrimaria, regras: porQualquer.map(function (a) { return a.regra; }).filter(function (x, i, s) { return s.indexOf(x) === i; }) };
    });
    var vp = alertas.filter(function (a) { return a.vp === true; }).length, fp = alertas.filter(function (a) { return a.vp === false; }).length;
    return {
      porRegra: porRegra, ataques: ataques, vp: vp, fp: fp,
      detectados: ataques.filter(function (x) { return x.detectado; }).length,
      precisao: alertas.length ? Math.round(vp / alertas.length * 100) : null
    };
  };
})();
