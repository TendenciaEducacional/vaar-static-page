/* Simulador VAAR — Tendência Consultoria Educacional
 * Site estático: lê data/meta.json, data/indice.json e data/uf/XX.json.
 * Regra de rateio (por parcela): valor = matrículas × peso (1 a 2) × valor por matrícula de peso 1.
 */
(function () {
  "use strict";
  var CFG = window.CONFIG || { marca: {}, contato: {}, acoes: {} };
  var BASE = "data/";
  var meta, indice, chaves, porUf = {};
  var redeAtual = null, idxAtual = null;

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------- marca ---------- */
  (function aplicarMarca() {
    var m = CFG.marca || {}, r = document.documentElement.style;
    if (m.cor) r.setProperty("--marca", m.cor);
    if (m.cor2) r.setProperty("--marca-2", m.cor2);
    if (m.destaque) r.setProperty("--destaque", m.destaque);
    $$("[data-cfg]").forEach(function (el) {
      var v = el.dataset.cfg.split(".").reduce(function (o, k) { return o && o[k]; }, CFG);
      if (v) el.textContent = v;
    });
  })();

  /* ---------- tema claro/escuro ---------- */
  $("[data-tema]").addEventListener("click", function () {
    var t = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("vaar-tema", t); } catch (e) {}
  });

  /* ---------- formatação ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function brl(v) {
    if (v == null || isNaN(v)) return "—";
    var a = Math.abs(v), s = v < 0 ? "−" : "";
    if (a >= 1e9) return s + "R$ " + (a / 1e9).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " bi";
    if (a >= 1e6) return s + "R$ " + (a / 1e6).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " mi";
    if (a >= 1e3) return s + "R$ " + Math.round(a / 1e3).toLocaleString("pt-BR") + " mil";
    return s + "R$ " + Math.round(a).toLocaleString("pt-BR");
  }
  function reais(v) { return v == null ? "—" : "R$ " + Math.round(v).toLocaleString("pt-BR"); }
  function dec(v, n) { return Number(v).toLocaleString("pt-BR", { minimumFractionDigits: n, maximumFractionDigits: n }); }
  function int(v) { return Math.round(v).toLocaleString("pt-BR"); }
  function data(iso) { return iso ? iso.split("-").reverse().join("/") : "—"; }
  function norm(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function tipoRede(t) { return t === "e" ? "Rede estadual" : t === "d" ? "Rede distrital" : "Rede municipal"; }
  var UFN = { AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins" };
  var CONDS = [
    ["I", "Gestão escolar", "Seleção de gestores com critérios técnicos e consulta à comunidade"],
    ["II", "Participação no Saeb", "Presença mínima de 80% dos alunos nas provas do Saeb"],
    ["III", "Redução das desigualdades", "Diferenças de resultado por raça/cor e renda diminuindo"],
    ["IV", "ICMS Educação", "Lei do estado que repassa ICMS conforme resultados educacionais"],
    ["V", "Currículo alinhado à BNCC", "Documento curricular revisado, com a parte de Computação"]
  ];

  /* ---------- dados ---------- */
  function json(caminho) {
    var v = meta && meta.gerado_em ? "?v=" + meta.gerado_em : "?v=" + Date.now();
    return fetch(BASE + caminho + v).then(function (r) {
      if (!r.ok) throw new Error(caminho + " (" + r.status + ")");
      return r.json();
    });
  }
  function carregarUf(uf) {
    return porUf[uf] || (porUf[uf] = json("uf/" + uf + ".json").then(function (lista) {
      var m = {}; lista.forEach(function (r) { m[r.i] = r; }); m._lista = lista; return m;
    }));
  }

  var pronto = json("meta.json").then(function (m) {
    meta = m;
    $$("[data-meta]").forEach(function (el) { var v = meta[el.dataset.meta]; if (v != null) el.textContent = el.dataset.meta === "gerado_em" ? data(v) : v; });
    kpis(); rodape();
    return json("indice.json");
  }).then(function (d) {
    indice = d; chaves = indice.map(function (e) { return norm(e[1]); });
    iniciarRadar();
    abrirDoEndereco();
  }).catch(function (e) {
    $("#painel").innerHTML = '<div class="cartao vazio-painel"><b>Os dados do simulador não abriram.</b><br>Atualize a página e tente de novo.<br><small>' + esc(e.message) + "</small></div>";
  });

  var EMBUTIDO = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();

  function kpis() {
    var k = function (n, t) { var el = $('[data-kpi="' + n + '"]'); if (el) el.textContent = t; };
    k("benef", int(meta.redes.beneficiarias));
    k("total", brl(meta.total_vaar));
    k("fora", int(meta.redes.avaliadas - meta.redes.beneficiarias));
    var br = meta.comparacao && meta.comparacao.municipios && meta.comparacao.municipios.BR;
    k("permat", br && br.por_mat ? reais(br.por_mat) : "—");
  }
  function rodape() {
    var f = meta.fontes || {}, itens = Object.keys(f).map(function (k) { return f[k]; });
    itens.push({ nome: "Lei nº 14.113/2020 (Lei do Fundeb), art. 14", orgao: "Planalto", url: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/lei/l14113.htm" });
    $("[data-fontes]").innerHTML = itens.map(function (x) {
      return "<li>" + esc(x.orgao) + " · " + (x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.nome) + "</a>" : esc(x.nome)) + (x.publicado ? " (" + data(x.publicado) + ")" : "") + "</li>";
    }).join("");
    $("[data-nota]").innerHTML = "Os valores são uma projeção da Tendência. Aplicamos a fórmula de rateio definida pelo Inep (Nota Técnica nº 3/2026) às matrículas preliminares do Censo Escolar 2026, sobre um montante previsto de <b>" + brl(meta.total_vaar) +
      "</b> no PLOA " + esc(meta.exercicio) + ". Trabalhamos com margem de " + Math.round((meta.margem || 0.1) * 100) + "% para mais ou para menos. <b>O valor definitivo de cada rede sai em portaria do FNDE.</b>";
    $("[data-cta]").innerHTML = blocoContato(true);
  }
  function blocoContato(rodapeEstilo) {
    var c = CFG.contato || {}, b = [];
    if (c.whatsapp) b.push('<a class="btn btn--sm" target="_blank" rel="noopener" href="https://wa.me/' + esc(c.whatsapp) + '?text=' + encodeURIComponent("Olá! Quero conversar sobre o VAAR da minha rede" + (redeAtual ? " (" + redeAtual.n + "/" + redeAtual.uf + ")" : "") + ".") + '">WhatsApp</a>');
    if (c.email) b.push('<a class="btn btn--sm btn--sec" href="mailto:' + esc(c.email) + "?subject=" + encodeURIComponent("VAAR" + (redeAtual ? " — " + redeAtual.n + "/" + redeAtual.uf : "")) + '">E-mail</a>');
    if (c.site) b.push('<a class="btn btn--sm btn--sec" target="_blank" rel="noopener" href="' + esc(c.site) + '">Site</a>');
    if (rodapeEstilo) return "<h3>" + esc((CFG.marca || {}).nome || "") + "</h3><p>" + esc(c.chamada || "") + "</p>" + (b.length ? '<div class="cta-b">' + b.join("") + "</div>" : "");
    return '<div class="cta"><blockquote><span class="aspas" aria-hidden="true">&ldquo;</span>' + esc(c.chamada || "") + "</blockquote>" +
      (b.length ? '<div class="cta-b"><span>Fale com a ' + esc((CFG.marca || {}).nome || "equipe") + "</span>" + b.join("") + "</div>" : "") + "</div>";
  }

  /* ---------- busca ---------- */
  var q = $("#q"), selUf = $("#uf"), sug = $("#sug"), msg = $("[data-msg]"), achados = [], ativo = -1, escolhido = null;
  Object.keys(UFN).forEach(function (u) { selUf.insertAdjacentHTML("beforeend", '<option value="' + u + '">' + u + "</option>"); });

  function buscar() {
    var t = norm(q.value), uf = selUf.value; achados = [];
    if (!indice || (!t && !uf)) { fechar(); return; }
    var cod = t.replace(/ /g, "");
    if (/^\d{2,7}$/.test(cod) && /^\d+$/.test(cod)) {
      indice.forEach(function (e, i) { if (e[0] === cod) achados.push(i); });
    }
    if (!achados.length) {
      var ini = [], meio = [];
      for (var i = 0; i < indice.length; i++) {
        if (uf && indice[i][2] !== uf) continue;
        var k = chaves[i];
        if (!t || k.indexOf(t) === 0) ini.push(i);
        else if (k.indexOf(" " + t) > 0 || (t.length > 2 && k.indexOf(t) > 0)) meio.push(i);
      }
      var ord = function (a, b) { return (indice[a][3] === "e") - (indice[b][3] === "e") || chaves[a].localeCompare(chaves[b]); };
      achados = ini.sort(ord).concat(meio.sort(ord));
    }
    desenharSug();
  }
  function desenharSug() {
    var lista = achados.slice(0, 8); ativo = lista.length ? 0 : -1;
    sug.innerHTML = lista.length ? lista.map(function (i, k) {
      var e = indice[i];
      return '<li role="option" id="op' + k + '" data-i="' + i + '" aria-selected="' + (k === 0) + '"><span class="uf">' + e[2] + "</span><span>" + esc(e[1]) + '</span><span class="info">' + (e[3] !== "m" ? tipoRede(e[3]) : "IBGE " + e[0]) + "</span></li>";
    }).join("") + (achados.length > 8 ? '<li class="vazio" role="presentation">+ ' + (achados.length - 8) + " outras redes. Refine o nome ou filtre pela UF.</li>" : "")
      : '<li class="vazio" role="presentation">Não achamos essa rede. Revise o nome ou troque a UF.</li>';
    sug.hidden = false; q.setAttribute("aria-expanded", "true");
  }
  function fechar() { sug.hidden = true; q.setAttribute("aria-expanded", "false"); }
  function marcar(k) {
    var ops = $$("[role=option]", sug); if (!ops.length) return;
    ativo = (k + ops.length) % ops.length;
    ops.forEach(function (li, j) { li.setAttribute("aria-selected", j === ativo); });
    q.setAttribute("aria-activedescendant", "op" + ativo);
  }
  function escolher(i) {
    var e = indice[i]; escolhido = i; q.value = e[1] + " (" + e[2] + ")"; fechar(); msg.textContent = "";
    abrir(i, true);
  }
  q.addEventListener("input", function () { escolhido = null; buscar(); });
  selUf.addEventListener("change", function () { escolhido = null; if (q.value || selUf.value) { buscar(); q.focus(); } });
  q.addEventListener("keydown", function (ev) {
    if (sug.hidden) return;
    if (ev.key === "ArrowDown") { ev.preventDefault(); marcar(ativo + 1); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); marcar(ativo - 1); }
    else if (ev.key === "Escape") fechar();
  });
  sug.addEventListener("mousedown", function (ev) { var li = ev.target.closest("[data-i]"); if (li) { ev.preventDefault(); escolher(+li.dataset.i); } });
  document.addEventListener("click", function (ev) { if (!ev.target.closest("[data-busca]")) fechar(); });
  $("[data-busca]").addEventListener("submit", function (ev) {
    ev.preventDefault();
    pronto.then(function () {
      if (!sug.hidden && ativo >= 0) { var op = $$("[role=option]", sug)[ativo]; if (op) { escolher(+op.dataset.i); return; } }
      if (escolhido !== null) { escolher(escolhido); return; }
      buscar();
      if (achados.length === 1) escolher(achados[0]);
      else if (!q.value.trim() && !selUf.value) msg.textContent = "Escreva o nome da rede para começar.";
      else if (achados.length) msg.textContent = "Encontramos várias redes com esse nome. Selecione a sua na lista.";
      else msg.textContent = "Não achamos essa rede. Revise o nome ou troque a UF.";
    });
  });

  function abrirDoEndereco() {
    var mm = location.hash.match(/rede=(\d+)/); if (!mm) return;
    for (var i = 0; i < indice.length; i++) if (indice[i][0] === mm[1]) { q.value = indice[i][1] + " (" + indice[i][2] + ")"; abrir(i, false); return; }
  }
  window.addEventListener("hashchange", function () { if (indice) abrirDoEndereco(); });

  /* ---------- cálculo ---------- */
  function estadoBase(r) {
    var hab = r.s === "B" || r.s === "P";
    return {
      c: (r.c || "00000").split("").map(Number),
      ea: hab ? +!!r.ra : +!!r.ea, ep: hab ? +!!r.rp : +!!r.ep,
      pa: r.pa || 1, pp: r.pp || 1, mat: 0, total: meta.total_vaar / 1e9, anos: 4
    };
  }
  function calcular(r, st) {
    var esc_ = (st.total * 1e9) / meta.total_vaar, m = (r.m || 0) * (1 + st.mat / 100), PM = meta.por_mat_peso1;
    var hab = st.c.every(function (x) { return x === 1; });
    var a = hab && st.ea ? m * st.pa * PM.at * esc_ : 0;
    var p = hab && st.ep ? m * st.pp * PM.ap * esc_ : 0;
    return { hab: hab, a: a, p: p, t: a + p, m: m };
  }
  function teto(r) { return calcular(r, { c: [1, 1, 1, 1, 1], ea: 1, ep: 1, pa: 2, pp: 2, mat: 0, total: meta.total_vaar / 1e9 }).t; }
  function valParcela(r, qual, peso) { return (r.m || 0) * (peso == null ? (qual === "a" ? r.pa : r.pp) : peso) * meta.por_mat_peso1[qual === "a" ? "at" : "ap"]; }

  /* ---------- diagnóstico ---------- */
  function diagnostico(r) {
    var itens = [], hab = r.s === "B" || r.s === "H" || r.s === "P";
    var c = (r.c || "").split("");
    var bloqueado = calcular(r, Object.assign(estadoBase(r), { c: [1, 1, 1, 1, 1] })).t;
    c.forEach(function (x, k) {
      if (x === "0") itens.push({ nivel: "critico", tag: "Crítico", acao: "cond" + (k + 1),
        t: "Condicionalidade " + CONDS[k][0] + " em aberto · " + CONDS[k][1], d: CONDS[k][2] + ". Uma única pendência já tira a rede do VAAR.",
        v: bloqueado, vt: "bloqueados" });
    });
    if (hab) {
      if (!r.ra) itens.push({ nivel: "alto", tag: "Alto", acao: "atendimento", t: "Sem a Parcela Atendimento", d: "O indicador de atendimento não avançou o suficiente.", v: valParcela(r, "a"), vt: "por ano" });
      if (!r.rp) itens.push({ nivel: "alto", tag: "Alto", acao: "aprendizagem", t: "Sem a Parcela Aprendizagem", d: "O indicador de aprendizagem (com equidade) não avançou o suficiente.", v: valParcela(r, "p"), vt: "por ano" });
    } else if (r.s === "N") {
      if (r.ea) itens.push({ nivel: "ok", tag: "Ponto forte", t: "Atendimento em alta", d: "Esse valor fica garantido assim que a habilitação for regularizada." , v: valParcela(r, "a"), vt: "potencial" });
      if (r.ep) itens.push({ nivel: "ok", tag: "Ponto forte", t: "Aprendizagem em alta", d: "Esse valor fica garantido assim que a habilitação for regularizada.", v: valParcela(r, "p"), vt: "potencial" });
      if (!r.ea) itens.push({ nivel: "alto", tag: "Alto", acao: "atendimento", t: "Atendimento sem avanço", d: "Mesmo regularizando a habilitação, esta parte não viria.", v: valParcela(r, "a"), vt: "por ano" });
      if (!r.ep) itens.push({ nivel: "alto", tag: "Alto", acao: "aprendizagem", t: "Aprendizagem sem avanço", d: "Mesmo regularizando a habilitação, esta parte não viria.", v: valParcela(r, "p"), vt: "por ano" });
    }
    if (r.ra && r.pa < 2) itens.push({ nivel: "oport", tag: "Oportunidade", acao: "peso", t: "Peso " + dec(r.pa, 2) + " de 2 no Atendimento", d: "Cada avanço no indicador aumenta a fatia da rede no rateio.", v: valParcela(r, "a", 2) - valParcela(r, "a"), vt: "se chegar a 2" });
    if (r.rp && r.pp < 2) itens.push({ nivel: "oport", tag: "Oportunidade", acao: "peso", t: "Peso " + dec(r.pp, 2) + " de 2 na Aprendizagem", d: "Cada avanço no indicador aumenta a fatia da rede no rateio.", v: valParcela(r, "p", 2) - valParcela(r, "p"), vt: "se chegar a 2" });
    var h = r.h || {}, atual = r.vt ? r.vt[1] : 0;
    if (h["2026"] != null && atual < h["2026"]) itens.push({ nivel: atual ? "alto" : "critico", tag: atual ? "Alto" : "Crítico", t: "Valor menor que o de 2026", d: "Para 2026 estão previstos " + reais(h["2026"]) + "." + (meta.ano_anterior && meta.ano_anterior.redes ? " Em " + meta.exercicio + ", " + int(meta.redes.beneficiarias) + " redes repartem o recurso; no ano anterior eram " + int(meta.ano_anterior.redes) + "." : ""), v: atual - h["2026"], vt: "vs. 2026" });
    if (!itens.length) itens.push({ nivel: "ok", tag: "Ok", t: "Rede no limite máximo", d: "Habilitada, com as duas parcelas e peso 2 em ambas.", v: null });
    var ordem = { critico: 0, alto: 1, oport: 2, ok: 3 };
    return itens.sort(function (a, b) { return ordem[a.nivel] - ordem[b.nivel]; });
  }

  /* ---------- painel ---------- */
  function abrir(i, mudarEndereco) {
    var e = indice[i]; idxAtual = i;
    $("#painel").innerHTML = '<div class="cartao vazio-painel">Carregando…</div>';
    carregarUf(e[2]).then(function (m) {
      var r = m[e[0]];
      if (!r) throw new Error("Esta rede não está nos dados do estado.");
      redeAtual = r;
      if (mudarEndereco) { try { history.replaceState(null, "", "#rede=" + r.i); } catch (e) {} }
      desenhar(e, r);
      $("#painel").scrollIntoView({ behavior: "smooth", block: "start" });
    }).catch(function (err) { $("#painel").innerHTML = '<div class="cartao vazio-painel">' + esc(err.message) + "</div>"; });
  }

  function situacao(r) {
    var parc = r.ra && r.rp ? "e garantiu as duas parcelas." : r.ra ? "e garantiu a Parcela Atendimento." : r.rp ? "e garantiu a Parcela Aprendizagem." : "";
    switch (r.s) {
      case "B": return { cls: "ok", rot: "Habilitada", txt: "Todas as condicionalidades em dia " + parc };
      case "H": return { cls: "alerta", rot: "Habilitada, sem recurso", txt: "As condicionalidades estão em dia, mas nenhum dos dois indicadores avançou. Em " + meta.exercicio + " a rede fica sem VAAR." };
      case "N": return { cls: "nao", rot: "Não habilitada", txt: ((meta.justificativas || [])[r.j] || "Há condicionalidade em aberto") + "." };
      case "P": return { cls: "info", rot: "Em verificação", txt: "Os dados do FNDE e do Inep divergem para esta rede. Vale checar a situação no SIMEC." };
      default: return { cls: "info", rot: "Fora da avaliação", txt: "Esta localidade não consta entre as redes avaliadas para o VAAR." };
    }
  }

  function quadroCondicionalidades(r) {
    var flags = r.c || "00000", n = CONDS.filter(function (_, k) { return flags[k] === "1"; }).length;
    return '<div class="cond-cab"><span class="rot">Condicionalidades</span><strong>' + n + ' de 5 cumpridas</strong></div>' +
      '<div class="cond-faixa" role="img" aria-label="' + n + ' de 5 condicionalidades cumpridas">' +
        CONDS.map(function (_, k) { return '<span class="' + (flags[k] === "1" ? "ok" : "nao") + '"></span>'; }).join("") + "</div>" +
      '<ul class="cond-lista">' + CONDS.map(function (c, k) {
        var ok = flags[k] === "1";
        return '<li><span class="cond-num">' + c[0] + '</span><span>' + c[1] + '</span><b class="' + (ok ? "ok" : "nao") + '">' + (ok ? "Cumprida" : "Pendente") + "</b></li>";
      }).join("") + "</ul>";
  }

  function historico(r, simulado, direcao) {
    var h = r.h || {}, est = r.vt ? r.vt[1] : 0;
    var itens = [["2025", h["2025"], "", "pago"], ["2026", h["2026"], "", "previsto"], [String(meta.exercicio), est, "est", "projeção"]];
    if (simulado != null) itens.push(["Cenário", simulado, "sim sim--" + direcao, "simulado"]);
    var max = Math.max.apply(null, itens.map(function (x) { return x[1] || 0; })) || 1;
    return '<div class="hist" role="img" aria-label="Histórico do VAAR da rede">' + itens.map(function (x) {
      return '<div class="hist-col"><span class="hist-v">' + (x[1] ? brl(x[1]) : "—") + '</span><span class="hist-b ' + (x[1] ? x[2] : "") + '" style="height:' + (x[1] ? Math.max(2, x[1] / max * 73) : 0).toFixed(1) + '%"></span><span class="hist-r"><b>' + x[0] + "</b><br>" + x[3] + "</span></div>";
    }).join("") + "</div>";
  }

  function variacaoHistorica(r) {
    var anterior = (r.h || {})["2026"];
    if (anterior == null) return "";
    var diferenca = (r.vt ? r.vt[1] : 0) - anterior;
    var classe = diferenca > 0 ? "pos" : diferenca < 0 ? "neg" : "zero";
    var valor = diferenca ? (diferenca > 0 ? "+" : "−") + brl(Math.abs(diferenca)) : "Sem variação";
    return '<span class="hist-variacao hist-variacao--' + classe + '">' + valor + '<small>vs. 2026</small></span>';
  }

  function comparativo(r) {
    if (!r.pm) return "";
    var cmp = meta.comparacao || {}, grupo = r.t === "m" ? cmp.municipios || {} : cmp.estados || {};
    var uf = r.t === "m" ? grupo[r.uf] : null, br = grupo.BR;
    var linhas = [["Esta rede", r.pm, ""]];
    if (uf && uf.por_mat) linhas.push(["Municípios do " + r.uf + " (média)", uf.por_mat, "ref"]);
    if (br && br.por_mat) linhas.push([r.t === "m" ? "Municípios do país (média)" : "Redes estaduais (média)", br.por_mat, "ref"]);
    var max = Math.max.apply(null, linhas.map(function (l) { return l[1]; }));
    return '<div class="comp"><span class="rot">VAAR por aluno, comparado</span><div class="comp-itens">' + linhas.map(function (l) {
      return '<div class="comp-item"><div class="comp-l"><span>' + esc(l[0]) + "</span><b class=\"num\">" + reais(l[1]) + '</b></div><div class="comp-barra ' + l[2] + '"><span style="width:' + (l[1] / max * 100).toFixed(1) + '%"></span></div></div>';
    }).join("") + "</div></div>";
  }

  function desenhar(e, r) {
    var s = situacao(r);
    var cab = '<div class="so-print print-cab"><span><b>Diagnóstico VAAR ' + meta.exercicio + "</b><br>" + esc(r.n) + " · " + esc(UFN[r.uf] || r.uf) + "</span><span style=\"text-align:right\"><img class=\"print-logo\" src=\"assets/img/logo-tendencia-escura.png\" alt=\"Tendência Consultoria Educacional\"><br>" + new Date().toLocaleDateString("pt-BR") + "</span></div>";
    if (r.s === "X" || !r.m) {
      $("#painel").innerHTML = cab + '<section class="cartao"><div class="rede-cab"><div><span class="rede-tipo">' + tipoRede(r.t) + " · " + esc(UFN[r.uf] || r.uf) + "</span><h2>" + esc(r.n) + '</h2></div></div><p class="status-txt">' + esc(s.txt) + "</p></section>";
      return;
    }
    var valor;
    if (r.vt) valor = '<span class="rot">Previsão Tendência · VAAR ' + meta.exercicio + '</span><strong class="grande">' + brl(r.vt[0]) + " a " + brl(r.vt[2]) + '</strong><span class="mini">ponto médio ' + reais(r.vt[1]) + (r.pm ? " · " + reais(r.pm) + " por aluno" : "") + "</span>";
    else valor = '<span class="rot">VAAR ' + meta.exercicio + '</span><strong class="grande grande--zero">Sem VAAR em ' + meta.exercicio + "</strong>" + (r.vs ? '<span class="mini">' + (r.s === "H" ? "Se tivesse avançado nos dois indicadores: " : "Se estivesse habilitada, com as duas parcelas: ") + brl(r.vs[0]) + " a " + brl(r.vs[2]) + "</span>" : "");

    var dg = diagnostico(r), atual = r.vt ? r.vt[1] : 0, max = teto(r), mesa = Math.max(0, max - atual);

    var html = cab +
      '<section class="cartao" aria-labelledby="nome-rede">' +
        '<div class="rede-cab"><div><span class="rede-tipo">' + tipoRede(r.t) + " · " + esc(UFN[r.uf] || r.uf) + '</span><h2 id="nome-rede">' + esc(r.n) + '</h2><p class="rede-loc">Código IBGE ' + r.i + " · " + int(r.m) + " alunos (Censo Escolar 2026)</p></div>" +
        '<div class="rede-acoes"><button class="btn btn--sm" type="button" data-print>Gerar proposta (PDF)</button><button class="btn btn--sm btn--sec" type="button" data-share>Copiar link</button></div></div>' +
        '<div class="resumo">' +
          '<div class="resumo-destaque"><div><span class="status status--' + s.cls + '">' + s.rot + '</span><p class="status-txt">' + esc(s.txt) + '</p></div><div class="resumo-previsao">' + valor + "</div></div>" +
          '<div class="resumo-detalhes"><div class="resumo-conds">' + quadroCondicionalidades(r) + '</div><div class="resumo-hist"><div class="hist-cab"><span class="rot">VAAR da rede ano a ano</span>' + variacaoHistorica(r) + '</div><div data-hist>' + historico(r, null) + "</div></div></div>" +
          comparativo(r) +
        "</div>" +
      "</section>" +

      '<section class="cartao" aria-labelledby="t-diag"><div class="sec-cab"><div><span class="sec-n">1 · Diagnóstico</span><h2 id="t-diag">Onde o recurso está escapando</h2></div></div>' +
        (mesa > 1000 ? '<div class="mesa"><div class="mesa-v">' + brl(mesa) + '<small style="display:block;font-size:13px;font-weight:600">por ano</small></div><p><b>Potencial adicional por ano.</b> Diferença entre a previsão atual (' + brl(atual) + ") e o cenário máximo, com todas as condições cumpridas e peso 2 nas duas parcelas (" + brl(max) + "). Mantidas essas hipóteses, o adicional em quatro anos seria de " + brl(mesa * 4) + ".</p></div>" : "") +
        '<ul class="diag">' + dg.map(function (x) {
          return '<li class="' + x.nivel + '"><span class="faixa-n"></span><div><b><span class="tag ' + x.nivel + '">' + x.tag + "</span>" + esc(x.t) + "</b><small>" + esc(x.d) + "</small></div>" +
            '<div class="val">' + (x.v != null ? brl(x.v) + "<small>" + esc(x.vt || "") + "</small>" : "") + "</div></li>";
        }).join("") + "</ul>" +
        (r.j != null && meta.justificativas && meta.justificativas[r.j] ? '<p class="nota"><b>Justificativa oficial (FNDE):</b> ' + esc(meta.justificativas[r.j]) + "</p>" : "") +
      "</section>" +

      '<section class="cartao" aria-labelledby="t-sim"><div class="sec-cab"><div><span class="sec-n">2 · Simulador</span><h2 id="t-sim">E se…?</h2><p class="sec-sub">Teste mudanças na rede e acompanhe o efeito no recurso na hora.</p></div></div>' +
        '<div class="presets" role="group" aria-label="Cenários prontos">' +
            '<button type="button" data-preset="atual" aria-pressed="true">Situação atual</button>' +
            '<button type="button" data-preset="habilitar">Regularizar habilitação</button>' +
            '<button type="button" data-preset="duas">Entrar nas duas parcelas</button>' +
            '<button type="button" data-preset="meta">Meta Tendência (+0,2 de peso)</button>' +
            '<button type="button" data-preset="teto">Teto da rede</button>' +
        "</div>" +
        '<div class="sim"><div class="sim-ctrl">' +
          '<fieldset class="grupo"><legend>Habilitação</legend>' + CONDS.map(function (c, k) {
            return '<label class="chave"><input type="checkbox" data-c="' + k + '"><span><b>' + c[0] + " · " + c[1] + "</b><br><small>" + c[2] + "</small></span></label>";
          }).join("") + "</fieldset>" +
          '<fieldset class="grupo"><legend>Parcela Atendimento</legend>' +
            '<label class="chave"><input type="checkbox" data-ev="ea"><span><b>Evoluiu no indicador de atendimento</b></span></label>' +
            deslize("pa", "Peso no rateio", 1, 2, 0.01) + "</fieldset>" +
          '<fieldset class="grupo"><legend>Parcela Aprendizagem</legend>' +
            '<label class="chave"><input type="checkbox" data-ev="ep"><span><b>Evoluiu na aprendizagem com redução das desigualdades</b></span></label>' +
            deslize("pp", "Peso no rateio", 1, 2, 0.01) + "</fieldset>" +
          '<fieldset class="grupo"><legend>Contexto</legend>' +
            deslize("mat", "Variação das matrículas", -20, 20, 1) +
            deslize("total", "Total nacional do VAAR (R$ bi)", 6, 11, 0.1) +
            deslize("anos", "Horizonte da projeção (anos)", 1, 8, 1) + "</fieldset>" +
        "</div>" +
        '<aside class="res" aria-live="polite" data-res></aside></div>' +
        '<p class="nota">Como calculamos: cada parcela é o número de alunos × o peso da rede × um valor base por aluno (' + reais(meta.por_mat_peso1.at) + " no Atendimento e " + reais(meta.por_mat_peso1.ap) + " na Aprendizagem, para o montante de " + brl(meta.total_vaar) + "). O peso de fato vem do resultado do indicador apurado pelo Inep.</p>" +
      "</section>" +

      '<section class="cartao" aria-labelledby="t-prop"><div class="sec-cab"><div><span class="sec-n">3 · Proposta ' + esc((CFG.marca || {}).nome || "") + '</span><h2 id="t-prop">Plano para ampliar o VAAR da rede</h2><p class="sec-sub">Frentes de trabalho escolhidas a partir do diagnóstico, com o ganho anual que cada uma pode trazer.</p>' +
           "</div></div>" + ((CFG.pilares || []).length ? '<ul class="pilares">' + CFG.pilares.map(function (x) { return "<li><b>" + esc(x[0]) + "</b><span>" + esc(x[1]) + "</span></li>"; }).join("") + "</ul>" : "") +
        '<div class="acoes">' + acoesProposta(r, dg) + "</div>" + blocoContato(false) +
      "</section>";

    $("#painel").innerHTML = html;
    iniciarSimulador(r);
    $("[data-print]").addEventListener("click", function (ev) {
      if (EMBUTIDO) { ev.currentTarget.textContent = "PDF disponível no site publicado"; return; }
      window.print();
    });
    $("[data-share]").addEventListener("click", function (ev) {
      var url = location.href.split("#")[0] + "#rede=" + r.i, b = ev.currentTarget;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { b.textContent = "Link copiado!"; }, function () { b.textContent = url; });
      setTimeout(function () { b.textContent = "Copiar link"; }, 2200);
    });
  }

  function deslize(k, rot, min, max, passo) {
    return '<div class="deslize"><div class="deslize-t"><label for="d-' + k + '">' + rot + '</label><b data-dv="' + k + '"></b></div>' +
      '<input id="d-' + k + '" type="range" min="' + min + '" max="' + max + '" step="' + passo + '" data-d="' + k + '"></div>';
  }

  function acoesProposta(r, dg) {
    var A = CFG.acoes || {}, vistos = {}, out = [];
    var somaPeso = dg.filter(function (y) { return y.acao === "peso"; }).reduce(function (t, y) { return t + y.v; }, 0);
    dg.forEach(function (x) {
      if (!x.acao || vistos[x.acao] || !A[x.acao]) return;
      vistos[x.acao] = true;
      var g = x.acao.indexOf("cond") === 0 ? [brl(x.v), "por ano, liberados com a habilitação"]
        : x.acao === "peso" ? ["+" + brl(somaPeso), "por ano com peso 2 nas parcelas"]
        : ["+" + brl(x.v), "por ano com a parcela garantida"];
      out.push([A[x.acao], g, x.nivel]);
    });
    if (!vistos.aprendizagem && A.aprendizagem) out.push([A.aprendizagem, [null, r.rp ? "Mantém a parcela e prepara a subida do peso" : "Prepara a rede para avançar no indicador"], "base"]);
    return out.map(function (o) {
      var ac = o[0], g = o[1];
      return '<article class="acao acao--' + o[2] + '">' +
        (ac.frente ? '<span class="acao-frente">' + esc(ac.frente) + "</span>" : "") +
        "<h4>" + esc(ac.titulo) + "</h4><p>" + esc(ac.texto) + "</p>" +
        '<div class="acao-ganho">' + (g[0] ? "<b>" + esc(g[0]) + "</b>" : "") + "<span>" + esc(g[1]) + "</span></div></article>";
    }).join("");
  }

  /* ---------- simulador ---------- */
  function iniciarSimulador(r) {
    var base = estadoBase(r), st = JSON.parse(JSON.stringify(base)), v0 = calcular(r, base);
    var fmt = {
      pa: function (v) { return dec(v, 2) + " de 2"; }, pp: function (v) { return dec(v, 2) + " de 2"; },
      mat: function (v) { return (v > 0 ? "+" : "") + v + "% · " + int(r.m * (1 + v / 100)) + " matrículas"; },
      total: function (v) { return "R$ " + dec(v, 1) + " bi"; }, anos: function (v) { return v + (v > 1 ? " anos" : " ano"); }
    };
    function preset(nome) {
      st = JSON.parse(JSON.stringify(base));
      if (nome !== "atual") st.c = [1, 1, 1, 1, 1];
      if (nome === "duas" || nome === "meta" || nome === "teto") { st.ea = 1; st.ep = 1; }
      if (nome === "meta") { st.pa = Math.min(2, +(base.pa + 0.2).toFixed(2)); st.pp = Math.min(2, +(base.pp + 0.2).toFixed(2)); }
      if (nome === "teto") { st.pa = 2; st.pp = 2; }
      $$("[data-preset]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.preset === nome); });
      sincronizar(); atualizar();
    }
    function sincronizar() {
      $$("[data-c]").forEach(function (el) { var k = +el.dataset.c; el.checked = !!st.c[k]; el.closest(".chave").classList.toggle("mudou", st.c[k] !== base.c[k]); });
      $$("[data-ev]").forEach(function (el) { var k = el.dataset.ev; el.checked = !!st[k]; el.closest(".chave").classList.toggle("mudou", st[k] !== base[k]); });
      $$("[data-d]").forEach(function (el) { el.value = st[el.dataset.d]; });
    }
    function atualizar() {
      $$("[data-d]").forEach(function (el) { $('[data-dv="' + el.dataset.d + '"]').textContent = fmt[el.dataset.d](st[el.dataset.d]); });
      var v = calcular(r, st), d = v.t - v0.t, mg = meta.margem || 0.1;
      var cls = Math.abs(d) < 1 ? "zero" : d > 0 ? "pos" : "neg";
      $("[data-res]").innerHTML =
        '<span class="rot">Resultado do cenário (por ano)</span><div class="res-v">' + reais(v.t) + "</div>" +
        '<div class="res-f">entre ' + brl(v.t * (1 - mg)) + " a " + brl(v.t * (1 + mg)) + "</div>" +
        '<span class="res-d ' + cls + '">' + (cls === "zero" ? "sem mudança" : (d > 0 ? "+" : "−") + reais(Math.abs(d)).replace("R$ ", "R$ ") + " ao ano") + "</span>" +
        '<div class="res-parc">' +
          "<div><span>Habilitação</span><b>" + (v.hab ? "habilitada" : "não habilitada") + "</b></div>" +
          "<div><span>Parcela Atendimento</span><b>" + reais(v.a) + "</b></div>" +
          "<div><span>Parcela Aprendizagem</span><b>" + reais(v.p) + "</b></div>" +
          "<div><span>Por aluno</span><b>" + (v.m ? reais(v.t / v.m) : "—") + "</b></div>" +
        "</div>" +
        '<div class="res-horiz"><span class="rot">Em ' + fmt.anos(st.anos) + "</span><b>" + brl(v.t * st.anos) + "</b>" +
          (cls !== "zero" ? '<span style="font-size:13px;opacity:.85">' + (d > 0 ? "ganho" : "perda") + " somada de " + brl(Math.abs(d) * st.anos) + " frente ao cenário de hoje</span>" : "") + "</div>" +
        '<p class="res-aviso">Para simplificar, o montante nacional e as outras redes ficam como estão.</p>';
      $("[data-hist]").innerHTML = historico(r, cls === "zero" ? null : v.t, cls);
    }
    $$("[data-preset]").forEach(function (b) { b.addEventListener("click", function () { preset(b.dataset.preset); }); });
    var livre = function () { $$("[data-preset]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); }); };
    $$("[data-c]").forEach(function (el) { el.addEventListener("change", function () { st.c[+el.dataset.c] = el.checked ? 1 : 0; livre(); sincronizar(); atualizar(); }); });
    $$("[data-ev]").forEach(function (el) { el.addEventListener("change", function () { st[el.dataset.ev] = el.checked ? 1 : 0; livre(); sincronizar(); atualizar(); }); });
    $$("[data-d]").forEach(function (el) { el.addEventListener("input", function () { st[el.dataset.d] = +el.value; if (el.dataset.d !== "anos") livre(); atualizar(); }); });
    sincronizar(); atualizar();
  }

  /* ---------- abas ---------- */
  $$("[data-aba]").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("[data-aba]").forEach(function (x) { x.setAttribute("aria-selected", x === b); });
      $("#aba-rede").hidden = b.dataset.aba !== "rede";
      $("#aba-radar").hidden = b.dataset.aba !== "radar";
      if (b.dataset.aba === "radar") desenharRadar();
    });
  });

  /* ---------- radar de oportunidades ---------- */
  var radarIniciado = false, linhas = [], ordem = { k: "op", dir: -1 };
  var COLS = [
    ["n", "Rede", false], ["sit", "Situação", false], ["pend", "Pendência", false], ["m", "Matrículas", true],
    ["atual", "VAAR est.", true], ["fora", "Fora (habilitação/parcelas)", true], ["peso", "Ganho com peso", true], ["op", "Oportunidade/ano", true]
  ];
  function iniciarRadar() {
    if (CFG.mostrarRadar === false) return;
    $('[data-aba="radar"]').hidden = false;
    var s = $("#r-uf");
    Object.keys(UFN).forEach(function (u) { s.insertAdjacentHTML("beforeend", '<option value="' + u + '"' + (u === "CE" ? " selected" : "") + ">" + u + "</option>"); });
    ["#r-uf", "#r-sit", "#r-tipo", "#r-peso"].forEach(function (id) { $(id).addEventListener("change", desenharRadar); });
    $("#r-csv").addEventListener("click", exportarCsv);
    $("#r-tab thead").innerHTML = "<tr>" + COLS.map(function (c) { return '<th scope="col" data-k="' + c[0] + '" class="' + (c[2] ? "n" : "") + '">' + c[1] + "</th>"; }).join("") + "</tr>";
    $$("#r-tab th").forEach(function (th) { th.addEventListener("click", function () { var k = th.dataset.k; ordem.dir = ordem.k === k ? -ordem.dir : -1; ordem.k = k; tabela(); }); });
    $("#r-tab tbody").addEventListener("click", function (ev) {
      var tr = ev.target.closest("[data-i]"); if (!tr) return;
      var cod = tr.dataset.i;
      for (var i = 0; i < indice.length; i++) if (indice[i][0] === cod) { $('[data-aba="rede"]').click(); q.value = indice[i][1] + " (" + indice[i][2] + ")"; abrir(i, true); return; }
    });
    radarIniciado = true;
  }
  function rotSit(r) { return r.s === "B" ? (r.ra && r.rp ? "As duas parcelas" : "Só uma parcela") : r.s === "H" ? "Habilitada, sem recurso" : r.s === "N" ? "Não habilitada" : r.s === "P" ? "Em verificação" : "Fora da avaliação"; }
  function pendencia(r) {
    var p = [];
    (r.c || "").split("").forEach(function (x, k) { if (x === "0") p.push("Cond. " + CONDS[k][0]); });
    var hab = r.s === "B" || r.s === "H" || r.s === "P";
    if (hab ? !r.ra : !r.ea) p.push("Atendimento"); if (hab ? !r.rp : !r.ep) p.push("Aprendizagem");
    return p.join(", ") || "—";
  }
  function desenharRadar() {
    if (!radarIniciado || !meta) return;
    var uf = $("#r-uf").value, dp = +$("#r-peso").value, sit = $("#r-sit").value, tipo = $("#r-tipo").value;
    $("#r-tab tbody").innerHTML = '<tr><td colspan="8">Carregando…</td></tr>';
    carregarUf(uf).then(function (m) {
      linhas = m._lista.filter(function (r) {
        if (r.s === "X" || !r.m) return false;
        if (tipo && r.t !== tipo) return false;
        if (sit === "N" || sit === "H") return r.s === sit;
        if (sit === "B1") return r.s === "B" && !(r.ra && r.rp);
        if (sit === "B2") return r.s === "B" && r.ra && r.rp;
        return true;
      }).map(function (r) {
        var hab = r.s === "B" || r.s === "P", atual = r.vt ? r.vt[1] : 0, fora;
        if (hab || r.s === "H") fora = (r.ra ? 0 : valParcela(r, "a")) + (r.rp ? 0 : valParcela(r, "p"));
        else fora = (r.ea ? valParcela(r, "a") : 0) + (r.ep ? valParcela(r, "p") : 0); // não habilitada: o que já está "ganho" nos indicadores
        var peso = (r.ra ? valParcela(r, "a", Math.min(2, r.pa + dp)) - valParcela(r, "a") : 0) + (r.rp ? valParcela(r, "p", Math.min(2, r.pp + dp)) - valParcela(r, "p") : 0);
        return { i: r.i, n: r.n, sit: rotSit(r), pend: pendencia(r), m: r.m, atual: atual, fora: fora, peso: peso, op: fora + peso };
      });
      var soma = function (k) { return linhas.reduce(function (s, l) { return s + l[k]; }, 0); };
      $("#r-resumo").innerHTML =
        "<div><b>" + int(linhas.length) + "</b><span>redes listadas</span></div>" +
        "<div><b>" + brl(soma("atual")) + "</b><span>VAAR estimado somado</span></div>" +
        "<div><b>" + brl(soma("fora")) + "</b><span>fora por habilitação ou parcelas</span></div>" +
        "<div><b>" + brl(soma("op")) + "</b><span>oportunidade total por ano</span></div>";
      tabela();
    }).catch(function (e) { $("#r-tab tbody").innerHTML = '<tr><td colspan="8">' + esc(e.message) + "</td></tr>"; });
  }
  function tabela() {
    var k = ordem.k, d = ordem.dir;
    linhas.sort(function (a, b) { return typeof a[k] === "string" ? d * a[k].localeCompare(b[k]) * -1 : d * (a[k] - b[k]); });
    $$("#r-tab th").forEach(function (th) { th.setAttribute("aria-sort", th.dataset.k === k ? (d < 0 ? "descending" : "ascending") : "none"); });
    $("#r-tab tbody").innerHTML = linhas.length ? linhas.slice(0, 600).map(function (l) {
      return '<tr data-i="' + l.i + '" tabindex="0"><td><b>' + esc(l.n) + "</b></td><td>" + l.sit + "</td><td>" + esc(l.pend) + '</td><td class="n">' + int(l.m) + '</td><td class="n">' + (l.atual ? brl(l.atual) : "—") +
        '</td><td class="n">' + (l.fora ? brl(l.fora) : "—") + '</td><td class="n">' + (l.peso ? brl(l.peso) : "—") + '</td><td class="n forte">' + brl(l.op) + "</td></tr>";
    }).join("") : '<tr><td colspan="8">Nenhuma rede com esse filtro.</td></tr>';
  }
  function exportarCsv() {
    var cab = ["codigo_ibge", "rede", "situacao", "pendencia", "matriculas", "vaar_estimado", "fora_habilitacao_parcelas", "ganho_peso", "oportunidade_ano"];
    var f = function (v) { return typeof v === "number" ? String(Math.round(v)) : '"' + String(v).replace(/"/g, '""') + '"'; };
    var txt = "﻿" + cab.join(";") + "\n" + linhas.map(function (l) { return [l.i, l.n, l.sit, l.pend, l.m, l.atual, l.fora, l.peso, l.op].map(f).join(";"); }).join("\n");
    if (EMBUTIDO) {
      var b = $("#r-csv");
      (navigator.clipboard ? navigator.clipboard.writeText(txt.slice(1)) : Promise.reject()).then(function () { b.textContent = "CSV copiado!"; }, function () { b.textContent = "Exportação só no site publicado"; });
      setTimeout(function () { b.textContent = "Exportar CSV"; }, 2500);
      return;
    }
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" }));
    a.download = "radar_vaar_" + $("#r-uf").value + ".csv"; document.body.appendChild(a); a.click(); a.remove();
  }
})();
