/* ==========================================================================
 * re1999-builds 渲染逻辑（一般不用改这个文件）
 * 数据全在 data.js；这里负责把页面画出来。
 * ========================================================================== */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  let DATA = window.RE1999_DATA || { meta: {}, characters: [] };
  let filter = { afflatus: null, role: null, rarity: null, version: null };
  let currentId = null;

  // ---------- 工具 ----------
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function affInfo(key) {
    return (DATA.meta.afflatus || []).find((a) => a.key === key) || null;
  }

  function isEmpty(v) { return v == null || v === ""; }

  const STAT_DEFS = [
    ["hp", "生命"], ["atk", "攻击"], ["realDef", "现实防御"],
    ["mindDef", "精神防御"], ["critTech", "暴击技巧"],
  ];

  function statsTableOf(c) {
    return c && Array.isArray(c.statsByInsight) && c.statsByInsight.length ? c.statsByInsight : null;
  }

  function maxLevelOf(entry) {
    let max = Number(entry && entry.maxLevel) || 0;
    if (!max && entry && entry.stats) {
      for (const [key] of STAT_DEFS) {
        const arr = entry.stats[key];
        if (Array.isArray(arr)) max = Math.max(max, arr.length);
      }
    }
    return Math.max(1, max);
  }

  function statValueAt(entry, key, level) {
    if (!entry || !entry.stats) return null;
    const arr = entry.stats[key];
    if (!Array.isArray(arr)) return null;
    const v = arr[level - 1];
    return v == null ? null : v;
  }

  function statsValuesAt(entry, level) {
    const values = {};
    for (const [key] of STAT_DEFS) values[key] = statValueAt(entry, key, level);
    return values;
  }

  function statsGridHtml(values) {
    let html = '<div class="stats-grid">';
    for (const [key, label] of STAT_DEFS) {
      const v = values ? values[key] : null;
      const empty = isEmpty(v);
      html += '<div class="stat-box"><div class="k">' + label +
        '</div><div class="v' + (empty ? " empty" : "") + '" data-stat-value="' + key + '">' +
        (empty ? "待补" : esc(v)) + "</div></div>";
    }
    html += "</div>";
    return html;
  }

  function statsControlsHtml(table, index) {
    const entry = table[index] || table[0] || {};
    const level = maxLevelOf(entry);
    let tabs = "";
    for (let i = 0; i < table.length; i++) {
      const item = table[i] || {};
      const label = item.label || ("洞悉" + i);
      const on = i === index;
      tabs += '<button type="button" class="chip insight-tab' + (on ? " active" : "") +
        '" data-insight="' + i + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(label) + "</button>";
    }
    return '<div class="stat-controls">' +
      '<div class="stat-control-row">' +
        '<span class="stat-control-label">洞悉</span>' +
        '<div class="insight-tabs" role="group" aria-label="洞悉">' + tabs + "</div>" +
      "</div>" +
      '<div class="stat-control-row">' +
        '<label class="stat-control-label" for="stat-level">等级</label>' +
        '<input id="stat-level" class="stat-level" type="range" min="1" max="' + level + '" step="1" value="' + level + '" data-stat-level aria-label="等级" aria-valuetext="' + level + '级" />' +
        '<output class="stat-level-readout" for="stat-level" data-stat-readout>' + level + "级</output>" +
      "</div>" +
    "</div>";
  }

  function paintStatsPreview(c, preview) {
    const table = statsTableOf(c);
    if (!table) return;
    const active = preview.querySelector(".insight-tab.active");
    const index = active ? Number(active.dataset.insight) : table.length - 1;
    const entry = table[index] || table[table.length - 1];
    const input = preview.querySelector("[data-stat-level]");
    const level = Math.max(1, Number(input && input.value) || 1);
    const readout = preview.querySelector("[data-stat-readout]");
    if (readout) readout.textContent = level + "级";
    if (input) input.setAttribute("aria-valuetext", level + "级");
    for (const [key] of STAT_DEFS) {
      const node = preview.querySelector('[data-stat-value="' + key + '"]');
      if (!node) continue;
      const v = statValueAt(entry, key, level);
      const empty = isEmpty(v);
      node.textContent = empty ? "待补" : String(v);
      node.classList.toggle("empty", empty);
    }
  }

  function selectInsight(c, preview, index) {
    const table = statsTableOf(c);
    if (!table || !table[index]) return;
    const entry = table[index];
    const max = maxLevelOf(entry);
    const input = preview.querySelector("[data-stat-level]");
    if (input) {
      input.max = String(max);
      let level = Number(input.value) || 1;
      if (level > max) level = max;
      if (level < 1) level = 1;
      input.value = String(level);
    }
    preview.querySelectorAll(".insight-tab").forEach((tab) => {
      const on = Number(tab.getAttribute("data-insight")) === index;
      tab.classList.toggle("active", on);
      tab.setAttribute("aria-pressed", on ? "true" : "false");
    });
    paintStatsPreview(c, preview);
  }

  function currentCharacter() {
    return (DATA.characters || []).find((x) => x.id === currentId) || null;
  }

  function handleDetailClick(e) {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const c = currentCharacter();
    if (!c) return;
    const artBtn = target.closest(".art-btn");
    if (artBtn) {
      const key = artBtn.getAttribute("data-art");
      const src = key ? c[key] : "";
      const box = artBtn.closest(".detail-portrait");
      if (src && box) {
        const img = box.querySelector("img");
        if (img) img.src = src;
        box.querySelectorAll(".art-btn").forEach((btn) => {
          const on = btn === artBtn;
          btn.classList.toggle("active", on);
          btn.setAttribute("aria-pressed", on ? "true" : "false");
        });
      }
      return;
    }
    const insightBtn = target.closest(".insight-tab");
    if (insightBtn) {
      const preview = insightBtn.closest("[data-stats-preview]");
      if (preview) selectInsight(c, preview, Number(insightBtn.getAttribute("data-insight")));
    }
  }

  function handleDetailInput(e) {
    const target = e.target;
    if (!(target instanceof Element) || !target.matches("[data-stat-level]")) return;
    const c = currentCharacter();
    const preview = target.closest("[data-stats-preview]");
    if (c && preview) paintStatsPreview(c, preview);
  }

  // ---------- 渲染工具栏（筛选，每类一行） ----------
  function renderToolbar() {
    const m = DATA.meta || {};
    const groups = [
      { label: "灵感", key: "afflatus", values: (m.afflatus || []).map((a) => a.key), colored: true },
      { label: "星级", key: "rarity", values: m.rarities || [] },
      { label: "版本", key: "version", values: m.versions || [] },
      { label: "角色定位", key: "role", values: m.roles || [] },
    ];
    let html = "";
    for (const g of groups) {
      html += '<div class="filter-row">';
      html += '<span class="filter-label">' + esc(g.label) + "</span>";
      html += '<button class="chip' + (!filter[g.key] ? " active" : "") + '" data-group="' + g.key + '" data-value="">全部</button>';
      for (const v of g.values) {
        if (isEmpty(v)) continue;
        const active = filter[g.key] === v;
        const cls = "chip" + (g.colored ? " aff-" + esc(v) : "") + (active ? " active" : "");
        html += '<button class="' + cls + '" data-group="' + g.key + '" data-value="' + esc(v) + '">' + esc(v) + "</button>";
      }
      html += "</div>";
    }
    $("toolbar").innerHTML = html;
    $("toolbar").querySelectorAll(".chip").forEach((c) => {
      c.addEventListener("click", () => {
        const group = c.dataset.group;
        const value = c.dataset.value;
        filter[group] = value ? (filter[group] === value ? null : value) : null;
        renderToolbar();
        renderList();
      });
    });
  }

  // ---------- 渲染角色列表 ----------
  function renderList() {
    const list = (DATA.characters || []).filter((c) => {
      if (filter.afflatus && c.afflatus !== filter.afflatus) return false;
      if (filter.role && c.role !== filter.role) return false;
      if (filter.rarity && c.rarity !== filter.rarity) return false;
      if (filter.version && c.version !== filter.version) return false;
      return true;
    });

    $("empty-hint").classList.toggle("hidden", list.length > 0);

    const grid = $("char-grid");
    grid.innerHTML = "";
    for (const c of list) {
      const card = document.createElement("div");
      card.className = "char-card";
      card.innerHTML =
        '<div class="char-avatar">' + ((c.avatar || c.portrait) ? '<img src="' + esc(c.avatar || c.portrait) + '" alt="" loading="lazy" />' : esc(c.afflatus || "?")) + "</div>" +
        '<div class="char-name">' + esc(c.name || c.id || "未命名") + "</div>" +
        '<div class="char-tags">' +
          (c.rarity ? '<span class="badge rarity">' + esc(c.rarity) + "</span>" : "") +
          (c.afflatus ? '<span class="badge aff-' + esc(c.afflatus) + '">' + esc(c.afflatus) + "</span>" : "") +
          (c.role ? '<span class="badge">' + esc(c.role) + "</span>" : "") +
        "</div>";
      card.addEventListener("click", () => showDetail(c.id));
      grid.appendChild(card);
    }
  }

  // ---------- 详情 ----------
  function showDetail(id) {
    currentId = id;
    const c = (DATA.characters || []).find((x) => x.id === id);
    if (!c) return;

    $("view-list").classList.add("hidden");
    $("view-detail").classList.remove("hidden");
    $("btn-back").classList.remove("hidden");

    const aff = affInfo(c.afflatus);
    const counterLine = aff
      ? "克制「" + esc(aff.strongAgainst) + "」 · 被「" + esc(aff.weakAgainst) + "」克制"
      : "";

    // 头部
    let head =
      '<div class="detail-head">' +
        '<div class="detail-portrait">' +
          ((c.portrait || c.avatar) ? '<img src="' + esc(c.portrait || c.avatar) + '" alt="" />' : esc(c.afflatus || "?")) +
          ((c.portrait && c.chibi) ?
            '<div class="art-switch" role="group" aria-label="展示图">' +
              '<button type="button" class="art-btn active" data-art="portrait" aria-pressed="true">立绘</button>' +
              '<button type="button" class="art-btn" data-art="chibi" aria-pressed="false">小人</button>' +
            "</div>" : "") +
        "</div>" +
        '<div class="detail-title">' +
          "<h2>" + esc(c.name || c.id || "未命名") + "</h2>" +
          '<div class="detail-meta">' +
            (c.rarity ? '<span class="badge rarity">' + esc(c.rarity) + "</span>" : "") +
            (c.afflatus ? '<span class="badge aff-' + esc(c.afflatus) + '">' + esc(c.afflatus) + "</span>" : "") +
            (c.role ? '<span class="badge">' + esc(c.role) + "</span>" : "") +
            (c.damageType ? '<span class="badge">' + esc(c.damageType) + "</span>" : "") +
            (c.version ? '<span class="badge">v' + esc(c.version) + "</span>" : "") +
          "</div>" +
          (counterLine ? '<div class="detail-desc">' + counterLine + "</div>" : "") +
          (c.description ? '<div class="detail-desc">' + esc(c.description) + "</div>" : "") +
        "</div>" +
      "</div>";

    // 属性面板：有等级表时按洞悉/等级实时取五维，没有时回退旧静态 stats
    const statsTable = statsTableOf(c);
    let statsHtml;
    if (statsTable) {
      const initialIndex = statsTable.length - 1;
      const initialEntry = statsTable[initialIndex];
      const initialLevel = maxLevelOf(initialEntry);
      statsHtml = '<div class="stat-preview" data-stats-preview>' +
        statsControlsHtml(statsTable, initialIndex) +
        statsGridHtml(statsValuesAt(initialEntry, initialLevel)) +
        "</div>";
    } else {
      statsHtml = statsGridHtml(c.stats || {});
    }

    // 心相
    const psychubes = c.psychubes || [];
    let psyHtml = psychubes.length
      ? '<div class="psy-list">' + psychubes.map((p) =>
          '<div class="psy-row">' +
            '<span class="priority ' + esc(p.priority || "C") + '">' + esc(p.priority || "C") + "</span>" +
            (p.icon ? '<span class="psy-icon"><img src="' + esc(p.icon) + '" alt="" loading="lazy" /></span>' : "") +
            '<span class="psy-name">' + esc(p.name || "未命名心相") + "</span>" +
            '<span class="psy-reason">' + esc(p.reason || "") + "</span>" +
          "</div>").join("") + "</div>"
      : '<div class="guide-box"><div class="v empty">待补</div></div>';

    // 配队
    const teams = c.teams || [];
    let teamHtml = teams.length
      ? '<div class="team-list">' + teams.map((t) =>
          '<div class="team-card">' +
            '<div class="team-head"><span class="team-name">' + esc(t.name || "未命名配队") + "</span>" +
            (t.scenario ? '<span class="team-scenario">' + esc(t.scenario) + "</span>" : "") + "</div>" +
            '<div class="team-members">' + (t.members || []).map((m) => '<span class="member">' + esc(m) + "</span>").join("") + "</div>" +
            (t.note ? '<div class="team-note">' + esc(t.note) + "</div>" : "") +
          "</div>").join("") + "</div>"
      : '<div class="guide-box"><div class="v empty">待补</div></div>';

    // 养成
    const g = c.guide || {};
    const guideHtml =
      '<div class="guide-grid">' +
        '<div class="guide-box"><div class="k">洞悉</div><div class="v' + (isEmpty(g.insight) ? " empty" : "") + '">' + (isEmpty(g.insight) ? "待补" : esc(g.insight)) + "</div></div>" +
        '<div class="guide-box"><div class="k">共鸣</div><div class="v' + (isEmpty(g.resonance) ? " empty" : "") + '">' + (isEmpty(g.resonance) ? "待补" : esc(g.resonance)) + "</div></div>" +
        '<div class="guide-box"><div class="k">塑造</div><div class="v' + (isEmpty(g.portray) ? " empty" : "") + '">' + (isEmpty(g.portray) ? "待补" : esc(g.portray)) + "</div></div>" +
      "</div>";

    $("view-detail").innerHTML =
      '<div class="detail">' + head +
      '<div class="panel"><h3>属性面板</h3>' + statsHtml + "</div>" +
      '<div class="panel"><h3>推荐心相</h3>' + psyHtml + "</div>" +
      '<div class="panel"><h3>推荐配队</h3>' + teamHtml + "</div>" +
      '<div class="panel"><h3>养成建议</h3>' + guideHtml + "</div>" +
      "</div>";

    window.scrollTo({ top: 0 });
  }

  function showList() {
    currentId = null;
    $("view-detail").classList.add("hidden");
    $("view-list").classList.remove("hidden");
    $("btn-back").classList.add("hidden");
  }

  // build:editor-only:start
  // ---------- 编辑模式 ----------
  function openEditor() {
    $("editor-json").value = JSON.stringify(DATA, null, 2);
    $("editor-error").classList.add("hidden");
    $("editor-error").textContent = "";
    $("editor-mask").classList.remove("hidden");
  }
  function closeEditor() { $("editor-mask").classList.add("hidden"); }

  function applyEditor() {
    try {
      const parsed = JSON.parse($("editor-json").value);
      if (!parsed || typeof parsed !== "object") throw new Error("数据必须是对象");
      DATA = parsed;
      if (!DATA.meta) DATA.meta = {};
      if (!DATA.characters) DATA.characters = [];
      $("editor-error").classList.add("hidden");
      closeEditor();
      renderToolbar();
      renderList();
      showList();
    } catch (err) {
      $("editor-error").textContent = "解析失败：" + err.message;
      $("editor-error").classList.remove("hidden");
    }
  }

  function exportData() {
    const text = "window.RE1999_DATA = " + JSON.stringify(DATA, null, 2) + ";\n";
    const blob = new Blob([text], { type: "text/javascript;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "data.js";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        let txt = reader.result;
        // 允许直接贴 data.js（提取 window.RE1999_DATA = ... 里的对象）或纯 JSON
        const m = txt.match(/window\.RE1999_DATA\s*=\s*([\s\S]*?);?\s*$/);
        if (m) txt = m[1];
        const parsed = JSON.parse(txt);
        if (!parsed || typeof parsed !== "object") throw new Error("数据必须是对象");
        DATA = parsed;
        if (!DATA.meta) DATA.meta = {};
        if (!DATA.characters) DATA.characters = [];
        $("editor-json").value = JSON.stringify(DATA, null, 2);
        $("editor-error").classList.add("hidden");
        renderToolbar();
        renderList();
        showList();
      } catch (err) {
        $("editor-error").textContent = "导入失败：" + err.message;
        $("editor-error").classList.remove("hidden");
      }
    };
    reader.readAsText(file);
  }
  // build:editor-only:end

  // ---------- 事件绑定 ----------
  function bind() {
    // build:editor-only:start
    $("btn-edit").addEventListener("click", openEditor);
    // build:editor-only:end
    $("btn-back").addEventListener("click", showList);
    // build:editor-only:start
    $("editor-close").addEventListener("click", closeEditor);
    $("editor-cancel").addEventListener("click", closeEditor);
    $("editor-apply").addEventListener("click", applyEditor);
    $("editor-export").addEventListener("click", exportData);
    $("editor-import").addEventListener("click", () => $("editor-file").click());
    $("editor-file").addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) importData(e.target.files[0]);
      e.target.value = "";
    });
    $("editor-mask").addEventListener("click", (e) => {
      if (e.target === $("editor-mask")) closeEditor();
    });
    // build:editor-only:end
    $("view-detail").addEventListener("click", handleDetailClick);
    $("view-detail").addEventListener("input", handleDetailInput);
  }

  // ---------- 启动 ----------
  renderToolbar();
  renderList();
  bind();
})();
