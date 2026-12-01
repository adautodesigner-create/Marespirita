/* Telemetria anônima — Leitura Espírita
   - Nada de nome, e-mail ou IP guardado pelo site: só um código aleatório por aparelho.
   - Respeita "Não rastrear" (DNT/GPC) e o botão de desativar na tela Progresso.
   - Sem servidor configurado, os eventos ficam apenas neste aparelho (últimos 400),
     e o painel pode lê-los. Com servidor (Supabase), são enviados em lotes. */
(function () {
  "use strict";
  var P = "leituraEspirita.";
  var CFG = window.LE_TELEMETRIA_CFG || { endpoint: "", chave: "", tabela: "eventos" };
  var KEY = P + "telemetria", OFF = P + "telemetriaOff", UID = P + "visitante", SES = P + "sessao";
  var MAX = 400;
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }
  function ss(k, v) {
    try {
      if (v === undefined) return sessionStorage.getItem(k);
      sessionStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }
  var demo = ss(P + "demo") === "1";
  var dnt = navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true;
  var off = dnt || ls(OFF) === "1";
  function rid(n) {
    var a = new Uint8Array(n), s = "", c = "abcdefghijkmnpqrstuvwxyz23456789";
    try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < n; i++) a[i] = Math.random() * 256; }
    for (var j = 0; j < n; j++) s += c[a[j] % c.length];
    return s;
  }
  var novo = false;
  var uid = ls(UID);
  if (!uid && !off) { uid = rid(12); novo = true; ls(UID, uid); }
  // sessão: expira após 30 min sem atividade
  var sid, agora = Date.now();
  try {
    var so = JSON.parse(ss(SES) || "null");
    sid = so && agora - so.t < 18e5 ? so.id : null;
  } catch (e) {}
  var sessaoNova = !sid;
  if (!sid) sid = rid(10);
  function toque() { ss(SES, JSON.stringify({ id: sid, t: Date.now() })); }
  toque();

  function disp() {
    var w = Math.min(screen.width || innerWidth, innerWidth || 9999);
    return w < 640 ? "celular" : w < 1024 ? "tablet" : "computador";
  }
  var standalone = false;
  try { standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) {}

  var buf = null;
  function carregar() {
    if (buf) return buf;
    try { buf = JSON.parse(ls(KEY) || "[]"); if (!Array.isArray(buf)) buf = []; } catch (e) { buf = []; }
    return buf;
  }
  var salvarT = 0;
  function salvar() {
    clearTimeout(salvarT);
    salvarT = setTimeout(function () { if (buf && !demo) ls(KEY, JSON.stringify(buf.slice(-MAX))); }, 400);
  }
  var fila = [], tela = "inicio", contagem = {};
  function track(evento, dados) {
    if (off) return;
    // limite por sessão para não inundar (ex.: erro em laço)
    contagem[evento] = (contagem[evento] || 0) + 1;
    if (contagem[evento] > 60) return;
    var ev = { t: Date.now(), e: evento, v: tela, s: sid, u: uid, dsp: disp() };
    if (dados && typeof dados === "object") ev.d = dados;
    carregar().push(ev);
    if (buf.length > MAX + 50) buf = buf.slice(-MAX);
    salvar();
    toque();
    if (CFG.endpoint && !demo) { fila.push(ev); if (fila.length >= 20) enviar(); }
  }
  function enviar(final) {
    if (!fila.length || !CFG.endpoint || off) return;
    var lote = fila.splice(0, 50);
    var rows = lote.map(function (e) {
      return { criado_em: new Date(e.t).toISOString(), evento: e.e, tela: e.v, sessao: e.s, visitante: e.u, dispositivo: e.dsp, dados: e.d || {} };
    });
    try {
      fetch(CFG.endpoint.replace(/\/$/, "") + "/rest/v1/" + (CFG.tabela || "eventos"), {
        method: "POST",
        keepalive: !!final,
        headers: { "Content-Type": "application/json", apikey: CFG.chave, Authorization: "Bearer " + CFG.chave, Prefer: "return=minimal" },
        body: JSON.stringify(rows)
      }).then(function (r) { if (!r.ok) throw 0; }).catch(function () { if (!final) fila = lote.concat(fila).slice(0, 200); });
    } catch (e) {}
  }
  setInterval(function () { enviar(); }, 20000);

  // ---------- Detectores de problemas ----------
  var vistos = {};
  function problema(tipo, dados) {
    var k = tipo + "|" + (dados && (dados.msg || dados.alvo || "")).toString().slice(0, 80);
    vistos[k] = (vistos[k] || 0) + 1;
    if (vistos[k] > 3) return;
    track("problema", Object.assign({ tipo: tipo }, dados || {}));
  }
  window.addEventListener("error", function (e) {
    if (e && e.target && e.target !== window && e.target.tagName) {
      problema("recurso_falhou", { alvo: e.target.tagName.toLowerCase(), msg: String(e.target.src || e.target.href || "").split("/").pop().slice(0, 60) });
      return;
    }
    problema("erro_js", { msg: String(e.message || "").slice(0, 160), arq: String(e.filename || "").split("/").pop().slice(0, 40), lin: e.lineno || 0 });
  }, true);
  window.addEventListener("unhandledrejection", function (e) {
    var r = e.reason;
    problema("erro_js", { msg: String((r && r.message) || r || "promessa").slice(0, 160), arq: "promessa" });
  });
  // cliques de frustração: 3+ cliques no mesmo ponto em menos de 0,8 s
  var cl = [];
  document.addEventListener("pointerdown", function (e) {
    if (!e.isPrimary) return;
    var t = performance.now();
    cl = cl.filter(function (c) { return t - c.t < 800 && Math.abs(c.x - e.clientX) < 30 && Math.abs(c.y - e.clientY) < 30; });
    cl.push({ t: t, x: e.clientX, y: e.clientY });
    if (cl.length === 3) problema("cliques_repetidos", { alvo: descrever(e.target) });
  }, { passive: true, capture: true });
  // cliques sem efeito: toques em elementos que parecem clicáveis mas não fazem nada
  var PARECE = ".row,.citem,.stat,.bk-card,.cprog,.marco,.kpi,.tag,.r-head h1,.resume h3,.draw h3,.bp";
  document.addEventListener("click", function (e) {
    var el = e.target;
    if (!el || !el.closest) return;
    if (el.closest("button,a,input,select,textarea,label,summary,[role=button],.booktext,.sheet")) return;
    var alvo = el.closest(PARECE);
    if (alvo) problema("clique_sem_efeito", { alvo: descrever(alvo) });
  }, true);
  function descrever(el) {
    if (!el || !el.tagName) return "?";
    var b = el.closest("button");
    if (b) el = b;
    var s = el.tagName.toLowerCase();
    if (el.id) s += "#" + el.id;
    else if (el.classList && el.classList.length) s += "." + [].slice.call(el.classList, 0, 2).join(".");
    for (var k in el.dataset || {}) { s += "[" + k + "]"; break; }
    return s.slice(0, 60);
  }
  // desempenho: tempo até o site ficar pronto, LCP e CLS
  var lcp = 0, cls = 0;
  try {
    new PerformanceObserver(function (l) { var es = l.getEntries(); if (es.length) lcp = Math.round(es[es.length - 1].startTime); }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (x) { if (!x.hadRecentInput) cls += x.value; }); }).observe({ type: "layout-shift", buffered: true });
  } catch (e) {}
  var vitaisEnviados = false;
  function vitais() {
    if (vitaisEnviados) return;
    vitaisEnviados = true;
    if (lcp || cls) track("desempenho", { lcp: lcp, cls: Math.round(cls * 1000) / 1000 });
    if (lcp > 4000) problema("carregamento_lento", { msg: "lcp", ms: lcp });
    if (cls > 0.25) problema("layout_instavel", { msg: "cls", v: Math.round(cls * 100) / 100 });
  }
  window.addEventListener("offline", function () { track("offline"); });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { vitais(); enviar(true); }
  });
  window.addEventListener("pagehide", function () { vitais(); enviar(true); });

  var API = {
    track: track,
    problema: problema,
    tela: function (v) { if (v !== tela) { tela = v; track("tela", { nome: v }); } },
    pronto: function (extra) {
      var ms = Math.round(performance.now());
      track("pronto", Object.assign({ ms: ms }, extra || {}));
      if (ms > 3500) problema("carregamento_lento", { msg: "pronto", ms: ms });
    },
    local: function () { return carregar().slice(); },
    ativo: function () { return !off; },
    bloqueadoPeloNavegador: function () { return dnt; },
    desativar: function (sim) {
      off = !!sim || dnt;
      ls(OFF, sim ? "1" : null);
      if (sim) { ls(KEY, null); buf = []; fila = []; }
      else if (!uid) { uid = rid(12); ls(UID, uid); }
    },
    limpar: function () { buf = []; ls(KEY, null); }
  };
  window.LE_T = API;
  if (sessaoNova) {
    var ref = "";
    try { ref = document.referrer ? new URL(document.referrer).hostname : ""; if (ref === location.hostname) ref = ""; } catch (e) {}
    track("sessao", { novo: novo, app: standalone, larg: innerWidth, ref: ref, online: navigator.onLine !== false, idioma: (navigator.language || "").slice(0, 5) });
  }
})();
