(function () {
  "use strict";

  const RATES_KEY = "tradieBlockCalcProRatesV3";
  const JOBS_KEY = "tradieBlockCalcProJobsV3";
  const AUTOSAVE_KEY = "tradieBlockCalcProAutosaveV3";

  const STARTER_RATES = {
    tb_marginPct: 25,
    tb_frontLoadPct: 6,
    tb_setupCost: 450,
    tb_minJob: 3500,

    tb_rate_wall: 350,
    tb_rate_retaining: 520,
    tb_rate_nib: 280,
    tb_rate_column: 950,
    tb_rate_columnFooting: 300,

    tb_rate_footing: 240,
    tb_rate_drain: 95,
    tb_rate_render: 88,

    tb_rate_capFlat: 70,
    tb_rate_capRendered: 180,
    tb_rate_capColumn: 80,

    tb_rate_letterbox: 1200,

    tb_rate_infill_colorbond: 320,
    tb_rate_infill_slat: 680,
    tb_rate_infill_timber: 190,
    tb_rate_infill_pool: 250,
    tb_rate_infill_glass: 480,

    tb_wastePctGeneral: 5,
  };

  const ACCESS_MULT = {
    easy: 1,
    limited: 1.12,
    nomachine: 1.25,
  };

  const GROUND_MULT = {
    standard: 1,
    roots: 1.06,
    rock: 1.15,
    unsure: 1.04,
  };

  const SIDES_MULT = {
    2: 1.03,
    3: 1.06,
    4: 1.08,
  };

  const COLUMN_SPACING = 2.4;
  const COLUMN_WIDTH = 0.2;
  const SOLID_HEIGHT = 2.0;

  const BLOCKS_PER_M2 = 12.5;
  const COREFILL_PER_M2 = 0.06;
  const STEEL_PER_M2 = 1.2;

  const STRIP_FOOTING_WIDTH = 0.45;
  const STRIP_FOOTING_DEPTH = 0.45;

  const GRAVEL_PER_M = 0.12;
  const FABRIC_EXTRA_PER_M = 0.3;
  const AGI_PER_M = 1;

  const DEFAULT_NEW_JOB = {
    tb_jobName: "",
    tb_site: "",
    tb_type: "columns",
    tb_position: "front",
    tb_sides: "2",
    tb_access: "easy",
    tb_ground: "standard",
    tb_gstMode: "incl",
    tb_corners: "0",

    tb_wallLength: "10",
    tb_totalLength: "10",
    tb_wallHeight: "1.2",
    tb_baseHeight: "400",
    tb_infillType: "colorbond",
    tb_infillHeight: "1200",

    tb_footing: "yes",
    tb_render: "none",
    tb_capType: "flat",

    tb_retainingInfill: false,
    tb_solidSection: false,
    tb_columnCaps: true,
    tb_solidLength: "3",
    tb_renderSolid: "none",
    tb_letterbox: false,

    tb_notes: "",
  };

  function $(id) {
    return document.getElementById(id);
  }

  function num(v, fallback = 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function ceil(v) {
    return Math.ceil(num(v));
  }

  function money(v) {
    return "$" + Math.round(num(v)).toLocaleString("en-AU");
  }

  function fmt1(v) {
    return num(v).toFixed(1);
  }

  function fmt2(v) {
    return num(v).toFixed(2);
  }

  function txt(selectEl) {
    if (!selectEl || !selectEl.options || selectEl.selectedIndex < 0) return "";
    return selectEl.options[selectEl.selectedIndex].text || "";
  }

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, function (m) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[m];
    });
  }

  function flash(node, msg) {
    if (!node) return;
    node.textContent = msg || "";
    window.setTimeout(function () {
      if (node.textContent === msg) node.textContent = "";
    }, 1800);
  }

  const el = {
    saveRates: $("tb_saveRates"),
    resetRates: $("tb_resetRates"),
    saveStatus: $("tb_saveStatus"),

    saveJob: $("tb_saveJob"),
    newJob: $("tb_newJob"),
    jobStatus: $("tb_jobStatus"),
    jobsList: $("tb_jobsList"),

    copyQuote: $("tb_copyQuote"),
    copyMaterials: $("tb_copyMaterials"),
    exportPdf: $("tb_exportPdf"),
    copyStatus: $("tb_copyStatus"),

    marginPct: $("tb_marginPct"),
    frontLoadPct: $("tb_frontLoadPct"),
    setupCost: $("tb_setupCost"),
    minJob: $("tb_minJob"),

    rate_wall: $("tb_rate_wall"),
    rate_retaining: $("tb_rate_retaining"),
    rate_nib: $("tb_rate_nib"),
    rate_column: $("tb_rate_column"),
    rate_columnFooting: $("tb_rate_columnFooting"),

    rate_footing: $("tb_rate_footing"),
    rate_drain: $("tb_rate_drain"),
    rate_render: $("tb_rate_render"),

    rate_capFlat: $("tb_rate_capFlat"),
    rate_capRendered: $("tb_rate_capRendered"),
    rate_capColumn: $("tb_rate_capColumn"),

    rate_letterbox: $("tb_rate_letterbox"),

    rate_infill_colorbond: $("tb_rate_infill_colorbond"),
    rate_infill_slat: $("tb_rate_infill_slat"),
    rate_infill_timber: $("tb_rate_infill_timber"),
    rate_infill_pool: $("tb_rate_infill_pool"),
    rate_infill_glass: $("tb_rate_infill_glass"),

    wastePctGeneral: $("tb_wastePctGeneral"),

    jobName: $("tb_jobName"),
    site: $("tb_site"),
    type: $("tb_type"),
    position: $("tb_position"),
    sidesWrap: $("tb_sidesWrap"),
    sides: $("tb_sides"),

    access: $("tb_access"),
    ground: $("tb_ground"),
    gstMode: $("tb_gstMode"),
    corners: $("tb_corners"),

    wallHeight: $("tb_wallHeight"),
    wallLength: $("tb_wallLength"),
    footing: $("tb_footing"),
    render: $("tb_render"),
    capType: $("tb_capType"),

    totalLength: $("tb_totalLength"),
    baseHeight: $("tb_baseHeight"),
    infillType: $("tb_infillType"),
    infillHeight: $("tb_infillHeight"),

    retainingInfill: $("tb_retainingInfill"),
    solidSection: $("tb_solidSection"),
    columnCaps: $("tb_columnCaps"),
    solidLength: $("tb_solidLength"),
    renderSolid: $("tb_renderSolid"),
    letterbox: $("tb_letterbox"),

    notes: $("tb_notes"),

    wallHeightWrap: $("tb_wallHeightWrap"),
    wallLengthWrap: $("tb_wallLengthWrap"),
    totalLengthWrap: $("tb_totalLengthWrap"),
    baseHeightWrap: $("tb_baseHeightWrap"),
    infillTypeWrap: $("tb_infillTypeWrap"),
    infillHeightWrap: $("tb_infillHeightWrap"),
    columnsExtrasWrap: $("tb_columnsExtrasWrap"),
    solidLengthWrap: $("tb_solidLengthWrap"),
    renderSolidWrap: $("tb_renderSolidWrap"),
    letterboxWrap: $("tb_letterboxWrap"),

    sellOut: $("tb_sellOut"),
    costOut: $("tb_costOut"),
    profitOut: $("tb_profitOut"),
    incLabel: $("tb_incLabel"),
    sizeOut: $("tb_sizeOut"),

    wallOut: $("tb_wallOut"),
    columnsOut: $("tb_columnsOut"),
    infillOut: $("tb_infillOut"),
    footingOut: $("tb_footingOut"),
    drainOut: $("tb_drainOut"),
    extrasOut: $("tb_extrasOut"),
    setupOut: $("tb_setupOut"),
    cornerOut: $("tb_cornerOut"),
    adjustOut: $("tb_adjustOut"),
    perMOut: $("tb_perMOut"),
    marginOut: $("tb_marginOut"),

    warnBox: $("tb_warnBox"),
    materialsBox: $("tb_materialsBox"),
    quoteText: $("tb_quoteText"),
  };

  function displayValue(valueInclGst) {
    return el.gstMode.value === "incl" ? valueInclGst : valueInclGst / 1.1;
  }

  function rateIds() {
    return Object.keys(STARTER_RATES);
  }

  function getRatePayload() {
    const payload = {};
    rateIds().forEach(function (id) {
      const node = $(id);
      if (node) payload[id] = num(node.value, STARTER_RATES[id]);
    });
    return payload;
  }

  function loadRates() {
    let payload = { ...STARTER_RATES };
    try {
      const raw = localStorage.getItem(RATES_KEY);
      if (raw) payload = { ...payload, ...JSON.parse(raw) };
    } catch (_) {}
    rateIds().forEach(function (id) {
      const node = $(id);
      if (node) node.value = payload[id];
    });
  }

  function saveRates() {
    localStorage.setItem(RATES_KEY, JSON.stringify(getRatePayload()));
  }

  function resetRates() {
    rateIds().forEach(function (id) {
      const node = $(id);
      if (node) node.value = STARTER_RATES[id];
    });
    saveRates();
    render();
  }

  function getFormData() {
    const data = {};
    Object.keys(el).forEach(function (key) {
      const node = el[key];
      if (!node || !node.id) return;
      if (node.type === "checkbox") data[node.id] = !!node.checked;
      else if ("value" in node) data[node.id] = node.value;
    });
    return data;
  }

  function setFormData(data) {
    Object.keys(data || {}).forEach(function (id) {
      const node = $(id);
      if (!node) return;
      if (node.type === "checkbox") node.checked = !!data[id];
      else node.value = data[id];
    });
    updateVisibility();
    render();
  }

  function autosave() {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(getFormData()));
  }

  function restoreAutosave() {
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      setFormData(data);
    } catch (_) {}
  }

  function getSavedJobs() {
    try {
      return JSON.parse(localStorage.getItem(JOBS_KEY) || "[]");
    } catch (_) {
      return [];
    }
  }

  function setSavedJobs(jobs) {
    localStorage.setItem(JOBS_KEY, JSON.stringify(jobs));
  }

  function saveCurrentJob() {
    const jobs = getSavedJobs();
    const title = (el.jobName.value || "Untitled job").trim();
    const job = {
      id: String(Date.now()),
      title: title,
      site: (el.site.value || "").trim(),
      updated: new Date().toISOString(),
      type: txt(el.type),
      data: getFormData(),
    };
    jobs.unshift(job);
    setSavedJobs(jobs.slice(0, 100));
    renderJobs();
  }

  function loadJob(id) {
    const job = getSavedJobs().find(function (j) {
      return j.id === id;
    });
    if (!job) return;
    setFormData(job.data);
    flash(el.jobStatus, "Job loaded.");
  }

  function deleteJob(id) {
    const jobs = getSavedJobs().filter(function (j) {
      return j.id !== id;
    });
    setSavedJobs(jobs);
    renderJobs();
    flash(el.jobStatus, "Job deleted.");
  }

  function renderJobs() {
    const jobs = getSavedJobs();
    if (!jobs.length) {
      el.jobsList.innerHTML = '<div class="small">No saved jobs yet.</div>';
      return;
    }

    el.jobsList.innerHTML = jobs
      .map(function (job) {
        const d = new Date(job.updated);
        const when = isNaN(d.getTime()) ? job.updated : d.toLocaleString();
        return (
          '<div class="jobItem">' +
          '<div class="jobHead">' +
          "<div>" +
          '<div class="jobTitle">' +
          escapeHtml(job.title) +
          "</div>" +
          '<div class="jobMeta">' +
          escapeHtml(job.type) +
          " • " +
          escapeHtml(job.site || "No site") +
          "<br>Saved " +
          escapeHtml(when) +
          "</div>" +
          "</div>" +
          "</div>" +
          '<div class="jobBtns">' +
          '<button class="jobBtn" data-load="' +
          escapeHtml(job.id) +
          '">Load</button>' +
          '<button class="jobBtn" data-del="' +
          escapeHtml(job.id) +
          '">Delete</button>' +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    el.jobsList.querySelectorAll("[data-load]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        loadJob(btn.getAttribute("data-load"));
      });
    });

    el.jobsList.querySelectorAll("[data-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        deleteJob(btn.getAttribute("data-del"));
      });
    });
  }

  function setWallHeightOptions() {
    const prev = el.wallHeight.value;

    if (el.type.value === "retaining") {
      el.wallHeight.innerHTML =
        '<option value="0.4">400mm</option>' +
        '<option value="0.6">600mm</option>' +
        '<option value="0.8">800mm</option>' +
        '<option value="1.0">1000mm</option>';

      if (["0.4", "0.6", "0.8", "1.0"].indexOf(prev) > -1) {
        el.wallHeight.value = prev;
      } else {
        el.wallHeight.value = "1.0";
      }

      el.footing.value = "yes";
      el.footing.disabled = true;
    } else {
      el.wallHeight.innerHTML =
        '<option value="1.0">1000mm</option>' +
        '<option value="1.2">1200mm</option>' +
        '<option value="1.4">1400mm</option>' +
        '<option value="1.6">1600mm</option>' +
        '<option value="1.8">1800mm</option>' +
        '<option value="2.0">2000mm</option>';

      if (["1.0", "1.2", "1.4", "1.6", "1.8", "2.0"].indexOf(prev) > -1) {
        el.wallHeight.value = prev;
      } else {
        el.wallHeight.value = "1.2";
      }

      el.footing.disabled = false;
    }
  }

  function updateVisibility() {
    const isColumns = el.type.value === "columns";

    el.sidesWrap.classList.toggle("hide", el.position.value !== "perimeter");

    el.wallHeightWrap.classList.toggle("hide", isColumns);
    el.wallLengthWrap.classList.toggle("hide", isColumns);

    el.totalLengthWrap.classList.toggle("hide", !isColumns);
    el.baseHeightWrap.classList.toggle("hide", !isColumns);
    el.infillTypeWrap.classList.toggle("hide", !isColumns);
    el.infillHeightWrap.classList.toggle("hide", !isColumns);
    el.columnsExtrasWrap.classList.toggle("hide", !isColumns);

    const showSolid = isColumns && el.solidSection.checked;
    el.solidLengthWrap.classList.toggle("hide", !showSolid);
    el.renderSolidWrap.classList.toggle("hide", !showSolid);
    el.letterboxWrap.classList.toggle("hide", !showSolid);

    setWallHeightOptions();
  }

  function validate() {
    if (el.type.value === "columns") {
      const len = num(el.totalLength.value);
      if (!Number.isInteger(len) || len < 1) {
        return "Enter whole metres for total frontage length.";
      }

      if (el.solidSection.checked) {
        const solid = num(el.solidLength.value);
        if (!Number.isInteger(solid) || solid < 1) {
          return "Enter whole metres for solid section length.";
        }
        if (solid >= len) {
          return "Solid section length must be shorter than total length.";
        }
      }
    } else {
      const len = num(el.wallLength.value);
      if (!Number.isInteger(len) || len < 1) {
        return "Enter whole metres for wall length.";
      }
    }

    return "";
  }

  function infillRate() {
    const map = {
      none: 0,
      colorbond: num(el.rate_infill_colorbond.value),
      slat: num(el.rate_infill_slat.value),
      timber: num(el.rate_infill_timber.value),
      pool: num(el.rate_infill_pool.value),
      glass: num(el.rate_infill_glass.value),
    };
    return map[el.infillType.value] || 0;
  }

  function applyAdjustments(raw) {
    let adjusted = raw;

    if (el.position.value === "perimeter") {
      adjusted *= SIDES_MULT[num(el.sides.value)] || 1;
    }

    if (el.position.value === "front") {
      adjusted *= 1 + num(el.frontLoadPct.value) / 100;
    }

    adjusted *= ACCESS_MULT[el.access.value] || 1;
    adjusted *= GROUND_MULT[el.ground.value] || 1;

    return adjusted;
  }

  function calcWallJob() {
    const h = num(el.wallHeight.value);
    const l = num(el.wallLength.value);
    const area = h * l;

    const wallCost = area * num(el.rate_wall.value);
    const footingCost = el.footing.value === "yes" ? l * num(el.rate_footing.value) : 0;
    const renderCost = el.render.value === "yes" ? area * num(el.rate_render.value) * 1.1 : 0;

    let capCost = 0;
    if (el.capType.value === "flat") capCost = l * num(el.rate_capFlat.value);
    if (el.capType.value === "rendered") capCost = l * num(el.rate_capRendered.value);

    const setupCost = num(el.setupCost.value);
    const cornerCost = num(el.corners.value) * 250;

    const raw = wallCost + footingCost + renderCost + capCost + setupCost + cornerCost;
    let cost = applyAdjustments(raw);
    if (cost < num(el.minJob.value)) cost = num(el.minJob.value);

    const sell = cost * (1 + num(el.marginPct.value) / 100);

    return {
      kind: "wall",
      sizeLabel: Math.round(h * 1000) + "mm x " + l + "m",
      length: l,
      area: area,

      wallCost: wallCost,
      columnsCost: 0,
      infillCost: 0,
      footingCost: footingCost,
      drainCost: 0,
      extrasCost: renderCost + capCost,
      setupCost: setupCost,
      cornerCost: cornerCost,
      adjustCost: cost - raw,

      cost: cost,
      sell: sell,
      profit: sell - cost,

      blocks: area * BLOCKS_PER_M2,
      corefill: area * COREFILL_PER_M2,
      steel: area * STEEL_PER_M2,

      footingLen: el.footing.value === "yes" ? l : 0,
      footingVol: el.footing.value === "yes" ? l * STRIP_FOOTING_WIDTH * STRIP_FOOTING_DEPTH : 0,

      agi: 0,
      gravel: 0,
      fabric: 0,
      columns: 0,
      infillLen: 0,
      capLen: el.capType.value !== "none" ? l : 0,
      renderArea: el.render.value === "yes" ? area : 0,

      typeText: "Block wall, non-retaining",
    };
  }

  function calcRetainingJob() {
    const h = num(el.wallHeight.value);
    const l = num(el.wallLength.value);
    const area = h * l;

    const wallCost = area * num(el.rate_retaining.value);
    const footingCost = l * num(el.rate_footing.value);
    const drainCost = l * num(el.rate_drain.value);
    const renderCost = el.render.value === "yes" ? area * num(el.rate_render.value) * 1.1 : 0;

    let capCost = 0;
    if (el.capType.value === "flat") capCost = l * num(el.rate_capFlat.value);
    if (el.capType.value === "rendered") capCost = l * num(el.rate_capRendered.value);

    const setupCost = num(el.setupCost.value);
    const cornerCost = num(el.corners.value) * 250;

    const raw = wallCost + footingCost + drainCost + renderCost + capCost + setupCost + cornerCost;
    let cost = applyAdjustments(raw);
    if (cost < num(el.minJob.value)) cost = num(el.minJob.value);

    const sell = cost * (1 + num(el.marginPct.value) / 100);

    return {
      kind: "retaining",
      sizeLabel: Math.round(h * 1000) + "mm x " + l + "m",
      length: l,
      area: area,

      wallCost: wallCost,
      columnsCost: 0,
      infillCost: 0,
      footingCost: footingCost,
      drainCost: drainCost,
      extrasCost: renderCost + capCost,
      setupCost: setupCost,
      cornerCost: cornerCost,
      adjustCost: cost - raw,

      cost: cost,
      sell: sell,
      profit: sell - cost,

      blocks: area * BLOCKS_PER_M2,
      corefill: area * COREFILL_PER_M2,
      steel: area * STEEL_PER_M2,

      footingLen: l,
      footingVol: l * STRIP_FOOTING_WIDTH * STRIP_FOOTING_DEPTH,

      agi: l * AGI_PER_M,
      gravel: l * GRAVEL_PER_M,
      fabric: area + l * FABRIC_EXTRA_PER_M,
      columns: 0,
      infillLen: 0,
      capLen: el.capType.value !== "none" ? l : 0,
      renderArea: el.render.value === "yes" ? area : 0,

      typeText: "Block retaining wall",
    };
  }

  function calcColumnsJob() {
    const totalLen = num(el.totalLength.value);
    const baseH = num(el.baseHeight.value) / 1000;
    const infillH = num(el.infillHeight.value) / 1000;

    const solidOn = el.solidSection.checked;
    let solidLen = solidOn ? num(el.solidLength.value) : 0;
    if (solidLen >= totalLen) solidLen = Math.max(0, totalLen - 1);

    const remaining = Math.max(0, totalLen - solidLen);

    let columns = 0;
    if (remaining > 0) columns = Math.ceil(remaining / COLUMN_SPACING) + 1;
    if (solidLen > 0 && remaining > 0) columns += 1;

    const openSpan = Math.max(0, remaining - columns * COLUMN_WIDTH);
    const nibArea = remaining * baseH;
    const solidArea = solidLen * SOLID_HEIGHT;

    let wallCost = nibArea * num(el.rate_nib.value) + solidArea * num(el.rate_wall.value);
    if (baseH >= 0.8) wallCost *= 1.2;

    let columnsCost = columns * num(el.rate_column.value) + columns * num(el.rate_columnFooting.value);

    let infillCost = openSpan * infillRate() * (infillH > 0 ? infillH / 1.8 : 0);

    const footingLen = el.retainingInfill.checked ? totalLen : 0;
    const footingCost = footingLen * num(el.rate_footing.value);
    const drainCost = el.retainingInfill.checked ? totalLen * num(el.rate_drain.value) : 0;

    let extrasCost = 0;

    if (el.render.value === "yes") {
      extrasCost += nibArea * num(el.rate_render.value) * 1.1;
    }

    if (solidOn && el.renderSolid.value === "yes") {
      extrasCost += solidArea * num(el.rate_render.value);
    }

    if (el.capType.value === "flat") {
      extrasCost += totalLen * num(el.rate_capFlat.value);
    }

    if (el.capType.value === "rendered") {
      extrasCost += totalLen * num(el.rate_capRendered.value);
    }

    if (columns > 0 && el.capType.value !== "none" && el.columnCaps.checked) {
      extrasCost += columns * num(el.rate_capColumn.value);
    }

    if (solidOn && el.letterbox.checked) {
      extrasCost += num(el.rate_letterbox.value);
    }

    const setupCost = num(el.setupCost.value);
    const cornerCost = num(el.corners.value) * 250;

    let raw =
      wallCost +
      columnsCost +
      infillCost +
      footingCost +
      drainCost +
      extrasCost +
      setupCost +
      cornerCost;

    if (el.infillType.value === "slat" || el.infillType.value === "glass") {
      raw *= 1.1;
    }

    let cost = applyAdjustments(raw);
    if (cost < num(el.minJob.value)) cost = num(el.minJob.value);

    const sell = cost * (1 + num(el.marginPct.value) / 100);
    const totalArea = nibArea + solidArea;

    return {
      kind: "columns",
      sizeLabel:
        Math.round(baseH * 1000) +
        "mm base + " +
        Math.round(infillH * 1000) +
        "mm infill",
      length: totalLen,
      area: totalArea,

      wallCost: wallCost,
      columnsCost: columnsCost,
      infillCost: infillCost,
      footingCost: footingCost,
      drainCost: drainCost,
      extrasCost: extrasCost,
      setupCost: setupCost,
      cornerCost: cornerCost,
      adjustCost: cost - raw,

      cost: cost,
      sell: sell,
      profit: sell - cost,

      blocks: totalArea * BLOCKS_PER_M2 + columns * 6,
      corefill: totalArea * COREFILL_PER_M2 + columns * 0.05,
      steel: totalArea * STEEL_PER_M2,

      footingLen: footingLen,
      footingVol: footingLen * STRIP_FOOTING_WIDTH * STRIP_FOOTING_DEPTH,

      agi: el.retainingInfill.checked ? totalLen * AGI_PER_M : 0,
      gravel: el.retainingInfill.checked ? totalLen * GRAVEL_PER_M : 0,
      fabric: el.retainingInfill.checked ? totalArea + totalLen * FABRIC_EXTRA_PER_M : 0,

      columns: columns,
      infillLen: openSpan,
      capLen: el.capType.value !== "none" ? totalLen : 0,
      renderArea:
        (el.render.value === "yes" ? nibArea : 0) +
        (solidOn && el.renderSolid.value === "yes" ? solidArea : 0),

      typeText: "Nib wall and columns with " + txt(el.infillType).toLowerCase() + " infill",
    };
  }

  function calcJob() {
    if (el.type.value === "wall") return calcWallJob();
    if (el.type.value === "retaining") return calcRetainingJob();
    return calcColumnsJob();
  }

  function buildWarnings(r) {
    const warnings = [];

    if (num(el.marginPct.value) < 20) {
      warnings.push("Low margin warning. Margin is under 20%.");
    }

    if (el.type.value === "retaining" && num(el.wallHeight.value) >= 1.0) {
      warnings.push("Retaining wall is at 1000mm. Engineering or site-specific review may still be required.");
    }

    if (el.type.value === "columns") {
      const totalHeight = num(el.baseHeight.value) + num(el.infillHeight.value);

      if (totalHeight > 2000) {
        warnings.push("Combined wall and infill height is over 2000mm. Engineering may be required.");
      }

      if (el.retainingInfill.checked && num(el.infillHeight.value) > 0) {
        warnings.push("Retaining base wall with infill above is a site-specific system and may require engineering.");
      }

      if (el.infillType.value === "slat" || el.infillType.value === "glass") {
        warnings.push("Wind-sensitive infill selected. Allow for stronger footing and structural review where needed.");
      }
    }

    if (el.position.value === "front") {
      warnings.push("Front boundary work should allow for higher presentation standards, alignment and finish tolerance.");
    }

    if (el.ground.value === "rock") {
      warnings.push("Rock selected. Final site review may still change footing and excavation allowances.");
    }

    return warnings;
  }

  function materialHtml(r) {
    const waste = 1 + num(el.wastePctGeneral.value) / 100;
    const items = [];

    items.push(["Blocks needed", ceil(r.blocks)]);
    items.push(["Blocks order", ceil(r.blocks * waste) + " including waste"]);

    items.push(["Core fill needed", fmt2(r.corefill) + "m³"]);
    items.push(["Core fill order", fmt2(r.corefill * waste) + "m³ including waste"]);

    items.push(["Steel allowance", fmt2(r.steel) + " lengths"]);
    items.push(["Steel order", fmt2(r.steel * waste) + " lengths including waste"]);

    if (r.footingLen > 0) {
      items.push(["Footing length", fmt1(r.footingLen) + "m"]);
      items.push(["Footing concrete needed", fmt2(r.footingVol) + "m³"]);
      items.push(["Footing concrete order", fmt2(r.footingVol * waste) + "m³ including waste"]);
    }

    if (r.columns > 0) {
      items.push(["Columns", r.columns]);
      if (el.columnCaps.checked && el.capType.value !== "none") {
        items.push(["Column caps", r.columns + " pcs"]);
      }
    }

    if (r.infillLen > 0) {
      items.push(["Infill working length", fmt1(r.infillLen) + "m"]);
      items.push(["Infill order length", fmt1(r.infillLen * waste) + "m including waste"]);
    }

    if (r.agi > 0) {
      items.push(["Agi pipe needed", fmt1(r.agi) + "m"]);
      items.push(["Agi pipe order", ceil(r.agi * waste) + "m including waste"]);
    }

    if (r.gravel > 0) {
      items.push(["Drainage gravel needed", fmt2(r.gravel) + "m³"]);
      items.push(["Drainage gravel order", fmt2(r.gravel * waste) + "m³ including waste"]);
    }

    if (r.fabric > 0) {
      items.push(["Geofabric needed", fmt2(r.fabric) + "m²"]);
      items.push(["Geofabric order", fmt2(r.fabric * waste) + "m² including waste"]);
    }

    if (r.capLen > 0) {
      items.push(["Wall caps length", fmt1(r.capLen) + "m"]);
      items.push(["Wall caps order", fmt1(r.capLen * waste) + "m including waste"]);
    }

    if (r.renderArea > 0) {
      items.push(["Render area", fmt2(r.renderArea) + "m²"]);
      items.push(["Render area order", fmt2(r.renderArea * waste) + "m² including waste"]);
    }

    return (
      '<div class="kicker">Material list</div>' +
      items
        .map(function (it) {
          return '<div class="row"><span>' + it[0] + "</span><strong>" + it[1] + "</strong></div>";
        })
        .join("")
    );
  }

  function buildQuote(r) {
    const modeLabel = el.gstMode.value === "incl" ? "incl GST" : "ex GST";
    const lines = [];

    const job = (el.jobName.value || "").trim();
    if (job) lines.push("Job: " + job);

    const site = (el.site.value || "").trim();
    if (site) lines.push("Site: " + site);

    lines.push("");
    lines.push("Scope");
    lines.push("Supply and install " + r.typeText + ".");
    lines.push("Size: " + r.sizeLabel + ".");
    lines.push("Length: " + r.length + "m.");
    lines.push("Position: " + txt(el.position) + ".");
    lines.push("Access: " + txt(el.access) + ".");
    lines.push("Ground: " + txt(el.ground) + ".");

    if (num(el.corners.value) > 0) {
      lines.push("Corners / returns: " + el.corners.value + ".");
    }

    if (el.type.value !== "columns") {
      lines.push("Footing: " + txt(el.footing) + ".");
      lines.push("Render: " + txt(el.render) + ".");
      lines.push("Capping: " + txt(el.capType) + ".");
    } else {
      lines.push("Base wall retaining: " + (el.retainingInfill.checked ? "Yes" : "No") + ".");
      lines.push("Solid section: " + (el.solidSection.checked ? "Yes" : "No") + ".");
      if (el.solidSection.checked) {
        lines.push("Solid section length: " + el.solidLength.value + "m.");
        lines.push("Solid section render: " + txt(el.renderSolid) + ".");
        lines.push("Letterbox: " + (el.letterbox.checked ? "Yes" : "No") + ".");
      }
      lines.push("Wall capping: " + txt(el.capType) + ".");
      lines.push("Column caps: " + (el.columnCaps.checked ? "Yes" : "No") + ".");
    }

    const notes = (el.notes.value || "").trim();
    if (notes) lines.push("Notes: " + notes);

    lines.push("");
    lines.push("Pricing");
    lines.push("Cost price: " + money(displayValue(r.cost)) + " " + modeLabel);
    lines.push("Sell price: " + money(displayValue(r.sell)) + " " + modeLabel);
    lines.push("Profit: " + money(displayValue(r.profit)) + " " + modeLabel);

    lines.push("");
    lines.push("Breakdown");
    lines.push("Wall / base: " + money(displayValue(r.wallCost)));
    lines.push("Columns: " + money(displayValue(r.columnsCost)));
    lines.push("Infill: " + money(displayValue(r.infillCost)));
    lines.push("Footings: " + money(displayValue(r.footingCost)));
    lines.push("Drainage: " + money(displayValue(r.drainCost)));
    lines.push("Render / caps / extras: " + money(displayValue(r.extrasCost)));
    lines.push("Setup / mobilisation: " + money(displayValue(r.setupCost)));
    lines.push("Corners / returns: " + money(displayValue(r.cornerCost)));
    lines.push("Site adjustments: " + money(displayValue(r.adjustCost)));

    lines.push("");
    lines.push("Inclusions");
    lines.push("- Pricing based on the selections entered");
    lines.push("- Working material quantities shown separately");
    lines.push("- Standard drainage allowances where retaining applies");

    lines.push("");
    lines.push("Exclusions");
    lines.push("- Final engineering review if required");
    lines.push("- Final supplier order check");
    lines.push("- Unforeseen rock, buried obstructions, hidden services or access issues outside normal allowance");

    lines.push("");
    lines.push("Material list is a working install allowance, check against supplier order before purchase.");

    return lines.join("\n");
  }

  async function copyText(text, msg) {
    try {
      await navigator.clipboard.writeText(text || "");
      flash(el.copyStatus, msg);
    } catch (_) {
      flash(el.copyStatus, "Copy failed.");
    }
  }

  function exportPdf() {
    const title = (el.jobName.value || "Block Quote").trim() || "Block Quote";
    const quote = escapeHtml(el.quoteText.value).replace(/\n/g, "<br>");
    const materials = el.materialsBox.innerHTML;
    const warnings = el.warnBox.innerHTML;

    const w = window.open("", "_blank");
    if (!w) {
      flash(el.copyStatus, "Popup blocked.");
      return;
    }

    w.document.write(
      "<html><head><title>" +
        escapeHtml(title) +
        "</title><style>" +
        "body{font-family:Arial,sans-serif;padding:24px;color:#111}" +
        "h1{margin:0 0 12px 0}" +
        ".box{border:1px solid #ddd;border-radius:10px;padding:14px;margin-top:14px}" +
        ".row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eee}" +
        ".row:last-child{border-bottom:none}" +
        ".warn{padding:12px;border:1px solid #e3d099;background:#fff8e1;border-radius:10px;margin-top:14px}" +
        ".mono{font-family:Consolas,monospace;white-space:pre-wrap}" +
        "</style></head><body>" +
        "<h1>" +
        escapeHtml(title) +
        "</h1>" +
        '<div class="box"><div class="mono">' +
        quote +
        "</div></div>" +
        '<div class="warn">' +
        warnings +
        "</div>" +
        '<div class="box">' +
        materials +
        "</div>" +
        '<script>window.onload=function(){window.print();setTimeout(function(){window.close();},300);};<\/script>' +
        "</body></html>"
    );
    w.document.close();
  }

  function clearForNewJob() {
    setFormData(DEFAULT_NEW_JOB);
    flash(el.jobStatus, "Ready for new job.");
  }

  function render() {
    updateVisibility();

    const err = validate();
    if (err) {
      el.sellOut.textContent = "$0";
      el.costOut.textContent = "$0";
      el.profitOut.textContent = "$0";
      el.sizeOut.textContent = "-";
      el.wallOut.textContent = "$0";
      el.columnsOut.textContent = "$0";
      el.infillOut.textContent = "$0";
      el.footingOut.textContent = "$0";
      el.drainOut.textContent = "$0";
      el.extrasOut.textContent = "$0";
      el.setupOut.textContent = "$0";
      el.cornerOut.textContent = "$0";
      el.adjustOut.textContent = "$0";
      el.perMOut.textContent = "$0/m";
      el.marginOut.textContent = num(el.marginPct.value) + "%";
      el.materialsBox.innerHTML =
        '<div class="kicker">Material list</div><div class="small">' + escapeHtml(err) + "</div>";
      el.quoteText.value = err;
      el.warnBox.textContent = err;
      el.warnBox.classList.add("low");
      return;
    }

    saveRates();

    const r = calcJob();
    const warnings = buildWarnings(r);

    el.sellOut.textContent = money(displayValue(r.sell));
    el.costOut.textContent = money(displayValue(r.cost));
    el.profitOut.textContent = money(displayValue(r.profit));
    el.incLabel.textContent = el.gstMode.value === "incl" ? "incl GST" : "ex GST";
    el.sizeOut.textContent = r.sizeLabel;

    el.wallOut.textContent = money(displayValue(r.wallCost));
    el.columnsOut.textContent = money(displayValue(r.columnsCost));
    el.infillOut.textContent = money(displayValue(r.infillCost));
    el.footingOut.textContent = money(displayValue(r.footingCost));
    el.drainOut.textContent = money(displayValue(r.drainCost));
    el.extrasOut.textContent = money(displayValue(r.extrasCost));
    el.setupOut.textContent = money(displayValue(r.setupCost));
    el.cornerOut.textContent = money(displayValue(r.cornerCost));
    el.adjustOut.textContent = money(displayValue(r.adjustCost));
    el.perMOut.textContent = money(displayValue(r.sell) / Math.max(r.length, 1)) + "/m";
    el.marginOut.textContent = num(el.marginPct.value) + "%";

    el.materialsBox.innerHTML = materialHtml(r);
    el.quoteText.value = buildQuote(r);

    el.warnBox.classList.toggle("low", num(el.marginPct.value) < 20);
    el.warnBox.innerHTML = warnings.length
      ? warnings.join("<br><br>")
      : "No major engineering or approval flags triggered by the current selections, but final site review still matters.";

    autosave();
  }

  function bind() {
    const inputNodes = [
      el.marginPct,
      el.frontLoadPct,
      el.setupCost,
      el.minJob,
      el.rate_wall,
      el.rate_retaining,
      el.rate_nib,
      el.rate_column,
      el.rate_columnFooting,
      el.rate_footing,
      el.rate_drain,
      el.rate_render,
      el.rate_capFlat,
      el.rate_capRendered,
      el.rate_capColumn,
      el.rate_letterbox,
      el.rate_infill_colorbond,
      el.rate_infill_slat,
      el.rate_infill_timber,
      el.rate_infill_pool,
      el.rate_infill_glass,
      el.wastePctGeneral,

      el.jobName,
      el.site,
      el.type,
      el.position,
      el.sides,
      el.access,
      el.ground,
      el.gstMode,
      el.corners,
      el.wallHeight,
      el.wallLength,
      el.footing,
      el.render,
      el.capType,
      el.totalLength,
      el.baseHeight,
      el.infillType,
      el.infillHeight,
      el.retainingInfill,
      el.solidSection,
      el.columnCaps,
      el.solidLength,
      el.renderSolid,
      el.letterbox,
      el.notes,
    ];

    inputNodes.forEach(function (node) {
      if (!node) return;
      node.addEventListener("input", render);
      node.addEventListener("change", render);
    });

    el.type.addEventListener("change", function () {
      updateVisibility();
      render();
    });

    el.position.addEventListener("change", function () {
      updateVisibility();
      render();
    });

    el.solidSection.addEventListener("change", function () {
      updateVisibility();
      render();
    });

    el.saveRates.addEventListener("click", function () {
      saveRates();
      flash(el.saveStatus, "Rates saved on this device.");
    });

    el.resetRates.addEventListener("click", function () {
      resetRates();
      flash(el.saveStatus, "Starter rates loaded.");
    });

    el.saveJob.addEventListener("click", function () {
      saveCurrentJob();
      flash(el.jobStatus, "Job saved.");
    });

    el.newJob.addEventListener("click", clearForNewJob);

    el.copyQuote.addEventListener("click", function () {
      copyText(el.quoteText.value, "Quote copied.");
    });

    el.copyMaterials.addEventListener("click", function () {
      const rows = Array.from(el.materialsBox.querySelectorAll(".row"))
        .map(function (r) {
          return r.innerText;
        })
        .join("\n");
      copyText(rows, "Materials copied.");
    });

    el.exportPdf.addEventListener("click", exportPdf);
  }

  loadRates();
  restoreAutosave();
  updateVisibility();
  bind();
  renderJobs();
  render();
  window.setInterval(autosave, 2000);
})();