(async () => {
  "use strict";
  const e = (e) => document.getElementById(e);
  async function t(t) {
    const s = e(t),
      a = (function (e, t) {
        const s = [0, 10, 13, 34, 38, 39, 60, 92],
          a = new Uint8Array(t);
        let o = 0,
          n = 0,
          r = 0;
        const i = (e) => {
          (o = (o << 7) | e),
            (n += 7),
            n >= 8 &&
              ((n -= 8),
              r < t && (a[r++] = (o >> n) & 255),
              (o &= (1 << n) - 1));
        };
        for (let t = 0; t < e.length; t++) {
          const a = e.charCodeAt(t);
          a < 128
            ? i(a)
            : a < 1152
              ? (i(s[(a - 128) >> 7]), i((a - 128) & 127))
              : i(s[a - 1152]);
        }
        return a;
      })(s.textContent, +s.dataset.n);
    return new Response(
      new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).text();
  }
  let s;
  try {
    s = JSON.parse(await t("z-core"));
  } catch (e) {
    try {
      window.LE_T && window.LE_T.problema("navegador_antigo", { msg: String(e && e.message).slice(0, 80) });
    } catch (x) {}
    return (
      (document.getElementById("shelfTitle").textContent =
        "Este navegador está desatualizado"),
      (document.querySelector(".shelf-intro p").textContent =
        "Atualize o navegador (Chrome, Safari, Firefox ou Edge recentes) para abrir os livros."),
      void (document.querySelector(".shelf-actions").hidden = !0)
    );
  }
  const a = (e) =>
      String(e ?? "").replace(
        /[&<>"']/g,
        (e) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[e],
      ),
    o = (e, t) => (t ? Math.floor((e / t) * 100) : 0),
    n = new Intl.Collator("pt-BR", { sensitivity: "base" }),
    r = (e) => e.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(),
    i = "leituraEspirita.",
    // Modo demonstração (só no protótipo): tudo fica em memória e NUNCA toca no
    // localStorage, para que o histórico real de quem testa continue intacto.
    DEMO = (() => {
      try {
        return sessionStorage.getItem(i + "demo") === "1";
      } catch (e) {
        return !1;
      }
    })(),
    MEM = new Map(),
    ST = DEMO
      ? {
          getItem: (k) => (MEM.has(k) ? MEM.get(k) : null),
          setItem: (k, v) => void MEM.set(k, String(v)),
          removeItem: (k) => void MEM.delete(k),
        }
      : {
          getItem: (k) => localStorage.getItem(k),
          setItem: (k, v) => localStorage.setItem(k, v),
          removeItem: (k) => localStorage.removeItem(k),
        },
    T_ = (ev, d) => {
      try {
        window.LE_T && window.LE_T.track(ev, d);
      } catch (e) {}
    },
    PB_ = (tp, d) => {
      try {
        window.LE_T && window.LE_T.problema(tp, d);
      } catch (e) {}
    },
    l = {
      get(e, t) {
        try {
          const s = ST.getItem(i + e);
          return null == s ? t : JSON.parse(s);
        } catch (e) {
          return t;
        }
      },
      set(e, t) {
        try {
          return ST.setItem(i + e, JSON.stringify(t)), !0;
        } catch (e) {
          return (
            PB_("armazenamento", { msg: String(e && e.name) }),
            Ue(
              "Não foi possível salvar neste navegador. Exporte o progresso para não perder.",
              !0,
            ),
            !1
          );
        }
      },
    },
    c = {
      le: "Espíritos",
      lm: "Médiuns",
      ese: "Evangelho",
      ci: "Céu e Inferno",
      ge: "Gênese",
    },
    d = [],
    u = new Map(),
    p = new Map();
  for (const e of s.meta) {
    const t = {
      id: e.id,
      title: e.t,
      year: e.y,
      sub: e.d,
      short: c[e.id] || e.t,
      chapters: [],
      passages: [],
      texts: null,
      loading: null,
    };
    e.c.forEach((s, a) => {
      const o = {
        book: t,
        ci: a,
        roman: s.r,
        title: s.t,
        part: s.pt,
        page: s.p,
        topics: s.x,
        passages: [],
      };
      (o.label = s.r ? `Capítulo ${s.r} · ${s.t}` : s.t),
        s.s.forEach((n, i) => {
          const l = {
            id: `${e.id}-${a}-${i}`,
            book: t,
            ch: o,
            title: n[0],
            page: n[1],
            idx: t.passages.length,
            ordinal: i + 1,
          };
          (l.hay = r(
            `${l.title} ${o.title} ${s.r} ${o.topics} ${o.part} ${t.title}`,
          )),
            o.passages.push(l),
            t.passages.push(l),
            p.set(l.id, l);
        }),
        t.chapters.push(o);
    }),
      d.push(t),
      u.set(t.id, t);
  }
  // ---------------------------------------------------------------------------
  // Proteção do histórico: antes de qualquer coisa, guarda uma cópia literal de
  // todas as chaves existentes (formato atual e formatos antigos). Feita uma vez;
  // nada é apagado ou reescrito aqui.
  const BK_KEY = i + "copiaSeguranca",
    LEGADO = ["evangelhoPassagensProgress_v2", "evangelhoLeituraPrefs_v1"],
    IGNORAR = new Set([BK_KEY, i + "telemetria", i + "visitante", i + "diario"]);
  function chavesReais() {
    const out = {};
    try {
      for (let x = 0; x < localStorage.length; x++) {
        const k = localStorage.key(x);
        k &&
          (k.startsWith(i) || LEGADO.includes(k)) &&
          !IGNORAR.has(k) &&
          (out[k] = localStorage.getItem(k));
      }
    } catch (e) {}
    return out;
  }
  if (!DEMO)
    try {
      if (!localStorage.getItem(BK_KEY)) {
        const dados = chavesReais();
        Object.keys(dados).length &&
          localStorage.setItem(
            BK_KEY,
            JSON.stringify({ em: new Date().toISOString(), origem: "antes-da-versao-premium", dados }),
          );
      }
    } catch (e) {
      PB_("armazenamento", { msg: "copia" });
    }
  // Dados de exemplo para o modo demonstração (em memória).
  if (DEMO && !MEM.size) {
    let sd = 7;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647),
      hoje = new Date(),
      dia = (n) => {
        const x = new Date(hoje);
        return x.setDate(x.getDate() - n), new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
      },
      plano = { le: 0.42, ese: 0.63, ci: 0.2, lm: 0.07, ge: 0 },
      lidos = {},
      dias = {},
      quando = {};
    for (const bk of d) {
      const n = Math.round(bk.passages.length * plano[bk.id]);
      lidos[bk.id] = bk.passages.slice(0, n).map((x) => x.id);
      lidos[bk.id].length &&
        ST.setItem(
          i + "progresso." + bk.id,
          JSON.stringify({ livro: bk.title, read: lidos[bk.id], atualizado: hoje.toISOString() }),
        );
    }
    const todos = Object.values(lidos).flat();
    let ptr = todos.length - 1;
    for (let n = 0; n < 150; n++) {
      const ativo = n < 9 || (n > 11 && rnd() < (n < 60 ? 0.72 : 0.45));
      if (!ativo) continue;
      const s = Math.round(240 + rnd() * 1500),
        q = Math.min(ptr + 1, Math.floor(rnd() * 3) + (n < 9 ? 1 : 0)),
        ls_ = [];
      for (let k = 0; k < q && ptr >= 0; k++) (ls_.push(todos[ptr]), (quando[todos[ptr]] = Date.now() - n * 864e5), ptr--);
      dias[dia(n)] = { s, l: ls_, a: ls_.length + Math.floor(rnd() * 2) };
    }
    ST.setItem(i + "diario", JSON.stringify({ v: 1, inicio: dia(149), dias, quando }));
    const ab = u.get("le").passages[lidos.le.length + 2];
    ST.setItem(
      i + "prefs",
      JSON.stringify({ theme: sessionStorage.getItem(i + "demoTema") || null, size: 1, sel: ["le", "ese", "ci"], resume: { id: ab.id, f: 0.38 }, installDismissed: Date.now() }),
    );
    ST.setItem(i + "recentes", JSON.stringify([ab.id, ...lidos.ese.slice(-4), ...lidos.le.slice(-3)]));
    ST.setItem(i + "dados", "4");
    ST.setItem(i + "migrado", "true");
  }
  // ---------------------------------------------------------------------------
  // Diário de leitura (chave nova "diario"): minutos por dia, passagens marcadas
  // em cada dia e a data em que cada passagem foi marcada. Serve para o
  // calendário, a sequência de dias e os marcos. Não altera as chaves antigas.
  const hojeISO = () => {
      const x = new Date();
      return new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    },
    DI = (() => {
      const v = l.get("diario", null);
      return v && "object" == typeof v && v.dias && "object" == typeof v.dias
        ? Object.assign({ quando: {} }, v)
        : { v: 1, inicio: hojeISO(), dias: {}, quando: {} };
    })();
  let diSujo = !1;
  const diDia = (k = hojeISO()) => DI.dias[k] || (DI.dias[k] = { s: 0, l: [], a: 0 }),
    diSalvar = () => {
      if (!diSujo) return;
      diSujo = !1;
      const ks = Object.keys(DI.dias).sort();
      ks.length > 800 && ks.slice(0, ks.length - 800).forEach((k) => delete DI.dias[k]);
      l.set("diario", DI);
    },
    diMarcar = (pid, sim) => {
      const dd = diDia();
      sim
        ? (dd.l.includes(pid) || dd.l.push(pid), (DI.quando[pid] = Date.now()))
        : ((dd.l = dd.l.filter((x) => x !== pid)), delete DI.quando[pid]);
      (diSujo = !0), diSalvar();
    },
    diAbrir = () => {
      diDia().a++, (diSujo = !0);
    },
    diAtivo = (x) => !!x && (x.s >= 45 || (x.l && x.l.length > 0)),
    diSequencia = () => {
      let atual = 0,
        melhor = 0,
        run = 0;
      const ks = Object.keys(DI.dias).filter((k) => diAtivo(DI.dias[k])).sort();
      let prev = null;
      for (const k of ks) {
        const t = Date.parse(k + "T12:00:00Z");
        (run = prev !== null && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1), (prev = t), run > melhor && (melhor = run);
      }
      const hj = hojeISO(),
        ont = new Date(Date.parse(hj + "T12:00:00Z") - 864e5).toISOString().slice(0, 10);
      if (ks.length && (ks.at(-1) === hj || ks.at(-1) === ont)) atual = run;
      return { atual, melhor, hojeAtivo: diAtivo(DI.dias[hj]) };
    };
  function h(e) {
    return e.texts
      ? Promise.resolve(e.texts)
      : (e.loading ||
          (e.loading = t("z-" + e.id).then((t) => (e.texts = JSON.parse(t)))),
        e.loading);
  }
  const f = [0.88, 1, 1.12, 1.25, 1.4, 1.6],
    m = [
      { id: "claro", label: "Claro", color: "#234b43" },
      { id: "sepia", label: "Sépia", color: "#5c4630" },
      { id: "escuro", label: "Escuro", color: "#121a18" },
      { id: "noturno", label: "Noturno", color: "#0b0a08" },
    ],
    g = {
      claro:
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
      sepia:
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
      noturno:
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M18 15.5A7.5 7.5 0 1 1 8.5 6a6 6 0 0 0 9.5 9.5z"/><path d="M17 3v3M15.5 4.5h3"/></svg>',
      share:
        '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 15l3-3 2 2 3-4"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/></svg>',
      escuro:
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/></svg>',
      fs: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
      check:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    };
  let b = Object.assign(
    { theme: null, size: 1, sel: [], resume: null, installDismissed: 0 },
    l.get("prefs", {}),
  );
  Array.isArray(b.sel) || (b.sel = []),
    (b.sel = b.sel.filter((e) => u.has(e))),
    (Number.isInteger(b.size) && b.size >= 0 && b.size < f.length) ||
      (b.size = 1);
  const v = s.v3;
  function $(e, t) {
    const s = new Set(t),
      a = new Map();
    for (const [t, s] of Object.entries(v))
      t.startsWith(e + "-") && (a.has(s) || a.set(s, []), a.get(s).push(t));
    const o = [];
    for (const [e, t] of a) t.every((e) => s.has(e)) && o.push(e);
    return o;
  }
  !(function () {
    if (!(l.get("dados", 0) >= 4)) {
      if (l.get("migrado", !1)) {
        for (const e of d) {
          const t = l.get("progresso." + e.id, null);
          t &&
            Array.isArray(t.read) &&
            l.set(
              "progresso." + e.id,
              Object.assign({}, t, { read: $(e.id, t.read) }),
            );
        }
        const e = l.get("recentes", []);
        Array.isArray(e) &&
          l.set("recentes", [...new Set(e.map((e) => v[e]).filter(Boolean))]),
          b.resume &&
            (b.resume = v[b.resume.id] ? { id: v[b.resume.id], f: 0 } : null),
          l.set("prefs", b);
      }
      l.set("dados", 4);
    }
  })(),
    b.resume && !p.has(b.resume.id) && (b.resume = null);
  const y = () => l.set("prefs", b),
    w = {};
  for (const e of d) {
    const t = l.get("progresso." + e.id, {});
    w[e.id] = new Set(
      (Array.isArray(t.read) ? t.read : []).filter(
        (t) => p.has(t) && p.get(t).book === e,
      ),
    );
  }
  let k = (l.get("recentes", []) || []).filter((e) => p.has(e)).slice(0, 12);
  const x = (e) =>
      l.set("progresso." + e, {
        livro: u.get(e).title,
        read: [...w[e]],
        atualizado: new Date().toISOString(),
      }),
    L = () => l.set("recentes", k.slice(0, 12)),
    T = (e) => w[e.book.id].has(e.id),
    S = (e) => e.reduce((e, t) => e + (T(t) ? 1 : 0), 0),
    M = s.map;
  function A(e) {
    const t = new Set(e),
      s = new Map();
    for (const [e, t] of Object.entries(M))
      for (const a of t) s.has(a) || s.set(a, []), s.get(a).push(e);
    const a = [];
    for (const [e, o] of s) o.every((e) => t.has(e)) && a.push(e);
    return a;
  }
  !(function () {
    if (!l.get("migrado", !1)) {
      try {
        const e = JSON.parse(
          ST.getItem("evangelhoPassagensProgress_v2") || "null",
        );
        e &&
          Array.isArray(e.read) &&
          e.read.length &&
          (A(e.read).forEach((e) => w.ese.add(e)),
          x("ese"),
          b.sel.length || (b.sel = ["ese"])),
          e &&
            Array.isArray(e.recent) &&
            ((k = [...new Set(e.recent.flatMap((e) => M[e] || []))].slice(
              0,
              12,
            )),
            L());
        const t = JSON.parse(
          ST.getItem("evangelhoLeituraPrefs_v1") || "null",
        );
        t &&
          (m.some((e) => e.id === t.theme) && !b.theme && (b.theme = t.theme),
          Number.isInteger(t.size) &&
            t.size >= 0 &&
            t.size < f.length &&
            (b.size = t.size),
          t.resume &&
            M[t.resume.id] &&
            (b.resume = { id: M[t.resume.id][0], f: 0 }));
      } catch (e) {}
      y(), l.set("migrado", !0);
    }
  })();
  const E = () => d.filter((e) => b.sel.includes(e.id)),
    C = () => E().flatMap((e) => e.passages),
    z = (e) => b.sel.includes(e.book.id),
    q = () => {
      const e = document.documentElement.dataset.theme;
      return m.some((t) => t.id === e) ? e : "claro";
    };
  function B(e) {
    const t = m.find((t) => t.id === e) || m[0];
    document.documentElement.dataset.theme = t.id;
    const s = document.querySelector('meta[name="theme-color"]');
    s && (s.content = t.color);
    const a = m[(m.indexOf(t) + 1) % m.length];
    return (
      document.querySelectorAll("[data-theme-cycle]").forEach((e) => {
        (e.innerHTML =
          g[t.id] + ("full" === e.dataset.themeCycle ? ` ${t.label}` : "")),
          e.setAttribute(
            "aria-label",
            `Tema ${t.label}. Trocar para ${a.label}`,
          );
      }),
      t
    );
  }
  function P() {
    document.documentElement.style.setProperty("--rs", f[b.size]);
    const t = e("sizeDec"),
      s = e("sizeInc"),
      a = e("sizeLabel");
    t && (t.disabled = 0 === b.size),
      s && (s.disabled = b.size === f.length - 1),
      a && (a.textContent = Math.round(100 * f[b.size]) + "%");
  }
  function j(e) {
    const t = Math.max(0, Math.min(f.length - 1, b.size + e));
    if (t === b.size) return;
    const s = Se();
    (b.size = t), y(), P(), s && Ae(s);
  }
  const H = [
    {
      v: "home",
      label: "Sortear",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3l2.2 6.3L20.5 12l-6.3 2.7L12 21l-2.2-6.3L3.5 12l6.3-2.7z"/></svg>',
    },
    {
      v: "passages",
      label: "Passagens",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>',
    },
    {
      v: "chapters",
      label: "Capítulos",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z"/><path d="M12 6v13.5"/></svg>',
    },
    {
      v: "study",
      label: "Estudo",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M6 3.5h12v17l-6-4-6 4z"/><path d="M9.5 8.5h5M9.5 11.5h3"/></svg>',
    },
    {
      v: "progress",
      label: "Progresso",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7v5l3 2"/><path d="M16 3.5a9 9 0 0 1 4.5 4.5"/></svg>',
    },
  ]
    .map(
      (e) =>
        `<button data-view="${e.v}">${e.icon}<span>${e.label}</span></button>`,
    )
    .join("");
  (document.querySelector(".tabbar").innerHTML = H),
    (document.querySelector(".sidenav").innerHTML = H);
  let I = "shelf";
  const O = new Set(["home", "passages", "chapters", "study", "progress"]),
    N = {
      shelf: V,
      home: function () {
        !(function () {
          const t = C(),
            s = S(t),
            a = t.length,
            n = o(s, a);
          (e("stRing").innerHTML = RING(s, a, 84, `${n}<small>%</small>`)),
            (e("stPctL").textContent =
              1 === E().length ? "do livro concluído" : "dos livros concluídos"),
            (e("stBooks").textContent = E().map((x) => x.short).join(" · ")),
            (e("stRead").textContent = s),
            (e("stReadL").textContent = `lidas de ${a}`),
            (e("stLeft").textContent = a - s);
          const sq = diSequencia();
          (e("stStreak").textContent = sq.atual),
            (e("stStreakL").textContent =
              1 === sq.atual ? "dia de leitura" : "dias seguidos"),
            SAUDAR();
        })();
        const t = b.resume && p.get(b.resume.id);
        (e("resumeCard").innerHTML = t && !T(t) && z(t) ? W(t) : ""),
          Y && z(p.get(Y)) ? K(p.get(Y)) : G(),
          Fe();
        const s = k
          .map((e) => p.get(e))
          .filter((e) => e && z(e))
          .slice(0, 6);
        e("recentList").innerHTML = s.length
          ? s.map((e) => X(e, !1)).join("")
          : '<div class="empty">As passagens que você abrir aparecem aqui.</div>';
      },
      passages: ee,
      study: MK_LISTA,
      chapters: function () {
        e("chapterList").innerHTML = E()
          .map((e) => {
            let t = null,
              s = "";
            for (const o of e.chapters)
              o.part &&
                o.part !== t &&
                ((s += `<p class="parttitle">${a(o.part)}</p>`), (t = o.part)),
                (s += ae(o));
            return `<section class="bookgroup" data-book="${e.id}"><div class="bookhead"><span class="sp"></span><div><h3>${a(e.title)}</h3><span class="hint">${o(w[e.id].size, e.passages.length)}% lido</span></div></div>${s}</section>`;
          })
          .join("");
      },
      progress: function () {
        JORNADA(),
          (e("bookProg").innerHTML = d
            .map((e) => {
              const t = w[e.id].size,
                s = e.passages.length,
                n = b.sel.includes(e.id);
              let cells = "",
                prevCh = null;
              for (const x of e.passages) {
                const r = w[e.id].has(x.id);
                (cells += `<button data-open="${x.id}" data-via="mosaico" class="${r ? "r" : ""}" aria-label="${a(x.title)}${r ? " (lida)" : ""}" title="${a(x.ch.roman ? "Cap. " + x.ch.roman + " · " : "")}${a(x.title)}"></button>`),
                  (prevCh = x.ch);
              }
              const fim = DATA_FIM(e);
              return `<div class="bk-card${n ? "" : " off"}" data-book="${e.id}"><span class="cover" aria-hidden="true"></span><div><h3>${a(e.title)}</h3><div class="hint">${t} de ${s} passagens${n ? "" : " · fora da leitura atual"}${fim ? " · " + fim : ""}</div><div class="mosaic" role="group" aria-label="Passagens de ${a(e.title)}">${cells}</div></div><span class="pc">${o(t, s)}%</span></div>`;
            })
            .join("") +
            '<p class="mosaic-legend"><span><i style="background:var(--ink2)"></i>lida</span><span><i style="background:var(--line2)"></i>por ler</span><span>toque num quadrado para abrir a passagem</span></p>'),
          ne();
      },
    };
  function R(e) {
    if ("shelf" === e) return V();
    O.has(e) && N[e] && (O.delete(e), N[e]());
  }
  function F() {
    ["home", "passages", "chapters", "study", "progress"].forEach((e) => O.add(e)), R(I);
  }
  function D(t, s = {}) {
    "shelf" === t || b.sel.length || (t = "shelf"),
      Ee && "reader" !== t && Pe();
    {
      const e = document.getElementById("selPill");
      e && (e.hidden = !0);
    }
    "reader" === I && "reader" !== t && FIM_LEITURA(),
      t !== "reader" && window.LE_T && window.LE_T.tela(t),
      t === I || s.fromPop || history.pushState({ view: t, pid: s.pid }, ""),
      (I = t),
      document.body.classList.toggle("reader-open", "reader" === t),
      document.body.classList.toggle("on-shelf", "shelf" === t),
      document
        .querySelectorAll(".view")
        .forEach((e) => e.classList.toggle("active", e.id === "view-" + t)),
      document
        .querySelectorAll(".tabbar [data-view],.sidenav [data-view]")
        .forEach((e) => {
          e.dataset.view === t
            ? e.setAttribute("aria-current", "page")
            : e.removeAttribute("aria-current");
        }),
      R(t),
      s.keepScroll || window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const a = e("view-" + t);
    a && a.focus({ preventScroll: !0 });
  }
  window.addEventListener("popstate", (t) => {
    he(!0), ye(), MK_FECHAR(!0), (e("selPill").hidden = !0);
    const s = t.state || {},
      a = s.view || (b.sel.length ? "home" : "shelf");
    if ((Me(), "reader" === a && s.pid && p.has(s.pid)))
      return le(s.pid, { fromPop: !0 });
    D(a, { fromPop: !0 });
  });
  let U = null;
  function V() {
    U || (U = new Set(b.sel)),
      (e("shelf").innerHTML = d
        .map((e) => {
          const t = w[e.id].size,
            s = e.passages.length,
            n = U.has(e.id);
          return `<li style="display:contents"><button class="spine" data-book="${e.id}" data-pick="${e.id}" style="--p:${o(t, s) || (t ? 1 : 0)}"${t ? "" : " data-zero"} role="checkbox" aria-checked="${n}" aria-label="${a(e.title)}, ${e.year}. ${t} de ${s} passagens lidas"><span class="art" aria-hidden="true"></span><span class="gild" aria-hidden="true"></span><span class="yr">${e.year}</span><span class="tt">${a(e.title)}<span class="sb">${a(e.sub)} · ${t ? `${t} de ${s} lidas` : `${s} passagens`}</span></span><span class="ck">${g.check}</span><span class="rib" aria-hidden="true"></span></button></li>`;
        })
        .join(""));
    const t = d.filter((e) => U.has(e.id)),
      s = t.reduce((e, t) => e + t.passages.length, 0),
      n = t.reduce((e, t) => e + w[t.id].size, 0);
    e("shelfMeta").innerHTML = t.length
      ? `<span>${5 === t.length ? "Todas as cinco obras" : 1 === t.length ? "1 livro escolhido" : t.length + " livros escolhidos"}</span><span>${s} passagens</span><span>${n} já lidas</span>`
      : "<span>Toque nas lombadas para escolher.</span>";
    const r = e("startBtn");
    (r.disabled = !t.length),
      (r.textContent = b.sel.length
        ? "Continuar com esta escolha"
        : "Começar a leitura"),
      (e("allBtn").textContent =
        U.size === d.length ? "Limpar escolha" : "Escolher todos");
    const i = b.resume && p.get(b.resume.id);
    e("shelfFoot").innerHTML = i && !T(i) ? W(i) : "";
  }
  function J() {
    const t = E();
    (e("selChip").innerHTML =
      `<span class="dots">${t.map((e) => `<span data-book="${e.id}"></span>`).join("")}</span><span>${1 === t.length ? a(t[0].short) : 5 === t.length ? "Todos" : t.length + " livros"}</span>`),
      e("selChip").setAttribute(
        "aria-label",
        `Livros escolhidos: ${t.map((e) => e.title).join(", ")}. Toque para trocar`,
      );
  }
  let Y = null;
  function G() {
    const t = C().filter((e) => !T(e)).length,
      s = E().map((e) => e.short);
    e("drawCard").removeAttribute("data-book"),
      (e("drawCard").innerHTML = t
        ? `<h3>Qual será a passagem de hoje?</h3><p class="muted">O sorteio escolhe entre as ${t} passagens que você ainda não marcou como lidas${s.length > 1 ? ` em ${s.slice(0, -1).join(", ")} e ${s.at(-1)}` : ` em ${s[0]}`}.</p><div class="btnrow"><button class="btn primary" data-draw>Sortear uma passagem</button></div>`
        : '<h3>Você leu todas as passagens escolhidas</h3><p class="muted">Pode reler qualquer trecho na lista de passagens, ou acrescentar outro livro na estante.</p><div class="btnrow"><button class="btn primary" data-view="shelf">Escolher outros livros</button><button class="btn" data-view="passages">Ver passagens</button></div>');
  }
  function K(t) {
    const s = T(t);
    (e("drawCard").dataset.book = t.book.id),
      (e("drawCard").innerHTML =
        `<span class="tag">${a(t.book.title)}</span><h3>${a(t.title)}</h3><p class="muted">${a(t.ch.label)}</p><div class="btnrow"><button class="btn primary" data-open="${t.id}">Ler passagem</button><button class="btn ${s ? "" : "done"}" data-mark="${t.id}">${s ? "Desmarcar" : "Marcar como lida"}</button><button class="btn" data-draw>Sortear outra</button></div>`);
  }
  function W(e) {
    const t = Math.round(100 * (b.resume.f || 0));
    return `<section class="panel resume" data-book="${e.book.id}"><span class="tag">Continuar de onde parou · ${a(e.book.short)}</span><h3>${a(e.title)}</h3><p class="hint">${a(e.ch.label)} — ${t > 0 ? t + "% lido" : "no começo"}</p><div class="bar"><i style="width:${t}%"></i></div><button class="btn primary" data-resume="${e.id}">Continuar leitura</button></section>`;
  }
  function X(e, t, s = !0) {
    const o = T(e);
    return `<article class="row${o ? " is-read" : ""}" data-book="${e.book.id}"><div><h3>${a(e.title)}${o ? '<span class="okmark">lida</span>' : ""}</h3><p>${s && E().length > 1 ? `${a(e.book.short)} — ` : ""}${a(e.ch.label)}</p></div><div class="acts">${t ? `<button class="btn small ${o ? "" : "done"}" data-mark="${e.id}" aria-label="${o ? "Desmarcar" : "Marcar como lida"}: ${a(e.title)}">${o ? "Desmarcar" : "Marcar lida"}</button>` : ""}<button class="btn small" data-open="${e.id}" aria-label="Ler ${a(e.title)}">Ler</button></div></article>`;
  }
  let Q,
    _ = "all";
  function Z() {
    const t = E();
    (e("bookFilter").innerHTML =
      (t.length > 1
        ? '<option value="all">Todos os livros escolhidos</option>'
        : "") +
      t.map((e) => `<option value="${e.id}">${a(e.title)}</option>`).join("")),
      (e("bookFilter").hidden = t.length < 2),
      (e("progBook").innerHTML = d
        .map((e) => `<option value="${e.id}">${a(e.title)}</option>`)
        .join("")),
      (e("progBook").value = t[0] ? t[0].id : "le"),
      (e("resetScope").innerHTML =
        '<option value="">Escolha o que zerar…</option>' +
        d
          .map((e) => `<option value="${e.id}">${a(e.title)}</option>`)
          .join("") +
        '<option value="all">Todos os livros</option>');
  }
  function ee() {
    const t = r(e("search").value.trim()),
      s = e("bookFilter").value || "all",
      a = e("sortFilter").value,
      o = t.split(/\s+/).filter(Boolean),
      i = C().filter(
        (e) =>
          ("all" === s || e.book.id === s) &&
          ("all" === _ || ("read" === _) === T(e)) &&
          o.every((t) => e.hay.includes(t)),
      );
    "title" === a && i.sort((e, t) => n.compare(e.title, t.title)),
      "unread" === a && i.sort((e, t) => Number(T(e)) - Number(T(t))),
      (e("passCount").textContent =
        1 === i.length ? "1 passagem" : `${i.length} passagens`),
      clearTimeout(BUSCA_T),
      t.length >= 3 &&
        (BUSCA_T = setTimeout(() => {
          const q = t.slice(0, 40);
          q !== BUSCA_ULT && ((BUSCA_ULT = q), T_(i.length ? "busca" : "busca_vazia", { q, n: i.length, filtro: _ }));
        }, 1000)),
      (e("passageList").innerHTML = i.length
        ? i.map((e) => X(e, !0, "all" === s)).join("")
        : '<div class="empty">Nenhuma passagem com esses filtros. Tente outra palavra ou mostre “Todas”.</div>'),
      document
        .querySelectorAll("[data-filter]")
        .forEach((e) => e.setAttribute("aria-pressed", e.dataset.filter === _));
  }
  let BUSCA_T = 0,
    BUSCA_ULT = "";
  function RESTAURAR() {
    let bk = null;
    try {
      bk = JSON.parse(localStorage.getItem(BK_KEY) || "null");
    } catch (x) {}
    if (!bk || !bk.dados) return Ue("Nenhuma cópia encontrada");
    if (!confirm(`Voltar o progresso para a cópia de ${new Date(bk.em).toLocaleDateString("pt-BR")}? As marcações feitas depois disso serão substituídas.`)) return;
    try {
      for (const [k, v] of Object.entries(bk.dados)) localStorage.setItem(k, v);
      T_("restaurar_copia"), diSalvar(), location.reload();
    } catch (x) {
      PB_("armazenamento", { msg: "restaurar" }), Ue("Não foi possível restaurar neste navegador");
    }
  }
  const te = new Set();
  function se(e) {
    return (
      (e.topics
        ? `<p class="topics">${a(e.topics.replace(/^•\s*/, "").replace(/\s*•\s*/g, " · "))}</p>`
        : "") +
      e.passages
        .map(
          (e) =>
            `<div class="citem${T(e) ? " done" : ""}"><span>${a(e.title)}</span><button class="btn small" data-open="${e.id}" aria-label="Ler ${a(e.title)}">Ler</button></div>`,
        )
        .join("")
    );
  }
  function ae(e) {
    const t = e.book.id + "-" + e.ci,
      s = te.has(t),
      n = S(e.passages),
      r = e.passages.length;
    return `<section class="chap" id="ch-${t}"><button data-expand="${t}" aria-expanded="${s}" aria-controls="it-${t}"><span><strong>${a(e.roman ? e.roman + ". " + e.title : e.title)}</strong><small>${n} de ${r} ${1 === r ? "passagem" : "passagens"} lidas</small><span class="bar"><i style="width:${o(n, r)}%"></i></span></span><span class="pm" aria-hidden="true">+</span></button><div class="items" id="it-${t}"${s ? "" : " hidden"}>${s ? se(e) : ""}</div></section>`;
  }
  function oe(t, s) {
    const a = e("ch-" + t);
    if (!a) return;
    const [o, n] = t.split("-"),
      r = u.get(o).chapters[+n],
      i = e("it-" + t),
      l = void 0 !== s ? s : !te.has(t);
    l ? (te.add(t), i.firstChild || (i.innerHTML = se(r))) : te.delete(t),
      (i.hidden = !l),
      a.querySelector("[data-expand]").setAttribute("aria-expanded", l);
  }
  function ne() {
    const t = u.get(e("progBook").value) || d[0];
    e("chapterProg").dataset.book = t.id;
    let s = null;
    e("chapterProg").innerHTML = t.chapters
      .map((e) => {
        const t = S(e.passages),
          n = e.passages.length,
          r =
            e.part && e.part !== s
              ? `<p class="parttitle">${a(e.part)}</p>`
              : "";
        return (
          (s = e.part || s),
          r +
            `<div class="cprog"><div><span>${a(e.roman ? e.roman + ". " + e.title : e.title)}</span><span class="hint">${t}/${n}</span></div><div class="bar"><i style="width:${o(t, n)}%"></i></div></div>`
        );
      })
      .join("");
  }
  // ======================= Progressão do leitor =======================
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
    SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"],
    ROMANOS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  function RING(v, tot, px, label, sub) {
    const r = 42,
      c = 2 * Math.PI * r,
      f = tot ? Math.min(1, v / tot) : 0;
    return `<svg viewBox="0 0 100 100" width="${px}" height="${px}" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="${r}"/><circle class="val" cx="50" cy="50" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - f)).toFixed(2)}"${f ? "" : ' style="display:none"'}/></svg><b role="img" aria-label="${o(v, tot)}% concluído">${label}${sub ? `<i>${sub}</i>` : ""}</b>`;
  }
  function SAUDAR() {
    const h = new Date().getHours(),
      dt = new Date();
    (e("greetDate").textContent = dt.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })),
      (e("greetTitle").innerHTML =
        (h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite") +
        (diSequencia().hojeAtivo ? ", <em>leitura do dia feita</em>" : ", <em>boa leitura</em>"));
  }
  const fmtMin = (s) => {
      const m = Math.round(s / 60);
      return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
    },
    diaISO = (dt) => new Date(dt.getTime() - dt.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  // Ritmo dos últimos 30 dias → previsão de término de um livro.
  function RITMO() {
    const lim = Date.now() - 30 * 864e5;
    let n = 0;
    for (const t of Object.values(DI.quando)) t >= lim && n++;
    return n / 30;
  }
  function DATA_FIM(bk) {
    const falta = bk.passages.length - w[bk.id].size;
    if (!falta) return "concluído";
    const rt = RITMO();
    if (rt < 0.05 || !b.sel.includes(bk.id)) return "";
    const dias = Math.ceil(falta / rt);
    if (dias > 730) return "";
    const dt = new Date(Date.now() + dias * 864e5);
    return `no seu ritmo, termina por volta de ${MESES[dt.getMonth()]}/${String(dt.getFullYear()).slice(2)}`;
  }
  function JORNADA() {
    const todos = d.flatMap((x) => x.passages),
      lidas = d.reduce((acc, x) => acc + w[x.id].size, 0),
      tot = todos.length,
      sq = diSequencia(),
      seg = Object.values(DI.dias).reduce((acc, x) => acc + (x.s || 0), 0),
      semana = (() => {
        let s = 0,
          q = 0;
        for (let n = 0; n < 7; n++) {
          const x = DI.dias[diaISO(new Date(Date.now() - n * 864e5))];
          x && ((s += x.s || 0), (q += (x.l || []).length));
        }
        return { s, q };
      })(),
      comData = Object.keys(DI.quando).length,
      antes = Math.max(0, lidas - comData),
      concl = d.filter((x) => w[x.id].size === x.passages.length).length,
      inicio = DI.inicio ? new Date(DI.inicio + "T12:00:00") : null;
    e("journeyHero").innerHTML = `<div class="journey-hero"><div class="ring">${RING(lidas, tot, 150, `${o(lidas, tot)}<small>%</small>`, "da obra")}</div><div><span class="eyebrow">Sua jornada</span><h2>${lidas ? `${lidas} de ${tot} passagens lidas` : "Sua jornada começa na primeira passagem"}</h2><p>${lidas ? `Somando as cinco obras de Allan Kardec. ${concl ? `${concl === 1 ? "Um livro concluído" : concl + " livros concluídos"}. ` : ""}${sq.atual > 1 ? `Você está há ${sq.atual} dias seguidos lendo — continue hoje para manter a sequência.` : sq.hojeAtivo ? "Leitura de hoje registrada." : "Uma passagem por dia já forma uma sequência."}` : "Escolha os livros, sorteie uma passagem e marque como lida ao terminar. Tudo fica registrado aqui."}</p></div></div><div class="kpis"><div class="kpi"><strong>${sq.atual}</strong><span>${sq.atual === 1 ? "dia seguido" : "dias seguidos"}</span><small>recorde: ${sq.melhor}</small></div><div class="kpi"><strong>${semana.q}</strong><span>lidas nos últimos 7 dias</span><small>${fmtMin(semana.s)} de leitura</small></div><div class="kpi"><strong>${fmtMin(seg).replace(" min", "<small style='display:inline;font-size:.5em;color:inherit'> min</small>")}</strong><span>tempo total registrado</span>${inicio ? `<small>desde ${inicio.getDate()} ${MESES[inicio.getMonth()]}</small>` : ""}</div><div class="kpi"><strong>${concl}<span style="display:inline;font-size:.5em;color:var(--muted)">/5</span></strong><span>livros concluídos</span><small>${tot - lidas} passagens por ler</small></div></div>`;
    // calendário (20 semanas)
    const SEM = innerWidth < 520 ? 17 : 22,
      hoje = new Date();
    hoje.setHours(12, 0, 0, 0);
    const ini = new Date(hoje);
    ini.setDate(ini.getDate() - ini.getDay() - 7 * (SEM - 1));
    let cells = "",
      months = "",
      lastM = -1,
      ativos = 0;
    const hj = diaISO(hoje);
    for (let wk = 0; wk < SEM; wk++) {
      const d0 = new Date(ini);
      d0.setDate(d0.getDate() + 7 * wk);
      (months += `<span>${d0.getMonth() !== lastM ? MESES[d0.getMonth()] : ""}</span>`), (lastM = d0.getMonth());
      for (let dw = 0; dw < 7; dw++) {
        const dt = new Date(d0);
        dt.setDate(dt.getDate() + dw);
        const k = diaISO(dt);
        if (dt > hoje) {
          cells += '<i class="fut"></i>';
          continue;
        }
        const x = DI.dias[k],
          pts = x ? (x.s || 0) / 60 + 4 * (x.l || []).length : 0,
          lv = !x || !diAtivo(x) ? 0 : pts < 8 ? 1 : pts < 18 ? 2 : pts < 32 ? 3 : 4;
        lv && ativos++;
        const lbl = `${dt.getDate()} ${MESES[dt.getMonth()]}: ${x && diAtivo(x) ? `${fmtMin(x.s || 0)} de leitura, ${(x.l || []).length} marcada(s) como lida(s)` : "sem leitura"}`;
        cells += `<i data-l="${lv}"${k === hj ? ' class="today"' : ""} title="${lbl}"></i>`;
      }
    }
    e("heatmap").innerHTML = `<div class="heat-wrap"><div class="heat-months">${months}</div><div class="heat" role="img" aria-label="Calendário das últimas ${SEM} semanas: ${ativos} dias com leitura">${cells}</div></div><div class="heat-foot"><span class="hint">${ativos} ${ativos === 1 ? "dia" : "dias"} com leitura${antes > 0 ? ` · ${antes} passagens lidas antes do calendário começar` : ""}</span><span class="heat-legend">menos <i style="background:var(--heat0)"></i><i style="background:var(--heat1)"></i><i style="background:var(--heat2)"></i><i style="background:var(--heat3)"></i><i style="background:var(--heat4)"></i> mais</span></div>`;
    // semana
    const ws = [];
    for (let n = 6; n >= 0; n--) {
      const dt = new Date(Date.now() - n * 864e5),
        x = DI.dias[diaISO(dt)];
      ws.push({ dt, m: Math.round(((x && x.s) || 0) / 60), q: ((x && x.l) || []).length, hoje: !n });
    }
    const mx = Math.max(10, ...ws.map((x) => x.m));
    (e("weekHint").textContent = semana.s ? `${fmtMin(semana.s)} no total · média de ${fmtMin(semana.s / 7)} por dia` : "O tempo é contado enquanto o texto está aberto e você está lendo."),
      (e("weekChart").innerHTML = `<div class="week" role="img" aria-label="${ws.map((x) => `${SEMANA[x.dt.getDay()]}: ${x.m} min`).join(", ")}">${ws.map((x) => `<div class="d${x.hoje ? " today" : ""}" title="${x.dt.getDate()} ${MESES[x.dt.getMonth()]}: ${x.m} min, ${x.q} lida(s)"><div class="cw">${x.m ? `<em>${x.m}</em>` : ""}<div class="col" style="height:${Math.max(2, (x.m / mx) * 82)}%"></div></div><span>${x.hoje ? "hoje" : SEMANA[x.dt.getDay()]}</span></div>`).join("")}</div>`);
    // próximo passo: capítulo mais perto de terminar nos livros escolhidos
    let best = null;
    for (const bk of E())
      for (const ch of bk.chapters) {
        const n = S(ch.passages),
          t = ch.passages.length;
        if (n > 0 && n < t) {
          const sc = n / t - (t - n) * 0.002;
          (!best || sc > best.sc) && (best = { ch, n, t, sc });
        }
      }
    const nxt = best ? best.ch.passages.find((x) => !T(x)) : C().find((x) => !T(x));
    e("nextStep").dataset.book = nxt ? nxt.book.id : "";
    e("nextStep").innerHTML = nxt
      ? `<div class="next-step"><span class="tag">${a(nxt.book.title)}</span><h3>${best ? `Faltam ${best.t - best.n} ${best.t - best.n === 1 ? "passagem" : "passagens"} para concluir “${a(best.ch.title)}”` : `Comece por “${a(nxt.ch.title)}”`}</h3><p class="hint">Próxima: ${a(nxt.title)}${best ? ` · você já leu ${best.n} de ${best.t} deste capítulo` : ""}</p><button class="btn primary" data-open="${nxt.id}" data-via="proximo">Ler a próxima</button></div>`
      : '<div class="next-step"><span class="eyebrow">Próximo passo</span><h3>Você leu tudo o que escolheu</h3><p class="hint">Acrescente outro livro na estante para continuar a jornada.</p><button class="btn primary" data-view="shelf">Ir para a estante</button></div>';
    // marcos
    const capsFeitos = d.reduce((acc, x) => acc + x.chapters.filter((ch) => ch.passages.length && S(ch.passages) === ch.passages.length).length, 0),
      M = [
        { s: "I", t: "Primeira passagem", ok: lidas >= 1, p: "1 lida" },
        { s: "X", t: "Dez passagens", ok: lidas >= 10, p: `${Math.min(lidas, 10)}/10` },
        { s: "L", t: "Cinquenta passagens", ok: lidas >= 50, p: `${Math.min(lidas, 50)}/50` },
        { s: "C", t: "Cem passagens", ok: lidas >= 100, p: `${Math.min(lidas, 100)}/100` },
        { s: "✦", t: "Capítulo completo", ok: capsFeitos >= 1, p: `${capsFeitos} concluído(s)` },
        { s: "7", t: "Sete dias seguidos", ok: sq.melhor >= 7, p: `recorde ${sq.melhor}` },
        { s: "30", t: "Trinta dias seguidos", ok: sq.melhor >= 30, p: `recorde ${sq.melhor}` },
        { s: "❦", t: "Primeiro livro concluído", ok: concl >= 1, p: `${concl}/5` },
        { s: "V", t: "As cinco obras", ok: concl >= 5, p: `${o(lidas, tot)}%` },
      ];
    e("marcos").innerHTML = M.map((m) => `<div class="marco ${m.ok ? "got" : "lock"}"><span class="seal" aria-hidden="true">${m.s}</span><strong>${m.t}</strong><span>${m.ok ? "conquistado" : m.p}</span></div>`).join("");
    // cópia de segurança e telemetria
    let bk = null;
    try {
      bk = DEMO ? null : JSON.parse(localStorage.getItem(BK_KEY) || "null");
    } catch (x) {}
    e("backupNote").innerHTML = DEMO
      ? '<div class="backup-note"><span>Modo demonstração: nada do que você fizer aqui é gravado no seu navegador.</span></div>'
      : bk && bk.em
        ? `<div class="backup-note"><span>Cópia automática do seu histórico guardada em ${new Date(bk.em).toLocaleDateString("pt-BR")}.</span><button class="btn small" id="restoreBtn">Restaurar esta cópia</button></div>`
        : "";
    const tl = window.LE_T;
    (e("telemetriaOpt").checked = !!(tl && tl.ativo())),
      (e("telemetriaOpt").disabled = !tl || tl.bloqueadoPeloNavegador()),
      (e("telemetriaHint").textContent = tl && tl.bloqueadoPeloNavegador() ? "(desativado: seu navegador pede para não rastrear)" : "(nenhum dado pessoal; nada do texto que você lê)");
  }
  // ======================= Marcações de estudo =======================
  // Chave nova "marcacoes": { v:1, itens:[{ id, pid, a:[parágrafo, posição], b:[parágrafo, posição],
  // texto, cor, nota, temas[], em, ed }] }. Posições contam caracteres do texto do parágrafo.
  const MK_CORES = [
      { id: "ouro", nome: "Dourado" },
      { id: "verde", nome: "Verde" },
      { id: "azul", nome: "Azul" },
      { id: "rosa", nome: "Rosa" },
    ],
    MK_OK = (x) =>
      !!x &&
      "object" == typeof x &&
      "string" == typeof x.id &&
      p.has(x.pid) &&
      Array.isArray(x.a) &&
      Array.isArray(x.b) &&
      2 === x.a.length &&
      2 === x.b.length &&
      [...x.a, ...x.b].every((n) => Number.isInteger(n) && n >= 0) &&
      "string" == typeof x.texto &&
      MK_CORES.some((c) => c.id === x.cor),
    MK_OUTROS = [],
    MK = (() => {
      const v = l.get("marcacoes", null),
        itens = [];
      v &&
        Array.isArray(v.itens) &&
        v.itens.forEach((x) => {
          MK_OK(x)
            ? ((x.nota = "string" == typeof x.nota ? x.nota : ""),
              (x.temas = Array.isArray(x.temas) ? x.temas.filter((t) => "string" == typeof t) : []),
              itens.push(x))
            : MK_OUTROS.push(x); // guardado como veio, nunca descartado
        });
      return { v: 1, itens };
    })();
  let mkAtual = null,
    mkFoco = null,
    mkCor = "",
    mkBuscaT = 0;
  function MK_SALVAR() {
    l.set("marcacoes", { v: 1, itens: [...MK.itens, ...MK_OUTROS] }), O.add("study");
  }
  function MK_POS(node, off) {
    const bt = e("bookText");
    if (!bt || !node) return null;
    let el = 1 === node.nodeType ? node : node.parentElement;
    for (; el && el.parentElement !== bt; ) el = el.parentElement;
    if (!el || !el.matches("p,h3")) return null;
    const rg = document.createRange();
    try {
      rg.setStart(el, 0), rg.setEnd(node, off);
    } catch (x) {
      return null;
    }
    return [[...bt.children].indexOf(el), rg.toString().length];
  }
  function MK_FAIXA(sel) {
    if (!sel || !sel.rangeCount) return null;
    const rg = sel.getRangeAt(0),
      A = MK_POS(rg.startContainer, rg.startOffset),
      B = MK_POS(rg.endContainer, rg.endOffset);
    if (!A || !B || B[0] < A[0] || (B[0] === A[0] && B[1] <= A[1])) return null;
    return { a: A, b: B, texto: String(sel).replace(/\s+/g, " ").trim().slice(0, 1500) };
  }
  function MK_ENVOLVER(el, ini, fim, x, primeiro) {
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT),
      alvo = [];
    let pos = 0,
      n;
    for (; (n = tw.nextNode()); ) {
      const L = n.data.length,
        s0 = Math.max(ini - pos, 0),
        s1 = Math.min(fim - pos, L);
      if ((s1 > s0 && alvo.push([n, s0, s1]), (pos += L), pos >= fim)) break;
    }
    for (const [nd, s0, s1] of alvo) {
      let t = nd;
      s0 > 0 && (t = t.splitText(s0)), s1 - s0 < t.data.length && t.splitText(s1 - s0);
      const m = document.createElement("mark");
      (m.className = "hl"),
        (m.dataset.hl = x.id),
        (m.dataset.cor = x.cor),
        x.nota && (m.dataset.nota = "1"),
        (m.title = x.nota ? x.nota.slice(0, 160) : "Toque para anotar"),
        primeiro &&
          ((m.tabIndex = 0),
          m.setAttribute("role", "button"),
          m.setAttribute("aria-label", "Marcação" + (x.nota ? ": " + x.nota.slice(0, 80) : ". Abrir para anotar")),
          (primeiro = !1)),
        t.replaceWith(m),
        m.append(t);
    }
    return primeiro;
  }
  function MK_APLICAR(pid) {
    const bt = e("bookText");
    if (!bt || bt.dataset.pid !== pid) return;
    bt.querySelectorAll("mark.hl").forEach((m) => m.replaceWith(...m.childNodes)), bt.normalize();
    const its = MK.itens.filter((x) => x.pid === pid).sort((x, y) => x.a[0] - y.a[0] || x.a[1] - y.a[1]);
    for (const x of its) {
      let pr = !0;
      for (let k = x.a[0]; k <= x.b[0]; k++) {
        const el = bt.children[k];
        el && el.matches("p,h3") && (pr = MK_ENVOLVER(el, k === x.a[0] ? x.a[1] : 0, k === x.b[0] ? x.b[1] : el.textContent.length, x, pr));
      }
    }
    const rm = e("rMarks");
    rm &&
      (rm.innerHTML = its.length
        ? `<button class="linkbtn" data-view="study">${its.length} ${1 === its.length ? "marcação" : "marcações"}</button>`
        : "");
  }
  function MK_CRIAR(cor, abrir) {
    const g = ge && ge.rng,
      bt = e("bookText"),
      pid = bt && bt.dataset.pid;
    try {
      window.getSelection().removeAllRanges();
    } catch (x) {}
    if (((e("selPill").hidden = !0), !g || !pid)) return Ue("Selecione o trecho de novo");
    const agora = Date.now(),
      x = { id: "m" + agora.toString(36) + Math.random().toString(36).slice(2, 6), pid, a: g.a, b: g.b, texto: g.texto, cor, nota: "", temas: [], em: agora, ed: agora };
    MK.itens.push(x),
      MK_SALVAR(),
      MK_APLICAR(pid),
      (ge = null),
      T_("destacar", { cor, b: pid.split("-")[0], n: g.texto.length, nota: !!abrir }),
      abrir ? MK_EDITAR(x.id) : Ue("Trecho destacado · toque nele para anotar");
  }
  function MK_TEMAS_SUG(x) {
    const cont = new Map();
    MK.itens.forEach((y) => y.temas.forEach((t) => cont.set(t, (cont.get(t) || 0) + 1)));
    const ch = ["caridade", "fé", "prece", "perdão", "reencarnação", "livre-arbítrio", "humildade", "mediunidade", "vida após a morte", "lei de causa e efeito", "família", "trabalho"],
      ja = new Set(x.temas.map((t) => r(t)));
    return [...[...cont.entries()].sort((m, n) => n[1] - m[1]).map((m) => m[0]), ...ch]
      .filter((t, k, arr) => !ja.has(r(t)) && arr.findIndex((u2) => r(u2) === r(t)) === k)
      .slice(0, 6);
  }
  function MK_EDITAR(id) {
    const x = MK.itens.find((y) => y.id === id);
    if (!x) return;
    const ps = p.get(x.pid),
      sug = MK_TEMAS_SUG(x),
      noTexto = e("bookText") && e("bookText").dataset.pid === x.pid && "reader" === I;
    (mkAtual = id), (mkFoco = document.activeElement), (e("mkSheet").dataset.book = ps.book.id);
    e("mkBody").innerHTML = `<span class="tag">${a(ps.book.title)}</span><h2 id="mkTitle">${a(ps.title)}</h2><p class="hint">${a(ps.ch.label)}</p><blockquote class="mk-q" data-cor="${x.cor}">${a(x.texto)}</blockquote><button type="button" class="btn small danger mk-del" id="mkExcluir"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>Remover destaque</button><div class="mk-row"><span class="hint">Cor</span><div class="mk-cor" role="radiogroup" aria-label="Cor da marcação">${MK_CORES.map((c) => `<button type="button" class="hlc" data-mk-cor="${c.id}" role="radio" aria-checked="${c.id === x.cor}" aria-label="${c.nome}"></button>`).join("")}</div></div><label class="hint mk-lbl" for="mkNota">Sua nota</label><textarea id="mkNota" class="field" rows="4" placeholder="O que este trecho ensina? Que pergunta ele responde?">${a(x.nota)}</textarea><label class="hint mk-lbl" for="mkTemas">Temas <span>(separe por vírgula)</span></label><input id="mkTemas" class="field" value="${a(x.temas.join(", "))}" placeholder="ex.: caridade, reencarnação" autocomplete="off">${sug.length ? `<div class="mk-sug" role="group" aria-label="Sugestões de temas">${sug.map((t) => `<button type="button" class="chip" data-mk-sug="${a(t)}">+ ${a(t)}</button>`).join("")}</div>` : ""}<div class="sheet-acts mk-acts-fix"><button class="btn primary" id="mkSalvar">Salvar</button>${noTexto ? "" : '<button class="btn" id="mkAbrir">Abrir no texto</button>'}<button class="btn" id="mkFechar">Fechar</button></div>`;
    (e("mkSheet").hidden = !1),
      document.body.classList.add("sheet-open"),
      (e("mkSheet").querySelector(".sheet-card").scrollTop = 0),
      matchMedia("(pointer: fine)").matches ? e("mkNota").focus({ preventScroll: !0 }) : e("mkFechar").focus({ preventScroll: !0 });
  }
  function MK_FECHAR(semFoco) {
    const sh = e("mkSheet");
    sh.hidden ||
      ((sh.hidden = !0),
      e("shareSheet").hidden && e("refSheet").hidden && document.body.classList.remove("sheet-open"),
      !semFoco && mkFoco && document.contains(mkFoco) && mkFoco.focus({ preventScroll: !0 }),
      (mkAtual = null));
  }
  function MK_GRAVAR() {
    const x = MK.itens.find((y) => y.id === mkAtual);
    if (!x) return MK_FECHAR();
    const on = e("mkBody").querySelector('[data-mk-cor][aria-checked="true"]'),
      vistos = new Set();
    (x.cor = on ? on.dataset.mkCor : x.cor),
      (x.nota = e("mkNota").value.trim().slice(0, 4e3)),
      (x.temas = e("mkTemas")
        .value.split(/[,;\n]/)
        .map((t) => t.replace(/\s+/g, " ").trim().slice(0, 40))
        .filter((t) => t && !vistos.has(r(t)) && vistos.add(r(t)))
        .slice(0, 12)),
      (x.ed = Date.now()),
      MK_SALVAR(),
      MK_APLICAR(x.pid),
      T_("marcacao_editar", { nota: !!x.nota, temas: x.temas.length, cor: x.cor }),
      MK_FECHAR(),
      "study" === I && R("study"),
      Ue("Marcação salva");
  }
  // remove na hora e oferece "Desfazer" por alguns segundos
  function MK_REMOVER(ids, origem) {
    ids = [].concat(ids);
    const tirados = MK.itens.filter((y) => ids.includes(y.id));
    if (!tirados.length) return;
    const atualiza = () => {
      MK_SALVAR();
      new Set(tirados.map((x) => x.pid)).forEach(MK_APLICAR);
      "study" === I && R("study");
    };
    (MK.itens = MK.itens.filter((y) => !ids.includes(y.id))),
      atualiza(),
      MK_FECHAR(!0),
      T_("marcacao_excluir", { n: tirados.length, origem: origem || "janela" }),
      Ue(1 === tirados.length ? "Destaque removido" : `${tirados.length} destaques removidos`, !1, {
        rotulo: "Desfazer",
        fn: () => {
          const ja = new Set(MK.itens.map((y) => y.id));
          tirados.forEach((x) => ja.has(x.id) || MK.itens.push(x)), atualiza(), T_("marcacao_desfazer"), Ue("Destaque restaurado");
        },
      });
  }
  function MK_EXCLUIR() {
    MK_REMOVER(mkAtual);
  }
  const mkData = (t) => new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
  function MK_LISTA() {
    const temas = new Map();
    MK.itens.forEach((x) => x.temas.forEach((t) => temas.set(t, (temas.get(t) || 0) + 1)));
    const bv = e("mkBook").value || "all",
      tv = e("mkTema").value || "";
    (e("mkBook").innerHTML =
      '<option value="all">Todos os livros</option>' +
      d.filter((bk) => MK.itens.some((x) => p.get(x.pid).book === bk)).map((bk) => `<option value="${bk.id}">${a(bk.title)}</option>`).join("")),
      (e("mkBook").value = [...e("mkBook").options].some((x) => x.value === bv) ? bv : "all"),
      (e("mkTema").innerHTML =
        '<option value="">Todos os temas</option>' +
        [...temas.keys()].sort((x, y) => n.compare(x, y)).map((t) => `<option value="${a(t)}">${a(t)} (${temas.get(t)})</option>`).join("")),
      (e("mkTema").value = temas.has(tv) ? tv : "");
    const q = r(e("mkSearch").value.trim()).split(/\s+/).filter(Boolean),
      B = e("mkBook").value,
      Tm = e("mkTema").value,
      lista = MK.itens.filter((x) => {
        const ps = p.get(x.pid);
        if ("all" !== B && ps.book.id !== B) return !1;
        if (Tm && !x.temas.includes(Tm)) return !1;
        if (mkCor && x.cor !== mkCor) return !1;
        const hay = r(`${x.texto} ${x.nota} ${x.temas.join(" ")} ${ps.title} ${ps.ch.title}`);
        return q.every((t) => hay.includes(t));
      }),
      comNota = MK.itens.filter((x) => x.nota).length,
      top = [...temas.entries()].sort((x, y) => y[1] - x[1]).slice(0, 12);
    (e("mkSum").innerHTML = MK.itens.length
      ? `<div class="mk-stats"><span><strong>${MK.itens.length}</strong> ${1 === MK.itens.length ? "marcação" : "marcações"}</span><span><strong>${comNota}</strong> com nota</span><span><strong>${temas.size}</strong> ${1 === temas.size ? "tema" : "temas"}</span><span><strong>${new Set(MK.itens.map((x) => x.pid)).size}</strong> ${1 === new Set(MK.itens.map((x) => x.pid)).size ? "passagem" : "passagens"}</span></div>${top.length ? `<div class="mk-temas" role="group" aria-label="Temas mais usados">${top.map(([t, c]) => `<button type="button" class="chip" data-mk-tema="${a(t)}" aria-pressed="${t === Tm}">${a(t)} <span>${c}</span></button>`).join("")}</div>` : ""}`
      : ""),
      (e("mkCores").innerHTML = MK.itens.length
        ? `<button type="button" class="chip" data-mk-filtro-cor="" aria-pressed="${!mkCor}">Todas as cores</button>${MK_CORES.map((c) => `<button type="button" class="chip cor" data-mk-filtro-cor="${c.id}" aria-pressed="${mkCor === c.id}"><i data-cor="${c.id}"></i>${c.nome} <span>${MK.itens.filter((x) => x.cor === c.id).length}</span></button>`).join("")}`
        : ""),
      (e("mkExport").hidden = !MK.itens.length),
      e("mkSearch").closest(".mk-tools").toggleAttribute("hidden", !MK.itens.length);
    if (!MK.itens.length)
      return void (e("mkList").innerHTML = `<div class="mk-vazio"><div class="mk-demo" aria-hidden="true"><p>“Fora da caridade <mark class="hl" data-cor="ouro">não há salvação</mark>.”</p><span class="mk-cursor"></span></div><h3>Seu caderno ainda está vazio</h3><p>Enquanto lê uma passagem, <b>selecione um trecho</b> com o dedo ou o mouse e escolha uma cor. Depois toque no trecho destacado para escrever uma nota e marcar temas — eles aparecem aqui para você estudar.</p><button class="btn primary" data-view="home">Ir para a leitura</button></div>`);
    if (!lista.length) return void (e("mkList").innerHTML = '<div class="empty">Nenhuma marcação com esses filtros.</div>');
    const grupos = new Map();
    lista
      .slice()
      .sort((x, y) => {
        const P1 = p.get(x.pid),
          P2 = p.get(y.pid);
        return d.indexOf(P1.book) - d.indexOf(P2.book) || P1.idx - P2.idx || x.a[0] - y.a[0] || x.a[1] - y.a[1];
      })
      .forEach((x) => (grupos.has(x.pid) || grupos.set(x.pid, []), grupos.get(x.pid).push(x)));
    let html = "",
      livroAtual = null;
    for (const [pid, its] of grupos) {
      const ps = p.get(pid);
      ps.book !== livroAtual && ((livroAtual = ps.book), (html += `<h3 class="mk-livro" data-book="${ps.book.id}"><span class="sp"></span>${a(ps.book.title)}</h3>`));
      html += `<section class="mk-pass" data-book="${ps.book.id}"><header><div><strong>${a(ps.title)}</strong><span class="hint">${a(ps.ch.label)}</span></div><button class="btn small" data-open="${pid}" data-via="marcacao">Ler passagem</button></header>${its
        .map(
          (x) =>
            `<article class="mk-item" data-cor="${x.cor}"><blockquote>${a(x.texto)}</blockquote>${x.nota ? `<p class="mk-nota">${a(x.nota)}</p>` : ""}<div class="mk-foot">${x.temas.map((t) => `<button type="button" class="chip" data-mk-tema="${a(t)}">${a(t)}</button>`).join("")}<span class="hint">${mkData(x.ed || x.em)}</span><span class="mk-acts"><button class="btn small" data-mk-abrir="${x.id}">Abrir no texto</button><button class="btn small" data-mk-edit="${x.id}">${x.nota ? "Editar" : "Anotar"}</button><button class="btn small danger" data-mk-del="${x.id}" aria-label="Remover este destaque">Remover</button></span></div></article>`,
        )
        .join("")}</section>`;
    }
    e("mkList").innerHTML = `<p class="count">${lista.length === MK.itens.length ? "" : `${lista.length} de `}${MK.itens.length} ${1 === MK.itens.length ? "marcação" : "marcações"}</p>${html}`;
  }
  function MK_TEXTO() {
    let out = `CADERNO DE ESTUDO — Leitura Espírita\nExportado em ${new Date().toLocaleString("pt-BR")}\n${MK.itens.length} marcações\n`,
      lb = null,
      pp = null;
    const its = MK.itens.slice().sort((x, y) => {
      const P1 = p.get(x.pid),
        P2 = p.get(y.pid);
      return d.indexOf(P1.book) - d.indexOf(P2.book) || P1.idx - P2.idx || x.a[0] - y.a[0];
    });
    for (const x of its) {
      const ps = p.get(x.pid);
      ps.book !== lb && ((lb = ps.book), (out += `\n\n=== ${ps.book.title} ===\n`)),
        x.pid !== pp && ((pp = x.pid), (out += `\n## ${ps.title} (${ps.ch.label}, p. ${ps.page})\n`)),
        (out += `\n“${x.texto}”\n`),
        x.nota && (out += `Nota: ${x.nota}\n`),
        x.temas.length && (out += `Temas: ${x.temas.join(", ")}\n`);
    }
    return out;
  }
  function re(e, t) {
    if (!t || !t.length) return a(e);
    let s = "",
      o = 0;
    for (const [, n, r, i, l] of t.slice().sort((e, t) => e[1] - t[1]))
      n < o ||
        ((s +=
          a(e.slice(o, n)) +
          `<button type="button" class="ref" data-ref="${i}|${l}" aria-haspopup="dialog">${a(e.slice(n, r))}</button>`),
        (o = r));
    return s + a(e.slice(o));
  }
  let ie = 0;
  async function le(t, s = {}) {
    const o = p.get(t);
    if (!o) return;
    const n = ++ie;
    FIM_LEITURA(),
      (LEI = { pid: t, t0: Date.now(), max: 0, ativo: 0 }),
      diAbrir(),
      window.LE_T && window.LE_T.tela("leitor"),
      T_("abrir", { p: t, b: o.book.id, tt: o.title.slice(0, 60), via: s.via || (s.resume ? "continuar" : s.fromPop ? "voltar" : "lista") }),
      s.resume || ((b.resume = { id: t, f: 0 }), y()),
      (Y = t),
      (k = [t, ...k.filter((e) => e !== t)].slice(0, 12)),
      L(),
      O.add("home");
    const i = o.book.passages[o.idx - 1],
      l = o.book.passages[o.idx + 1],
      c = e("reader");
    c.dataset.book = o.book.id;
    const d = 1 === o.ordinal,
      u = r(o.title) === r(o.ch.title) || o.title === o.ch.title,
      f = d
        ? `<div class="front">${o.ch.part ? `<p class="part">${a(o.ch.part)}</p>` : ""}${o.ch.roman ? `<p class="num">Capítulo ${o.ch.roman}</p>` : ""}<${u ? "h1" : "p"} class="ft">${a(o.ch.title)}</${u ? "h1" : "p"}><div class="orn" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 4l2.8 8.2L27 16l-8.2 3.8L16 28l-2.8-8.2L5 16l8.2-3.8z" fill="currentColor"/></svg></div>${o.ch.topics ? `<p class="topics">${a(o.ch.topics.replace(/^•\s*/, "").replace(/\s*•\s*/g, " · "))}</p>` : ""}</div>`
        : "";
    (c.innerHTML = `<header class="r-head">${f}<span class="tag">${a(o.book.title)}</span>${d && u ? "" : `<h1>${a(o.title)}</h1>`}<div class="r-meta"><button class="linkbtn" data-chapter="${o.book.id}-${o.ch.ci}">${a(o.ch.label)}</button><span>página ${o.page}</span><span id="rTime"></span><span id="rMarks"></span><span id="rState">${T(o) ? "✓ lida" : ""}</span></div>${o.ch.part && !d ? `<p class="hint" style="margin-top:4px">${a(o.ch.part)}</p>` : ""}\n  <div class="r-tools"><div class="sizer" role="group" aria-label="Tamanho da letra"><button id="sizeDec" aria-label="Diminuir letra">A−</button><span id="sizeLabel" aria-live="polite"></span><button id="sizeInc" aria-label="Aumentar letra">A+</button></div><button class="btn" data-theme-cycle="full"></button><button class="btn" data-focus>${g.fs} Tela cheia</button><button class="btn" data-share>${g.share} Compartilhar trecho</button></div></header>\n  <div class="booktext${d ? " opening" : ""}" id="bookText" data-pid="${o.id}" lang="pt-BR"><p class="loading">Abrindo o texto…</p></div>\n  <nav class="pn" aria-label="Passagens vizinhas"><button data-open="${i ? i.id : ""}"${i ? "" : " disabled"}><small>Anterior</small><span>${i ? a(i.title) : ""}</span></button><button data-open="${l ? l.id : ""}"${l ? "" : " disabled"}><small>Próxima no livro</small><span>${l ? a(l.title) : ""}</span></button></nav>\n  <div class="rbar"><button class="btn icon" data-focus aria-label="Ler em tela cheia">${g.fs}</button>${ce(o)}<button class="btn primary" data-draw>Sortear próxima</button></div>`),
      P(),
      B(q()),
      (e("readbar").dataset.book = o.book.id),
      (e("readFill").style.width = "0"),
      "reader" !== I
        ? D("reader", { pid: t, fromPop: s.fromPop })
        : (s.fromPop || history.pushState({ view: "reader", pid: t }, ""),
          window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
    try {
      const t = await h(o.book);
      if (n !== ie) return;
      const [r, i, l] = t[o.idx],
        c = new Map();
      (l || []).forEach((e) => {
        c.has(e[0]) || c.set(e[0], []), c.get(e[0]).push(e);
      }),
        (e("bookText").innerHTML =
          r
            .map((e, t) =>
              (function (e, t) {
                if ("string" == typeof e) return `<p>${re(e, t)}</p>`;
                const [s, o, n] = e,
                  r = re(o, t);
                switch (s) {
                  case "h":
                    return `<h3>${r}</h3>`;
                  case "q":
                    return `<p class="q">${n ? `<b>${a(n)}</b>` : ""}${r}</p>`;
                  case "n":
                    return `<p class="n"><b>${a(n)}</b>${r}</p>`;
                  case "c":
                    return `<p class="c">${r}</p>`;
                  case "s":
                    return `<p class="s">${r}</p>`;
                  case "b":
                    return `<p class="b">${r}</p>`;
                }
                return `<p>${r}</p>`;
              })(e, c.get(t)),
            )
            .join("") +
          (function (e) {
            return e && e.length
              ? `<details class="notes"><summary>Notas de rodapé (${e.length})</summary><ol>${e.map((e) => `<li>${e[2] ? `<b>${a(e[2])}</b>` : ""}${a(e[1])}</li>`).join("")}</ol></details>`
              : "";
          })(i)) +
          '<div class="endmark" aria-hidden="true"><svg viewBox="0 0 46 14"><path d="M0 7h17M29 7h17" stroke="currentColor" stroke-width=".8"/><path d="M23 1l1.6 4.4L29 7l-4.4 1.6L23 13l-1.6-4.4L17 7l4.4-1.6z" fill="currentColor"/></svg></div>';
        {
          const pal = (e("bookText").textContent || "").split(/\s+/).length,
            mi = Math.max(1, Math.round(pal / 200));
          e("rTime") && (e("rTime").textContent = `cerca de ${mi} min de leitura`);
        }
        MK_APLICAR(o.id),
        requestAnimationFrame(Je),
        s.resume && s.f
          ? requestAnimationFrame(() => Ae(s.f))
          : s.marca
            ? requestAnimationFrame(() => {
                const mk = e("bookText").querySelector(`mark[data-hl="${s.marca}"]`);
                mk && (mk.scrollIntoView({ block: "center" }), mk.classList.add("pulse"), setTimeout(() => mk.classList.remove("pulse"), 2400));
              })
            : s.para > 0 &&
            requestAnimationFrame(() => {
              const t = e("bookText").children[s.para];
              t &&
                (t.scrollIntoView({ block: "center" }),
                t.classList.add("flash"),
                setTimeout(() => t.classList.remove("flash"), 2200));
            });
    } catch (t) {
      PB_("texto_falhou", { msg: String(t && t.message).slice(0, 80), b: o.book.id }),
      e("bookText").innerHTML =
        '<p class="loading">Não foi possível abrir o texto neste navegador. Atualize o navegador ou tente em outro.</p>';
    }
  }
  function ce(e) {
    const t = T(e);
    return `<button class="btn ${t ? "" : "done"}" data-mark="${e.id}" id="readerMark" aria-label="${t ? "Lida. Toque para desmarcar" : "Marcar como lida"}">${t ? "✓ Lida" : "Marcar como lida"}</button>`;
  }
  let de = null;
  const ue = (e) => ("string" == typeof e ? e : e[1]);
  function pe(e, t) {
    if (e.length <= t) return e;
    const s = e.slice(0, t),
      a = Math.max(s.lastIndexOf(". "), s.lastIndexOf("; "));
    return (
      (a > 0.55 * t ? s.slice(0, a + 1) : s.slice(0, s.lastIndexOf(" "))) + " …"
    );
  }
  function he(t) {
    const s = e("refSheet");
    s.hidden ||
      ((s.hidden = !0),
      document.body.classList.remove("sheet-open"),
      !t && de && document.contains(de) && de.focus({ preventScroll: !0 }),
      (de = null));
  }
  const fe = { ese: "Karine Rutpaulis" };
  let me = { fmt: "feed", bgm: "livro", q: "", a: "", ref: "", book: null },
    ge = null,
    be = 0;
  function ve(t) {
    const s = e("bookText");
    if (!s || !t) return -1;
    let a = 1 === t.nodeType ? t : t.parentElement;
    for (; a && a.parentElement !== s; ) a = a.parentElement;
    return a ? [...s.children].indexOf(a) : -1;
  }
  async function $e(t, s) {
    const a = e("bookText") && e("bookText").dataset.pid,
      o = a && p.get(a);
    if (!o) return;
    const n = (await h(o.book))[o.idx][0];
    let r = "",
      i = (t || "").replace(/\s+/g, " ").trim();
    if (i)
      s > 0 &&
        Array.isArray(n[s - 1]) &&
        "q" === n[s - 1][0] &&
        !Array.isArray(n[s]) &&
        (r = n[s - 1][1]);
    else {
      const e = n.findIndex((e) => !(Array.isArray(e) && "h" === e[0])),
        t = n[(s = e < 0 ? 0 : e)];
      Array.isArray(t) && "q" === t[0]
        ? ((r = t[1]), (i = n[s + 1] ? ue(n[s + 1]) : ""))
        : (i = ue(t));
    }
    (i = i.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+(?:,[⁰¹²³⁴⁵⁶⁷⁸⁹]+)*/g, "")), (i = pe(i, 420));
    const l =
      s >= 0
        ? (function (e, t, s) {
            for (let a = s; a >= 0 && a > s - 6; a--) {
              const s = t[a];
              if (Array.isArray(s) && ("q" === s[0] || "n" === s[0]) && s[2]) {
                const t = s[2].replace(/\.$/, "");
                return "le" === e.book.id
                  ? `questão ${t}`
                  : "ese" === e.book.id
                    ? `nº ${t}`
                    : `item ${t}`;
              }
              if (Array.isArray(s) && "h" === s[0]) break;
            }
            return "";
          })(o, n, s)
        : "";
    (me = Object.assign(me, {
      q: r,
      a: i,
      book: o.book,
      ref: `${o.book.title} · ${o.ch.roman ? "cap. " + o.ch.roman : o.ch.title}${l ? ", " + l : ""}`,
    })),
      (e("shareText").value = i),
      (e("shareRef").textContent =
        me.ref +
        " — Allan Kardec, tradução de " +
        (fe[o.book.id] || "Guillon Ribeiro")),
      (e("shareSheet").hidden = !1),
      (e("shareSheet").dataset.book = o.book.id),
      document.body.classList.add("sheet-open"),
      (e("selPill").hidden = !0),
      (e("shareSend").hidden = !(navigator.canShare && navigator.share));
    try {
      await document.fonts.load("500 60px Literata"),
        await document.fonts.load("italic 400 40px Literata");
    } catch (e) {}
    ke(),
      (e("shareSheet").querySelector(".sheet-card").scrollTop = 0),
      e("shareClose").focus({ preventScroll: !0 });
  }
  function ye() {
    e("shareSheet").hidden ||
      ((e("shareSheet").hidden = !0),
      document.body.classList.remove("sheet-open"));
  }
  function we(e, t, s) {
    const a = t.split(" "),
      o = [];
    let n = "";
    for (const t of a) {
      const a = n ? n + " " + t : t;
      e.measureText(a).width > s && n ? (o.push(n), (n = t)) : (n = a);
    }
    return n && o.push(n), o;
  }
  function ke() {
    const t = e("shareCv"),
      s = 1080,
      a = { feed: 1350, story: 1920, quad: 1080 }[me.fmt];
    (t.width = s), (t.height = a);
    const o = t.getContext("2d"),
      n = me.book,
      r =
        getComputedStyle(e("shareSheet")).getPropertyValue("--bk").trim() ||
        "#234b43",
      i = {
        livro: {
          bg: r,
          fg: "#f6f1e4",
          mu: "rgba(246,241,228,.74)",
          ac: "#f0dfb9",
        },
        papel: { bg: "#fbfbf8", fg: "#1d2725", mu: "#58655f", ac: r },
        noite: { bg: "#0b0a08", fg: "#e2c597", mu: "#8d7a5e", ac: "#c9a46a" },
      }[me.bgm];
    if (((o.fillStyle = i.bg), o.fillRect(0, 0, s, a), "livro" === me.bgm)) {
      const e = o.createLinearGradient(0, 0, s, 0);
      e.addColorStop(0, "rgba(0,0,0,.24)"),
        e.addColorStop(0.07, "rgba(0,0,0,0)"),
        (o.fillStyle = e),
        o.fillRect(0, 0, s, a);
    }
    const l = 860,
      c = "Literata, Georgia, serif",
      d =
        "“" +
        e("shareText").value.replace(/\s+/g, " ").trim().replace(/^“|”$/g, "") +
        "”",
      u = me.q;
    (o.textAlign = "center"),
      (o.textBaseline = "alphabetic"),
      (o.font = `italic 400 40px ${c}`);
    const p = u ? we(o, u, l) : [];
    let h,
      f,
      m = d.length < 40 ? 96 : d.length < 110 ? 76 : d.length < 220 ? 62 : 52;
    for (
      ;
      (o.font = `500 ${m}px ${c}`),
        (h = we(o, d, l)),
        (f = 1.3 * m),
        !(58 * p.length + h.length * f < 0.6 * a || m <= 34);

    )
      m -= 4;
    let g = (a - ((p.length ? 58 * p.length + 44 : 0) + h.length * f)) / 2 - 40;
    if (
      ((o.fillStyle = i.ac),
      o.save(),
      o.translate(540, g - 60),
      o.beginPath(),
      o.moveTo(0, -22),
      o.lineTo(6, -6),
      o.lineTo(22, 0),
      o.lineTo(6, 6),
      o.lineTo(0, 22),
      o.lineTo(-6, 6),
      o.lineTo(-22, 0),
      o.lineTo(-6, -6),
      o.closePath(),
      o.fill(),
      o.restore(),
      p.length)
    ) {
      (o.fillStyle = i.mu), (o.font = `italic 400 40px ${c}`);
      for (const e of p) (g += 58), o.fillText(e, 540, g);
      g += 44;
    }
    (o.fillStyle = i.fg), (o.font = `500 ${m}px ${c}`);
    for (const e of h) (g += f), o.fillText(e, 540, g);
    (o.fillStyle = i.ac),
      o.fillRect(500, g + 64, 80, 3),
      (o.fillStyle = i.mu),
      (o.font = "600 32px system-ui, sans-serif");
    for (const [e, t] of we(o, me.ref, l).entries())
      o.fillText(t, 540, g + 124 + 44 * e);
    (o.font = "500 27px system-ui, sans-serif"),
      o.fillText(
        "Allan Kardec · tradução de " + (fe[n.id] || "Guillon Ribeiro"),
        540,
        g + 124 + 44 * we(o, me.ref, l).length + 6,
      ),
      (o.globalAlpha = 0.8),
      (o.font = "500 28px system-ui, sans-serif"),
      o.fillText("Leitura Espírita", 540, a - 80),
      (o.globalAlpha = 1);
  }
  function xe() {
    return new Promise((t) => e("shareCv").toBlob(t, "image/png"));
  }
  async function Le() {
    const e = await xe(),
      t = document.createElement("a");
    (t.href = URL.createObjectURL(e)),
      (t.download = "trecho-leitura-espirita.png"),
      document.body.append(t),
      t.click(),
      t.remove(),
      setTimeout(() => URL.revokeObjectURL(t.href), 2e3),
      Ue("Imagem salva");
  }
  document.addEventListener("selectionchange", () => {
    const t = window.getSelection(),
      s = e("selPill");
    if (
      "reader" !== I ||
      !t ||
      t.isCollapsed ||
      !e("bookText") ||
      !e("bookText").contains(t.anchorNode) ||
      String(t).trim().length < 3
    ) {
      if (!e("shareSheet").hidden) return;
      s.hidden = !0;
    } else {
      ge = { text: String(t), pi: ve(t.anchorNode), rng: MK_FAIXA(t) };
      const bt = e("bookText"),
        g = ge.rng,
        cmp = (m, n2) => m[0] - n2[0] || m[1] - n2[1];
      (ge.sobre = g && bt ? MK.itens.filter((x) => x.pid === bt.dataset.pid && cmp(x.a, g.b) < 0 && cmp(g.a, x.b) < 0).map((x) => x.id) : []),
        (e("selRemover").hidden = !ge.sobre.length),
        (s.hidden = !1);
    }
  });
  // ---- Tempo de leitura (diário) e sessão de leitura (telemetria) ----
  let LEI = null,
    ultimaAcao = Date.now();
  ["pointerdown", "keydown", "wheel", "touchmove", "scroll"].forEach((ev) =>
    window.addEventListener(ev, () => (ultimaAcao = Date.now()), { passive: !0, capture: !0 }),
  );
  setInterval(() => {
    if ("reader" !== I || "visible" !== document.visibilityState || !LEI) return;
    if (Date.now() - ultimaAcao > 9e4) return;
    (diDia().s += 5), (LEI.ativo += 5), (diSujo = !0);
  }, 5e3);
  setInterval(diSalvar, 3e4);
  function FIM_LEITURA() {
    if (!LEI) return;
    const x = LEI;
    LEI = null;
    const seg = Math.round((Date.now() - x.t0) / 1e3),
      pp = p.get(x.pid);
    T_("leitura", { p: x.pid, b: pp && pp.book.id, seg, ativo: x.ativo, frac: Math.round(100 * x.max) / 100, lida: !!(pp && T(pp)) }),
      seg < 12 && x.max < 0.15 && T_("abandono_rapido", { p: x.pid, b: pp && pp.book.id, seg }),
      diSalvar();
  }
  let Te = 0;
  function Se() {
    const t = e("bookText");
    if (!t || "reader" !== I || !t.offsetHeight) return null;
    const s = t.getBoundingClientRect().top + window.scrollY;
    return Math.max(
      0,
      Math.min(
        1,
        Math.round(
          ((window.scrollY + 0.35 * innerHeight - s) / t.offsetHeight) * 100,
        ) / 100,
      ),
    );
  }
  function Me() {
    if ("reader" !== I) return;
    const t = e("bookText"),
      s = Se();
    if (!t || null === s) return;
    const a = p.get(t.dataset.pid);
    a && !T(a) && ((b.resume = { id: a.id, f: s }), y(), O.add("home"));
  }
  function Ae(t) {
    const s = e("bookText");
    if (!s) return;
    if (!t)
      return void window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const a = s.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: Math.max(0, a + t * s.offsetHeight - 0.35 * innerHeight),
      left: 0,
      behavior: "instant",
    });
  }
  let Ee = !1,
    Ce = !1,
    ze = null,
    qe = null;
  function Be(e) {
    (ze = e),
      setTimeout(() => {
        ze = null;
      }, 900);
  }
  function Pe() {
    if (!Ee) return;
    const e = Se();
    (Ee = !1),
      document.body.classList.remove("focus-mode"),
      Ae(e),
      Be(e),
      Ce &&
        document.fullscreenElement &&
        ((Ce = !1), document.exitFullscreen().catch(() => {}));
  }
  const je = () =>
      matchMedia("(display-mode: standalone)").matches ||
      !0 === navigator.standalone,
    He =
      /^https?:$/.test(location.protocol) &&
      !!document.querySelector('link[rel="manifest"]'),
    Ie =
      /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      ("MacIntel" === navigator.platform && navigator.maxTouchPoints > 1);
  let Oe = null,
    Ne = !1;
  const Re = () =>
    Ie
      ? '<ol class="steps"><li>Toque em <strong>Compartilhar</strong> (quadrado com seta para cima) no Safari.</li><li>Escolha <strong>Adicionar à Tela de Início</strong>.</li><li>Toque em <strong>Adicionar</strong>.</li></ol>'
      : '<ol class="steps"><li>Abra o <strong>menu do navegador</strong> (três pontinhos).</li><li>Escolha <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</li></ol>';
  function Fe() {
    const t = e("installCard"),
      s = e("installPanel");
    if (!He) return (t.innerHTML = ""), void (s.innerHTML = "");
    if (je())
      return (
        (t.innerHTML = ""),
        void (s.innerHTML =
          '<p class="hint" style="margin-top:14px">✓ Você está usando o aplicativo instalado.</p>')
      );
    const a = Date.now() - b.installDismissed < 12096e5;
    (t.innerHTML =
      (!Oe && !Ie) || a
        ? ""
        : `<section class="panel"><h2 style="font-size:1.1rem">Ler como aplicativo</h2><p class="hint" style="margin-top:4px">Abre direto da tela inicial, em tela cheia, e funciona sem internet.</p>${Ne ? Re() : ""}<div class="tools"><button class="btn primary" data-install>${Oe ? "Instalar aplicativo" : Ne ? "Entendi" : "Como instalar"}</button><button class="btn" data-install-dismiss>Agora não</button></div></section>`),
      (s.innerHTML = `<h3 style="font-size:1.05rem;margin-top:22px">Instalar no celular</h3><p class="hint" style="margin-top:4px">Abre direto da tela inicial e funciona sem internet.</p>${Oe ? '<div class="tools"><button class="btn primary" data-install>Instalar aplicativo</button></div>' : Re()}`);
  }
  let De;
  let avisoAte = 0,
    ACAO = null;
  function Ue(t, prio, acao) {
    // um aviso importante (ex.: não salvou) não pode ser apagado por uma mensagem comum
    if (!prio && Date.now() < avisoAte) return;
    const s = e("toast");
    prio && (avisoAte = Date.now() + 5e3),
      (ACAO = acao ? acao.fn : null),
      acao
        ? ((s.innerHTML = `<span>${a(t)}</span><button type="button" data-desfazer>${a(acao.rotulo)}</button>`), s.classList.add("acao"))
        : ((s.textContent = t), s.classList.remove("acao")),
      s.classList.add("show"),
      clearTimeout(De),
      (De = setTimeout(() => (s.classList.remove("show", "acao"), (ACAO = null)), acao ? 6500 : prio ? 5e3 : 2400));
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(), (Oe = e), Fe();
  }),
    window.addEventListener("appinstalled", () => {
      (Oe = null), Ue("Aplicativo instalado"), Fe();
    }),
    He &&
      !window.LE_PROTO &&
      "serviceWorker" in navigator &&
      window.addEventListener("load", () =>
        navigator.serviceWorker.register("sw.js").catch(() => {}),
      ),
    document.addEventListener("click", (t) => {
      if (!e("refSheet").hidden && t.target === e("refSheet")) return he();
      if (!e("shareSheet").hidden && t.target === e("shareSheet")) return ye();
      if (!e("mkSheet").hidden && t.target === e("mkSheet")) return MK_FECHAR();
      {
        const hm = t.target.closest && t.target.closest("mark.hl");
        if (hm && !t.target.closest("button") && !String(window.getSelection() || "").trim()) return MK_EDITAR(hm.dataset.hl);
      }
      const s = t.target.closest("button");
      if (!s || s.disabled) return;
      const o = s.dataset;
      if (o.hlCor) return MK_CRIAR(o.hlCor);
      if (void 0 !== o.hlRemover) {
        const ids = (ge && ge.sobre) || [];
        try {
          window.getSelection().removeAllRanges();
        } catch (x) {}
        return (e("selPill").hidden = !0), MK_REMOVER(ids, "selecao");
      }
      if (o.mkDel) return MK_REMOVER(o.mkDel, "caderno");
      if (void 0 !== o.desfazer) {
        const f = ACAO;
        return (ACAO = null), e("toast").classList.remove("show", "acao"), f && f();
      }
      if (void 0 !== o.hlNota) return MK_CRIAR("ouro", !0);
      if (o.mkCor)
        return e("mkBody")
          .querySelectorAll("[data-mk-cor]")
          .forEach((x) => x.setAttribute("aria-checked", x === s));
      if (o.mkSug) {
        const inp = e("mkTemas"),
          v = inp.value.trim();
        return (inp.value = (v ? v.replace(/[,\s]*$/, "") + ", " : "") + o.mkSug), s.remove();
      }
      if (o.mkEdit) return MK_EDITAR(o.mkEdit);
      if (o.mkAbrir) {
        const x = MK.itens.find((y) => y.id === o.mkAbrir);
        return x && ("reader" === I && Me(), le(x.pid, { para: x.a[0], via: "marcacao", marca: x.id }));
      }
      if (void 0 !== o.mkTema) return (e("mkTema").value = e("mkTema").value === o.mkTema ? "" : o.mkTema), I !== "study" ? D("study") : MK_LISTA();
      if (void 0 !== o.mkFiltroCor) return (mkCor = o.mkFiltroCor), MK_LISTA();
      switch (s.id) {
        case "mkSalvar":
          return MK_GRAVAR();
        case "mkExcluir":
          return MK_EXCLUIR();
        case "mkFechar":
          return MK_FECHAR();
        case "mkAbrir": {
          const x = MK.itens.find((y) => y.id === mkAtual);
          return MK_FECHAR(!0), x && ("reader" === I && Me(), le(x.pid, { para: x.a[0], via: "marcacao", marca: x.id }));
        }
        case "mkExport": {
          const lk = document.createElement("a");
          return (
            (lk.href = URL.createObjectURL(new Blob([MK_TEXTO()], { type: "text/plain;charset=utf-8" }))),
            (lk.download = `caderno-de-estudo-${new Date().toISOString().slice(0, 10)}.txt`),
            document.body.append(lk),
            lk.click(),
            lk.remove(),
            setTimeout(() => URL.revokeObjectURL(lk.href), 2e3),
            T_("caderno_exportar", { n: MK.itens.length }),
            void Ue("Caderno salvo")
          );
        }
      }
      if (o.ref) {
        const [t, n] = o.ref.split("|");
        return (async function (t, s, o) {
          const n = p.get(t);
          if (!n) return;
          de = o || null;
          const r = e("refSheet");
          (r.hidden = !1),
            (r.dataset.book = n.book.id),
            document.body.classList.add("sheet-open"),
            (e("refBody").innerHTML = '<p class="loading">Abrindo…</p>');
          try {
            const [o] = (await h(n.book))[n.idx],
              r = o[s] || o[0];
            let i = "",
              l = "";
            if (Array.isArray(r) && "q" === r[0])
              (i =
                ("le" === n.book.id ? "Questão " : "") +
                (r[2] || "").replace(/\.$/, "")),
                (l =
                  `<p class="q">${a(pe(r[1], 260))}</p>` +
                  (o[s + 1] ? `<p>${a(pe(ue(o[s + 1]), 420))}</p>` : ""));
            else if (Array.isArray(r) && "n" === r[0])
              (i =
                ("lm" === n.book.id || "ge" === n.book.id || "ci" === n.book.id
                  ? "Item "
                  : "Nº ") + r[2].replace(/\.$/, "")),
                (l = `<p>${a(pe(r[1], 520))}</p>`);
            else {
              i = s > 0 ? "" : "Início da passagem";
              let e = "",
                t = s;
              for (; t < o.length && e.length < 300; ) {
                const s = o[t];
                (Array.isArray(s) && "h" === s[0]) ||
                  (e += (e ? " " : "") + ue(s)),
                  t++;
              }
              l = `<p>${a(pe(e, 520))}</p>`;
            }
            (e("refBody").innerHTML =
              `<span class="tag">${a(n.book.title)}</span><h2 id="refTitle">${a(n.title)}</h2><p class="hint">${a(n.ch.label)}${i ? ` — ${a(i)}` : ""}</p><div class="refq">${l}</div>`),
              (e("refOpen").dataset.target = `${t}|${s}`);
          } catch (t) {
            e("refBody").innerHTML =
              "<p>Não foi possível abrir este trecho.</p>";
          }
          e("refClose").focus();
        })(t, +n, s);
      }
      if (void 0 !== o.share) return $e("", -1);
      if (void 0 !== o.shareSel) {
        const e = ge;
        return (
          window.getSelection().removeAllRanges(),
          $e(e ? e.text : "", e ? e.pi : -1)
        );
      }
      if (o.fmt)
        return (
          (me.fmt = o.fmt),
          document
            .querySelectorAll("[data-fmt]")
            .forEach((e) => e.setAttribute("aria-pressed", e === s)),
          ke()
        );
      if (o.bgm)
        return (
          (me.bgm = o.bgm),
          document
            .querySelectorAll("[data-bgm]")
            .forEach((e) => e.setAttribute("aria-pressed", e === s)),
          ke()
        );
      if ("shareClose" === s.id) return ye();
      if ("shareSave" === s.id) return T_("compartilhar", { acao: "salvar", fmt: me.fmt, fundo: me.bgm }), Le();
      if ("shareSend" === s.id)
        return T_("compartilhar", { acao: "enviar", fmt: me.fmt, fundo: me.bgm }), (async function () {
          try {
            const e = await xe(),
              t = new File([e], "trecho-leitura-espirita.png", {
                type: "image/png",
              });
            navigator.canShare && navigator.canShare({ files: [t] })
              ? await navigator.share({ files: [t], text: me.ref })
              : Le();
          } catch (e) {}
        })();
      if ("refClose" === s.id) return he();
      if ("refOpen" === s.id) {
        const [e, t] = o.target.split("|");
        return he(!0), Me(), le(e, { para: +t, via: "remissao" });
      }
      if (o.pick)
        return (function (e) {
          const entra = !U.has(e);
          entra ? U.add(e) : U.delete(e), V();
          const t = document.querySelector(`[data-pick="${e}"]`);
          // anima só o livro tocado: ele sai da estante e a capa se abre (ou volta)
          t &&
            (t.focus({ preventScroll: !0 }),
            (t.dataset.anim = entra ? "in" : "out"),
            setTimeout(() => t.isConnected && delete t.dataset.anim, 1500));
        })(o.pick);
      if (void 0 !== o.focus)
        return (function () {
          if (Ee || "reader" !== I || !e("bookText")) return;
          T_("tela_cheia");
          const t = Se();
          (Ee = !0), document.body.classList.add("focus-mode"), Ae(t), Be(t);
          const s = document.documentElement;
          s.requestFullscreen &&
            s
              .requestFullscreen({ navigationUI: "hide" })
              .then(() => {
                Ce = !0;
              })
              .catch(() => {}),
            Ue("Toque no texto para sair da tela cheia");
        })();
      if (void 0 !== o.install)
        return (async function () {
          if (Oe) {
            const e = Oe;
            Oe = null;
            try {
              await e.prompt();
              const t = await e.userChoice;
              t && "accepted" === t.outcome && Ue("Instalando o aplicativo…");
            } catch (e) {}
          } else Ne = !Ne;
          Fe();
        })();
      if (void 0 !== o.installDismiss)
        return (b.installDismissed = Date.now()), y(), Fe();
      if (void 0 !== o.themeCycle)
        return (function () {
          const e = m.findIndex((e) => e.id === q()),
            t = B(m[(e + 1) % m.length].id);
          (b.theme = t.id), y(), Ue("Tema " + t.label.toLowerCase());
          try {
            DEMO && sessionStorage.setItem(i + "demoTema", t.id);
          } catch (x) {}
          T_("tema", { tema: t.id });
        })();
      if (void 0 !== o.draw)
        return (function () {
          const e = C().filter((e) => !T(e));
          T_("sortear", { restantes: e.length }),
            e.length ? le(e[Math.floor(Math.random() * e.length)].id, { via: "sorteio" }) : G();
        })();
      if (o.resume) {
        const e = b.resume && b.resume.id === o.resume ? b.resume.f : 0,
          t = p.get(o.resume);
        return (
          t &&
            !z(t) &&
            ((b.sel = d
              .map((e) => e.id)
              .filter((e) => b.sel.includes(e) || e === t.book.id)),
            y(),
            (U = null),
            J(),
            Z(),
            F()),
          le(o.resume, { resume: !0, f: e })
        );
      }
      if (o.open)
        return (
          "reader" === I && Me(),
          le(o.open, {
            via:
              o.via ||
              (s.closest(".pn") ? "vizinha" : s.closest("#recentList") ? "recentes" : s.closest("#chapterList") ? "capitulos" : "lista"),
          })
        );
      if (o.mark) {
        const t = p.get(o.mark);
        return (function (t, s) {
          const a = p.get(t);
          if (!a) return;
          s ? w[a.book.id].add(t) : w[a.book.id].delete(t),
            x(a.book.id),
            diMarcar(t, s),
            T_("marcar", { p: t, b: a.book.id, lida: s, tela: I }),
            s && b.resume && b.resume.id === t && ((b.resume = null), y()),
            Y === t && "home" === I && K(a);
          const o = e("readerMark");
          if (o && e("bookText") && e("bookText").dataset.pid === t) {
            o.outerHTML = ce(a);
            const t = e("rState");
            t && (t.textContent = s ? "✓ lida" : "");
          }
          F();
          const n = w[a.book.id].size,
            r = a.book.passages.length;
          Ue(
            s
              ? n === r
                ? `Você concluiu ${a.book.title}!`
                : `Marcada como lida · ${n} de ${r} em ${a.book.short}`
              : "Passagem voltou para as não lidas",
          );
        })(o.mark, !T(t));
      }
      if (o.view)
        return (
          "shelf" === o.view && (U = null), "reader" === I && Me(), D(o.view)
        );
      if (o.filter) return (_ = o.filter), ee();
      if (o.expand) return oe(o.expand);
      if (o.chapter) {
        Me(), D("chapters"), oe(o.chapter, !0);
        const t = e("ch-" + o.chapter);
        return void (t && t.scrollIntoView({ block: "start" }));
      }
      switch (s.id) {
        case "startBtn":
          return void (
            U.size &&
            ((b.sel = d.map((e) => e.id).filter((e) => U.has(e))),
            T_("escolher_livros", { livros: b.sel.join(",") }),
            y(),
            (U = null),
            J(),
            Z(),
            F(),
            D("home"),
            "requestIdleCallback" in window &&
              requestIdleCallback(() => E().forEach(h)))
          );
        case "allBtn":
          return (
            (U = U.size === d.length ? new Set() : new Set(d.map((e) => e.id))),
            V()
          );
        case "sizeDec":
          return T_("letra", { dir: -1 }), j(-1);
        case "sizeInc":
          return T_("letra", { dir: 1 }), j(1);
        case "restoreBtn":
          return RESTAURAR();
        case "exportBtn":
          return (function () {
            const e = {
                app: "leitura-espirita",
                version: 4,
                exportadoEm: new Date().toISOString(),
                livros: Object.fromEntries(
                  d.map((e) => [e.id, { titulo: e.title, read: [...w[e.id]] }]),
                ),
                escolhidos: b.sel,
                recentes: k,
                diario: (diSalvar(), DI),
                marcacoes: MK,
              },
              t = document.createElement("a");
            (t.href = URL.createObjectURL(
              new Blob([JSON.stringify(e, null, 2)], {
                type: "application/json",
              }),
            )),
              (t.download = `progresso-leitura-espirita-${new Date().toISOString().slice(0, 10)}.json`),
              t.click(),
              setTimeout(() => URL.revokeObjectURL(t.href), 1500),
              T_("exportar"),
              Ue("Arquivo de progresso salvo");
          })();
        case "importBtn":
          return e("importFile").click();
        case "resetBtn":
          return (function () {
            const t = e("resetScope").value;
            if (!t)
              return (
                Ue("Escolha qual livro zerar"), void e("resetScope").focus()
              );
            const s = "all" === t ? d : [u.get(t)];
            if (
              confirm(
                `Apagar as marcações de leitura de ${"all" === t ? "todos os livros" : s[0].title}? Não dá para desfazer.`,
              )
            ) {
              for (const e of s) w[e.id].clear(), x(e.id);
              T_("zerar", { escopo: t });
              b.resume &&
                s.some((e) => b.resume.id.startsWith(e.id + "-")) &&
                ((b.resume = null), y()),
                "all" === t && ((k = []), L()),
                (e("resetScope").value = ""),
                F(),
                Ue("Progresso zerado");
            }
          })();
      }
    }),
    document.addEventListener(
      "pointerdown",
      (e) => {
        Ee &&
          (qe = e.isPrimary
            ? { x: e.clientX, y: e.clientY, t: performance.now(), moved: !1 }
            : null);
      },
      { passive: !0 },
    ),
    document.addEventListener(
      "pointermove",
      (e) => {
        qe &&
          Math.hypot(e.clientX - qe.x, e.clientY - qe.y) > 10 &&
          (qe.moved = !0);
      },
      { passive: !0 },
    ),
    document.addEventListener("pointerup", (e) => {
      const t = qe;
      if (((qe = null), !t || !Ee || !e.isPrimary)) return;
      if (e.target.closest(".ref,.sheet,.selpill,.hl")) return;
      const s = window.getSelection ? String(window.getSelection()) : "";
      !t.moved && performance.now() - t.t < 500 && !s && Pe();
    }),
    document.addEventListener("pointercancel", () => {
      qe = null;
    }),
    document.addEventListener(
      "scroll",
      () => {
        qe && (qe.moved = !0);
      },
      { passive: !0, capture: !0 },
    ),
    document.addEventListener("keydown", (t) => {
      if (("Enter" === t.key || " " === t.key) && t.target.matches && t.target.matches("mark.hl")) return t.preventDefault(), MK_EDITAR(t.target.dataset.hl);
      if ("Escape" === t.key && !e("mkSheet").hidden) return MK_FECHAR();
      if ("Escape" === t.key && !e("shareSheet").hidden) return ye();
      if (e("shareSheet").hidden) {
        if ("Escape" === t.key && !e("refSheet").hidden) return he();
        if (e("refSheet").hidden) {
          if ("Escape" === t.key && Ee) return Pe();
          if (
            "reader" === I &&
            !Ee &&
            !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)
          ) {
            const s = e("bookText") && e("bookText").dataset.pid,
              a = s && p.get(s);
            if (!a) return;
            "ArrowRight" === t.key &&
              a.book.passages[a.idx + 1] &&
              (Me(), le(a.book.passages[a.idx + 1].id)),
              "ArrowLeft" === t.key &&
                a.book.passages[a.idx - 1] &&
                (Me(), le(a.book.passages[a.idx - 1].id));
          }
        } else if ("Tab" === t.key) {
          const s = [e("refOpen"), e("refClose")],
            a = s.indexOf(document.activeElement);
          t.preventDefault(),
            s[(a + (t.shiftKey ? s.length - 1 : 1)) % s.length].focus();
        }
      }
    }),
    document.addEventListener("fullscreenchange", () => {
      if (null !== ze) {
        const e = ze;
        (ze = null), setTimeout(() => Ae(e), 60);
      }
      !document.fullscreenElement && Ee && Ce && ((Ce = !1), Pe());
    });
  let Ve = 0;
  function Je() {
    Ve = 0;
    const t = e("bookText"),
      s = e("readFill");
    if (!t || !s || "reader" !== I) return;
    const a = t.getBoundingClientRect().top + window.scrollY,
      o = t.offsetHeight || 1;
    const fr = Math.max(0, Math.min(1, (window.scrollY + innerHeight - a) / o));
    (s.style.width = 100 * fr + "%"), LEI && fr > LEI.max && (LEI.max = fr);
  }
  window.addEventListener(
    "scroll",
    () => {
      Ve || (Ve = requestAnimationFrame(Je));
    },
    { passive: !0 },
  ),
    window.addEventListener(
      "resize",
      () => {
        Ve || (Ve = requestAnimationFrame(Je));
      },
      { passive: !0 },
    ),
    window.addEventListener(
      "scroll",
      () => {
        "reader" !== I ||
          Te ||
          (Te = setTimeout(() => {
            (Te = 0), Me();
          }, 600));
      },
      { passive: !0 },
    ),
    document.addEventListener("visibilitychange", () => {
      "hidden" === document.visibilityState && (Me(), diSalvar());
    }),
    window.addEventListener("pagehide", () => (Me(), FIM_LEITURA(), diSalvar())),
    e("shareText").addEventListener("input", () => {
      clearTimeout(be), (be = setTimeout(ke, 120));
    }),
    e("search").addEventListener("input", () => {
      clearTimeout(Q), (Q = setTimeout(ee, 140));
    }),
    e("bookFilter").addEventListener("change", ee),
    e("sortFilter").addEventListener("change", ee),
    e("progBook").addEventListener("change", ne),
    e("mkSearch").addEventListener("input", () => {
      clearTimeout(mkBuscaT), (mkBuscaT = setTimeout(MK_LISTA, 160));
    }),
    e("mkBook").addEventListener("change", MK_LISTA),
    e("mkTema").addEventListener("change", MK_LISTA),
    ["pointerdown", "mousedown"].forEach((ev) => e("selPill").addEventListener(ev, (x) => x.preventDefault())),
    e("telemetriaOpt").addEventListener("change", (ev) => {
      window.LE_T && (window.LE_T.desativar(!ev.target.checked), Ue(ev.target.checked ? "Obrigado! Estatísticas anônimas ativadas" : "Estatísticas desativadas e apagadas deste aparelho"));
    }),
    document.addEventListener("click", (ev) => {
      const bt = ev.target.closest("[data-demo]");
      if (!bt) return;
      try {
        "on" === bt.dataset.demo ? sessionStorage.setItem(i + "demo", "1") : (sessionStorage.removeItem(i + "demo"), sessionStorage.removeItem(i + "demoTema"));
      } catch (x) {}
      location.reload();
    }),
    e("importFile").addEventListener("change", async function (e) {
      const t = e.target.files[0];
      if (t) {
        try {
          const e = JSON.parse(await t.text());
          let s = 0;
          if (e.livros && "object" == typeof e.livros) {
            const t = (e.version || 0) < 4;
            for (const a of d) {
              const o = e.livros[a.id];
              if (o && Array.isArray(o.read)) {
                const e = t ? $(a.id, o.read) : o.read;
                (w[a.id] = new Set(
                  e.filter((e) => p.has(e) && p.get(e).book === a),
                )),
                  x(a.id),
                  s++;
              }
            }
            Array.isArray(e.recentes) &&
              ((k = [...new Set(e.recentes.map((e) => (t ? v[e] : e)))]
                .filter((e) => p.has(e))
                .slice(0, 12)),
              L());
          } else {
            if (!Array.isArray(e.read)) throw new Error("formato");
            (w.ese = new Set(A(e.read))),
              x("ese"),
              (s = 1),
              b.sel.includes("ese") ||
                (b.sel.push("ese"),
                (b.sel = d.map((e) => e.id).filter((e) => b.sel.includes(e))),
                y(),
                J(),
                Z());
          }
          if (!s) throw new Error("vazio");
          if (e.diario && e.diario.dias && "object" == typeof e.diario.dias) {
            for (const [k, v] of Object.entries(e.diario.dias))
              if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && "object" == typeof v) {
                const dd = diDia(k);
                (dd.s = Math.max(dd.s || 0, +v.s || 0)),
                  (dd.a = Math.max(dd.a || 0, +v.a || 0)),
                  Array.isArray(v.l) && v.l.forEach((pid) => p.has(pid) && !dd.l.includes(pid) && dd.l.push(pid));
              }
            e.diario.quando &&
              Object.entries(e.diario.quando).forEach(([pid, ts]) => p.has(pid) && +ts && !DI.quando[pid] && (DI.quando[pid] = +ts));
            e.diario.inicio && e.diario.inicio < DI.inicio && (DI.inicio = e.diario.inicio);
            (diSujo = !0), diSalvar();
          }
          if (e.marcacoes && Array.isArray(e.marcacoes.itens)) {
            const ja = new Set(MK.itens.map((x) => x.id));
            for (const x of e.marcacoes.itens) MK_OK(x) && !ja.has(x.id) && MK.itens.push(x);
            MK_SALVAR();
          }
          T_("importar", { livros: s });
          F(),
            Ue(
              1 === s
                ? "Progresso importado"
                : `Progresso de ${s} livros importado`,
            );
        } catch (e) {
          PB_("importacao_invalida", { msg: String(e && e.message).slice(0, 40) }),
          Ue("Esse arquivo não é um progresso válido deste site");
        }
        e.target.value = "";
      }
    }),
    document.addEventListener("focusin", (e) => {
      /^(INPUT|SELECT)$/.test(e.target.tagName) &&
        document.body.classList.add("typing");
    }),
    document.addEventListener("focusout", () =>
      document.body.classList.remove("typing"),
    ),
    B(b.theme || q()),
    P(),
    J(),
    Z(),
    history.replaceState({ view: "shelf" }, ""),
    D("shelf", { fromPop: !0 }),
    document.querySelectorAll("[data-demo]").forEach((x) => {
      (x.dataset.demo = DEMO ? "off" : "on"), (x.textContent = DEMO ? "Sair da demonstração" : "Ver com leitor de exemplo");
    }),
    DEMO &&
      !MK.itens.length &&
      h(u.get("ese"))
        .then((tx) => {
          const cfg = [
            [3, "ouro", "A fé raciocinada é a que encara a razão face a face.", ["fé", "razão"]],
            [8, "verde", "", ["caridade"]],
            [15, "azul", "Reler antes do estudo de quinta-feira.", ["estudo em grupo"]],
            [22, "rosa", "Não entendi bem a relação com o capítulo anterior — perguntar no grupo.", []],
            [40, "ouro", "", ["caridade", "perdão"]],
          ];
          for (const [ix, cor, nota, temas] of cfg) {
            const ps = u.get("ese").passages[ix],
              par = tx[ps.idx][0],
              k = par.findIndex((x) => "string" == typeof x && x.length > 90);
            if (k < 0) continue;
            const txt = par[k],
              fim = Math.min(txt.length, Math.max(60, (txt.indexOf(". ", 50) + 1) || 180));
            MK.itens.push({ id: "demo" + ix, pid: ps.id, a: [k, 0], b: [k, fim], texto: txt.slice(0, fim).trim(), cor, nota, temas, em: Date.now() - ix * 36e5 * 7, ed: Date.now() - ix * 36e5 * 7 });
          }
          MK_SALVAR();
        })
        .catch(() => {}),
    window.LE_T && window.LE_T.pronto({ livros: b.sel.length, lidas: d.reduce((acc, x) => acc + w[x.id].size, 0) > 0, demo: DEMO });
})();
