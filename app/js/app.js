/*
 * app.js — UI layer for Nonprofit Cyber Report.
 * All state lives in memory, in this tab only: the app uses no browser storage
 * (no localStorage, cookies or IndexedDB). To keep an assessment, the user
 * exports a .json file and imports it later. No network calls are made (and
 * CSP connect-src 'none' would block them anyway).
 */
(function () {
  "use strict";

  const RE = window.RiskEngine;
  const esc = RE.escapeHtml;

  /* ------------------------------------------------------------------ */
  /* State                                                               */
  /* ------------------------------------------------------------------ */

  let state = emptyState();

  function emptyState() {
    return {
      schemaVersion: RE.SCHEMA_VERSION,
      organization: { name: "", sector: "", preparers: [{ name: "", title: "" }], reportingPeriod: "" },
      risks: []
    };
  }

  const $ = function (id) { return document.getElementById(id); };

  /* ------------------------------------------------------------------ */
  /* Unsaved work                                                        */
  /* ------------------------------------------------------------------ */

  // True once the user changes something that is not yet kept anywhere:
  // cleared after loading the sample, importing, clearing or exporting.
  let unsaved = false;

  function markUnsaved() { unsaved = true; }

  // True from "Load sample nonprofit" until Clear, Import or "Enter my organization's details" replaces it,
  // even if the sample has been edited: it is still the sample, not the user's own work.
  let sampleLoaded = false;

  // Closing or reloading the tab with unsaved work asks first. Browsers show
  // their own "Leave site?" wording; pages cannot set the text.
  window.addEventListener("beforeunload", function (e) {
    // A half-filled "Add your own problem" form counts too: it is not saved anywhere.
    const draft = ["c-title", "c-impact", "c-rec"].some(function (id) { return $(id).value.trim(); });
    if (!draft && (!unsaved || !hasWork())) return;
    e.preventDefault();
    e.returnValue = ""; // older browsers need this to show the dialog
  });

  /* ------------------------------------------------------------------ */
  /* Tabs (accessible, keyboard navigable)                               */
  /* ------------------------------------------------------------------ */

  const tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));

  function selectTab(tab) {
    tabs.forEach(function (t) {
      const selected = t === tab;
      t.setAttribute("aria-selected", String(selected));
      t.tabIndex = selected ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = !selected;
    });
    showSelectedTab(tab);
    renderAll();
  }

  // On a phone the tab row scrolls sideways: keep the chosen tab in view (also after "Next: …" buttons
  // and links that switch tabs), and fade the edge where more tabs are hidden.
  const tabList = document.querySelector(".tab-list");
  function updateTabEdges() {
    tabList.classList.toggle("more-left", tabList.scrollLeft > 1);
    tabList.classList.toggle("more-right", tabList.scrollWidth - tabList.clientWidth - tabList.scrollLeft > 1);
  }
  function showSelectedTab(tab) {
    const list = tabList.getBoundingClientRect(), t = tab.getBoundingClientRect(), room = 48;
    if (t.left < list.left + room) tabList.scrollLeft -= list.left + room - t.left;
    else if (t.right > list.right - room) tabList.scrollLeft += t.right - (list.right - room);
    updateTabEdges();
  }
  tabList.addEventListener("scroll", updateTabEdges, { passive: true });
  window.addEventListener("resize", updateTabEdges);
  updateTabEdges();

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { selectTab(tab); });
    tab.addEventListener("keydown", function (e) {
      let next = null;
      if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
      if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === "Home") next = tabs[0];
      if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); next.focus(); selectTab(next); }
    });
  });

  // "Continue to …" at the bottom of each tab: opens the next tab and goes back to the top,
  // with focus on that tab so keyboard and screen reader users land in the right place.
  Array.prototype.forEach.call(document.querySelectorAll("[data-next]"), function (btn) {
    btn.addEventListener("click", function () {
      const tab = $(btn.dataset.next);
      selectTab(tab);
      tab.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  });

  // Links inside re-rendered dashboard text ("Risk register" at the end of Still to do) that
  // open a tab. Listened for on the panel, because the links are redrawn on every change.
  $("panel-dashboard").addEventListener("click", function (e) {
    const link = e.target.closest && e.target.closest("[data-goto]");
    if (!link) return;
    e.preventDefault();
    const tab = $(link.getAttribute("data-goto"));
    selectTab(tab);
    tab.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  function badge(rating) {
    return '<span class="badge badge-' + esc(rating.key) + '">' + esc(rating.label) + "</span>";
  }

  function levelOptions(scale, selected) {
    return [1, 2, 3, 4, 5].map(function (n) {
      return '<option value="' + n + '"' + (n === selected ? " selected" : "") + ">" +
        n + " – " + esc(scale[n].label) + "</option>";
    }).join("");
  }

  // Confirmations ("Imported 8 risks.") go to a visually hidden live region: screen readers
  // announce them, nothing shows on screen. Problems must not go unnoticed, so they pop up.
  function setStatus(msg) {
    $("status-msg").textContent = msg;
  }
  function showProblem(msg) {
    setStatus("");
    window.alert(msg);
  }

  function changed() {
    markUnsaved();
    renderAll();
  }

  // Today's date as YYYY-MM-DD in the user's own time zone. (toISOString() uses UTC,
  // which gave tomorrow's date in the evening in US time zones.)
  // Dates people read are written "Dec 15, 2026" on the tabs: plain for non-IT readers.
  // Stored dates and file names stay YYYY-MM-DD. Built by hand, not with
  // toLocaleDateString, so the text is the same on every computer.
  // The board report spells the month out ("December 15, 2026", the user's choice): it is a formal paper.
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function plainDate(iso, long) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return String(iso || "");
    return (long ? MONTHS_LONG : MONTHS)[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }

  function todayIso() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  /* ------------------------------------------------------------------ */
  /* 1. Organization                                                     */
  /* ------------------------------------------------------------------ */

  const orgFields = { "org-name": "name", "org-sector": "sector", "org-period": "reportingPeriod" };

  // A box with the cursor in it is left alone, so typing never jumps, unless it no longer matches the
  // assessment: Load sample, Clear, Import or Enter my organization's details can replace everything while
  // the cursor is still in a box (Safari keeps it there when a button is tapped; "+ Add another person"
  // puts it in the new row), and the screen must then show the new details, not the old ones.
  function renderOrg() {
    Object.keys(orgFields).forEach(function (id) {
      const el = $(id), value = state.organization[orgFields[id]] || "";
      if (document.activeElement !== el || el.value !== value) el.value = value;
    });
    if (!$("preparers").contains(document.activeElement) || !preparersMatchState()) renderPreparers();
  }

  function preparersMatchState() {
    const rows = $("preparers").querySelectorAll(".preparer-row"), list = preparerList();
    return rows.length === list.length && Array.prototype.every.call(rows, function (row, i) {
      return row.querySelector('[data-field="name"]').value === (list[i].name || "") &&
        row.querySelector('[data-field="title"]').value === (list[i].title || "");
    });
  }

  // "Prepared by": one row per person (name; title and department). Built with
  // DOM calls and .value, so typed text never goes through innerHTML.
  function preparerList() {
    const org = state.organization;
    if (!Array.isArray(org.preparers)) org.preparers = [];
    if (!org.preparers.length) org.preparers.push({ name: "", title: "" });
    return org.preparers;
  }

  function preparerInput(field, value, label) {
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 200;
    input.dataset.field = field;
    input.value = value || "";
    input.setAttribute("aria-label", label);
    input.placeholder = field === "name" ? "e.g. Jordan Lee" : "e.g. Finance Manager, Operations";
    return input;
  }

  function renderPreparers() {
    const list = preparerList();
    const box = $("preparers");
    box.textContent = "";
    list.forEach(function (p, i) {
      const row = document.createElement("div");
      row.className = "preparer-row";
      row.dataset.index = String(i);
      const n = list.length > 1 ? " " + (i + 1) : "";
      row.appendChild(preparerInput("name", p.name, "Person" + n + " name"));
      row.appendChild(preparerInput("title", p.title, "Person" + n + " title and/or department"));
      if (list.length > 1) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "icon-btn";
        btn.dataset.removePreparer = "";
        btn.setAttribute("aria-label", "Remove person " + (i + 1));
        btn.textContent = "×";
        row.appendChild(btn);
      }
      box.appendChild(row);
    });
    $("btn-add-preparer").hidden = list.length >= RE.MAX_PREPARERS;
  }

  $("preparers").addEventListener("input", function (e) {
    const row = e.target.closest(".preparer-row");
    const field = e.target.dataset.field;
    if (!row || (field !== "name" && field !== "title")) return;
    preparerList()[Number(row.dataset.index)][field] = e.target.value.slice(0, 200);
    markUnsaved();
  });

  $("preparers").addEventListener("click", function (e) {
    if (!e.target.hasAttribute("data-remove-preparer")) return;
    const i = Number(e.target.closest(".preparer-row").dataset.index);
    const list = preparerList();
    list.splice(i, 1);
    renderPreparers();
    markUnsaved();
    const rows = $("preparers").querySelectorAll(".preparer-row");
    rows[Math.min(i, rows.length - 1)].querySelector("input").focus();
  });

  $("btn-add-preparer").addEventListener("click", function () {
    const list = preparerList();
    if (list.length >= RE.MAX_PREPARERS) return;
    list.push({ name: "", title: "" });
    renderPreparers();
    markUnsaved();
    const rows = $("preparers").querySelectorAll(".preparer-row");
    rows[rows.length - 1].querySelector("input").focus();
  });

  Object.keys(orgFields).forEach(function (id) {
    $(id).addEventListener("input", function (e) {
      state.organization[orgFields[id]] = e.target.value.slice(0, 200);
      markUnsaved();
    });
  });

  // True when replacing the state would lose something the user entered.
  function hasWork() {
    const org = state.organization;
    return state.risks.length > 0 || Boolean(org.name || org.sector || org.reportingPeriod) ||
      (org.preparers || []).some(function (p) { return RE.formatPreparer(p); });
  }

  // "Close this section" at the bottom of "Before you start": closes the panel and brings its heading back into view.
  $("before-close").addEventListener("click", function () {
    const panel = $("before-start");
    const summary = panel.querySelector("summary");
    panel.open = false;
    panel.querySelector(".before-body").scrollTop = 0;
    summary.scrollIntoView({ block: "nearest" });
    summary.focus({ preventScroll: true });
  });

  $("btn-load-sample").addEventListener("click", function () {
    if (hasWork() && !window.confirm("Replace the current assessment with the sample?")) return;
    state = buildSample();
    changed();
    unsaved = false; // the sample can be loaded again
    sampleLoaded = true;
    setStatus("");
    $("sample-msg").textContent = "Sample nonprofit loaded."; // shown beside the button, and announced
  });

  // "Enter my organization's details" (Organization tab, "Start your own" box): goes to the first field of the form.
  // If the sample is loaded, it first offers to clear it, so no one types over the food bank's data;
  // the user's own work is never cleared here. It also clears "Sample nonprofit loaded." beside Load sample.
  $("btn-start").addEventListener("click", function () {
    if (sampleLoaded) {
      if (!window.confirm("Clear the sample and start a blank assessment? This removes the sample's details and problems from every tab, including any changes you made to them.")) return;
      state = emptyState();
      changed();
      unsaved = false;
      sampleLoaded = false;
      setStatus("Sample cleared. Start with your organization's details.");
    }
    $("sample-msg").textContent = "";
    const field = $("org-name");
    field.scrollIntoView({ block: "center" });
    field.focus({ preventScroll: true });
  });

  $("btn-clear").addEventListener("click", function () {
    if (!window.confirm("Clear all data on every tab: organization details, every risk, the dashboard and the report? This cannot be undone. To keep a copy, choose Cancel and use Export assessment under \"Save your work\" first.")) return;
    state = emptyState();
    changed();
    unsaved = false;
    sampleLoaded = false;
    setStatus(""); // no message here: the confirm dialog and the emptied fields say it; this also clears any earlier message
    $("sample-msg").textContent = "";
  });

  // Export lives in "Save your work" on the Organization tab, and as a [data-export] button
  // beside "Continue" on later tabs and in the Board report's buttons, so people can save where they work.
  function exportAssessment() {
    const name = (state.organization.name || "assessment").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    downloadFile(name + "-cyber-risk-" + todayIso() + ".json", JSON.stringify(state, null, 2), "application/json");
    unsaved = false;
    setStatus("Assessment exported. Store the file somewhere secure — it describes your weaknesses.");
  }
  $("btn-export").addEventListener("click", exportAssessment);
  Array.prototype.forEach.call(document.querySelectorAll("[data-export]"), function (btn) {
    btn.addEventListener("click", exportAssessment);
  });

  $("file-import").addEventListener("change", function (e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 1024 * 1024) { showProblem("That file is too large to import (the limit is 1 MB)."); return; }
    const reader = new FileReader();
    reader.onload = function () {
      let parsed;
      try { parsed = JSON.parse(String(reader.result)); }
      catch (err) { showProblem("That file could not be imported. Choose an assessment file (.json) exported from Nonprofit Cyber Report."); return; }
      const result = RE.validateAssessment(parsed);
      if (!result.ok) { showProblem("That file could not be imported. " + result.errors.join(" ")); return; }
      // Asked only after the file passes validation, and only if there is work to lose.
      if (hasWork() && !window.confirm("Replace the current assessment with the imported file? Export the current one first if you want to keep it.")) {
        setStatus("Import cancelled. Your current assessment is unchanged.");
        return;
      }
      state = result.assessment;
      changed();
      unsaved = false; // the file still holds it
      sampleLoaded = false;
      setStatus("Imported " + state.risks.length + " risks.");
      $("sample-msg").textContent = ""; // the sample is no longer what is loaded
      if (result.errors.length) window.alert("The file was imported, with these notes: " + result.errors.join(" "));
    };
    reader.onerror = function () { showProblem("The file could not be read. Try choosing it again."); };
    reader.readAsText(file);
  });

  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ------------------------------------------------------------------ */
  /* 2. Assess                                                           */
  /* ------------------------------------------------------------------ */

  function inRegister(libId) {
    return state.risks.some(function (r) { return r.libraryId === libId; });
  }

  // The library shows as a checklist grouped under plain headings, in this order.
  // Library categories map onto these; anything unmapped falls into "Other".
  const LIB_GROUPS = [
    ["Accounts and sign-in", ["Identity & Access"]],
    ["Backups and recovery", ["Resilience"]],
    ["Devices and software", ["Technology"]],
    ["Data", ["Data Protection"]],
    ["People", ["People"]],
    ["Vendors", ["Third Parties"]],
    ["Governance and planning", ["Governance"]]
  ];

  function libItemHtml(item) {
    const rated = RE.rate(item);
    const checked = inRegister(item.id);
    // The label holds only the tick, title and explanation; the standards fold out below it,
    // outside the label, so opening them doesn't tick the box. Open state survives re-renders.
    return '<div class="lib-item' + (checked ? " is-checked" : "") + '">' +
      '<label class="lib-main">' +
        '<input type="checkbox" data-lib="' + esc(item.id) + '"' + (checked ? " checked" : "") + ">" +
        '<span class="lib-body">' +
          '<span class="lib-head"><strong>' + esc(item.title) + "</strong>" + badge(rated.rating) + "</span>" +
          '<span class="lib-impact">' + esc(item.businessImpact) + "</span>" +
        "</span></label>" +
      '<details class="lib-std" data-std="' + esc(item.id) + '"' + (openStd[item.id] ? " open" : "") + ">" +
        "<summary>Security standards</summary>" +
        "<p>NIST CSF 2.0: " + esc(item.nist.join(", ")) +
          (item.cis.length ? "<br>CIS Controls v8.1: " + esc(item.cis.join(", ")) : "") + "</p>" +
      "</details></div>";
  }
  const openStd = {};

  function renderLibrary() {
    const known = [];
    let html = LIB_GROUPS.map(function (g) {
      const items = RE.ISSUE_LIBRARY.filter(function (i) { return g[1].indexOf(i.category) >= 0; });
      items.forEach(function (i) { known.push(i.id); });
      if (!items.length) return "";
      return '<fieldset class="lib-group"><legend>' + esc(g[0]) + "</legend>" + items.map(libItemHtml).join("") + "</fieldset>";
    }).join("");
    const other = RE.ISSUE_LIBRARY.filter(function (i) { return known.indexOf(i.id) < 0; });
    if (other.length) html += '<fieldset class="lib-group"><legend>Other</legend>' + other.map(libItemHtml).join("") + "</fieldset>";
    $("library-list").innerHTML = html;
    const ticked = RE.ISSUE_LIBRARY.filter(function (i) { return inRegister(i.id); }).length;
    // Summed up beside "Next: Risk register", where people decide to move on; the register intro
    // repeats the count for those who switch tabs instead.
    const own = state.risks.filter(function (r) { return !r.libraryId; }).length;
    $("lib-count").textContent = (ticked || own)
      ? "You ticked " + ticked + " of " + RE.ISSUE_LIBRARY.length + " problems" +
        (own ? " and added " + own + " of your own" : "") + ". They will appear on the risk register."
      : "You haven’t ticked any problems yet.";
  }

  // "toggle" doesn't bubble, so listen in the capture phase (as the register does for "Why it matters").
  $("library-list").addEventListener("toggle", function (e) {
    const id = e.target.getAttribute && e.target.getAttribute("data-std");
    if (id) openStd[id] = e.target.open;
  }, true);

  $("library-list").addEventListener("change", function (e) {
    const id = e.target.getAttribute("data-lib");
    if (!id) return;
    if (e.target.checked) {
      if (!inRegister(id)) state.risks.push(RE.fromLibrary(id));
    } else {
      state.risks = state.risks.filter(function (r) { return r.libraryId !== id; });
    }
    changed();
  });

  $("c-likelihood").innerHTML = levelOptions(RE.LIKELIHOOD, 3);
  $("c-impactlvl").innerHTML = levelOptions(RE.IMPACT, 3);

  $("custom-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const risk = RE.sanitizeRisk({
      uid: "custom-" + Date.now().toString(36),
      title: $("c-title").value.trim(),
      category: "Custom",
      technical: $("c-title").value.trim(),
      businessImpact: $("c-impact").value.trim(),
      recommendation: $("c-rec").value.trim(),
      boardQuestion: "",
      likelihood: $("c-likelihood").value,
      impact: $("c-impactlvl").value,
      status: "Open"
    });
    if (!risk) return;
    state.risks.push(risk);
    e.target.reset();
    changed();
    setStatus("Problem added.");
  });

  /* ------------------------------------------------------------------ */
  /* 3. Register                                                         */
  /* ------------------------------------------------------------------ */

  // "Why it matters" boxes the user has opened, so a re-render (after changing a rating) keeps them open.
  const openWhy = {};

  // Words, not just shading, say how Mitigated and Accepted rows count.
  const ROW_STATE = {
    Mitigated: ["is-mitigated", "Fixed: no longer counts toward the rating"],
    Accepted: ["is-accepted", "Accepted risk: still counts toward the rating"]
  };

  function renderRegister() {
    const n = state.risks.length;
    $("reg-count").textContent = n
      ? (n === 1 ? "This is the 1 problem" : "These are the " + n + " problems") + " you ticked or added on the Assess tab. "
      : "";
    const rows = RE.prioritize(state.risks).map(function (r) {
      const rowState = ROW_STATE[r.status];
      return '<tr data-uid="' + esc(r.uid) + '"' + (rowState ? ' class="' + rowState[0] + '"' : "") + ">" +
        '<th scope="row"><span class="reg-title">' + esc(r.title) + "</span>" + badge(r.rating) +
          '<span class="reg-score">Score ' + r.score + " of 25</span>" +
          (rowState ? '<span class="reg-state">' + esc(rowState[1]) + "</span>" : "") +
          (r.businessImpact ? '<details class="why" data-why="' + esc(r.uid) + '"' + (openWhy[r.uid] ? " open" : "") + ">" +
            "<summary>Why it matters</summary><p>" + esc(r.businessImpact) + "</p></details>" : "") +
        "</th>" +
        '<td><select data-field="status" aria-label="Status">' +
          RE.STATUSES.map(function (s) { return "<option" + (s === r.status ? " selected" : "") + ">" + esc(s) + "</option>"; }).join("") +
        "</select></td>" +
        '<td><input type="text" data-field="owner" maxlength="100" value="' + esc(r.owner) + '" aria-label="Owner" placeholder="Name / role"></td>' +
        '<td><input type="date" data-field="targetDate" value="' + esc(r.targetDate) + '" aria-label="Due date"></td>' +
        '<td><select data-field="likelihood" aria-label="Likelihood">' + levelOptions(RE.LIKELIHOOD, r.likelihood) + "</select></td>" +
        '<td><select data-field="impact" aria-label="Impact">' + levelOptions(RE.IMPACT, r.impact) + "</select></td>" +
        '<td><button type="button" class="icon-btn" data-remove aria-label="Remove ' + esc(r.title) + '">&times;</button></td>' +
        "</tr>";
    }).join("");
    $("register-body").innerHTML = rows;
    $("register-empty").hidden = state.risks.length > 0;
    updateScrollHint();
  }

  // Show "Scroll right..." only while columns are hidden off the right edge.
  function updateScrollHint() {
    const wrap = $("register-wrap");
    const hiddenRight = wrap.scrollWidth - wrap.clientWidth - wrap.scrollLeft > 1;
    $("register-scroll-hint").hidden = !(state.risks.length && hiddenRight);
    wrap.classList.toggle("is-scrolled", wrap.scrollLeft > 0); // shadow beside the fixed Problem column
  }
  window.addEventListener("resize", updateScrollHint);
  // "toggle" does not bubble, so listen in the capture phase.
  $("register-body").addEventListener("toggle", function (e) {
    const uid = e.target.getAttribute && e.target.getAttribute("data-why");
    if (uid) openWhy[uid] = e.target.open;
  }, true);
  $("register-wrap").addEventListener("scroll", updateScrollHint, { passive: true });

  function findRisk(uid) {
    return state.risks.find(function (r) { return r.uid === uid; });
  }

  $("register-body").addEventListener("change", function (e) {
    const row = e.target.closest("tr");
    const field = e.target.getAttribute("data-field");
    if (!row || !field) return;
    const risk = findRisk(row.getAttribute("data-uid"));
    if (!risk) return;
    if (field === "likelihood" || field === "impact") risk[field] = RE.clampLevel(e.target.value);
    else if (field === "status") risk.status = RE.STATUSES.indexOf(e.target.value) >= 0 ? e.target.value : "Open";
    else risk[field] = String(e.target.value).slice(0, 100);
    changed();
  });

  // Text boxes save as you type (no re-render, so the cursor stays put), so an
  // edit made just before closing the tab is kept and counts as unsaved work.
  $("register-body").addEventListener("input", function (e) {
    if (e.target.type !== "text") return;
    const row = e.target.closest("tr");
    const field = e.target.getAttribute("data-field");
    const risk = row && field && findRisk(row.getAttribute("data-uid"));
    if (!risk) return;
    risk[field] = String(e.target.value).slice(0, 100);
    markUnsaved();
  });

  $("register-body").addEventListener("click", function (e) {
    if (!e.target.hasAttribute("data-remove")) return;
    const uid = e.target.closest("tr").getAttribute("data-uid");
    state.risks = state.risks.filter(function (r) { return r.uid !== uid; });
    changed();
  });

  function renderScaleHelp() {
    const rows = function (scale) {
      return [5, 4, 3, 2, 1].map(function (n) {
        return "<tr><td>" + n + "</td><td>" + esc(scale[n].label) + "</td><td>" + esc(scale[n].plain) + "</td></tr>";
      }).join("");
    };
    $("scale-help-body").innerHTML =
      "<p><strong>Risk score = Likelihood &times; Impact</strong></p>" +
      '<p class="scale-intro">Likelihood and impact are each rated from 1 to 5, so the score can range from 1&nbsp;(1&nbsp;&times;&nbsp;1) to 25&nbsp;(5&nbsp;&times;&nbsp;5). ' +
      "A higher score means a more serious risk. For example, Likely&nbsp;(4) &times; Major&nbsp;(4) = 16, which is a High risk.</p>" +
      '<table class="mini"><caption>Ratings</caption><tbody>' +
        RE.RATINGS.map(function (r) {
          return "<tr><td>" + badge(r) + "</td><td>" + r.min + "&ndash;" + r.max + "</td><td>" + esc(r.board) + "</td></tr>";
        }).join("") +
      "</tbody></table>" +
      '<table class="mini"><caption>Likelihood</caption><tbody>' + rows(RE.LIKELIHOOD) + "</tbody></table>" +
      '<table class="mini"><caption>Impact</caption><tbody>' + rows(RE.IMPACT) + "</tbody></table>";
  }

  /* ------------------------------------------------------------------ */
  /* 4. Dashboard                                                        */
  /* ------------------------------------------------------------------ */

  // Overall cyber risk level badge: "Critical Risk", "High Risk"... The "none" state
  // already reads as a sentence ("No open risks recorded"), so it is left as is.
  function postureBadge(overall) {
    const text = overall.key === "none" ? overall.label : overall.label + " Risk";
    return '<span class="badge badge-' + esc(overall.key) + ' badge-lg">' + esc(text) + "</span>";
  }

  // The dashboard opens with the overall level and why. The counts by rating sit under the
  // Open risks heading (renderOpenList), so the number of open risks is said once.
  function renderDashSummary(summary) {
    const top = summary.top[0];
    $("dash-summary").innerHTML =
      '<p class="dash-headline"><span>Overall cyber risk level</span>' + postureBadge(summary.overall) + "</p>" +
      // The explanation sits right under the badge and names the risk that sets the level.
      (top ? '<p class="dash-why">Your overall cyber risk level is the level of your most serious risk that isn&rsquo;t fixed yet: <strong' +
        // A short name stays on one line; a long custom one may wrap.
        (top.title.length <= 40 ? ' class="nw"' : "") + ">" + esc(top.title) + "</strong>.</p>" +
        '<p class="dash-why dash-why-next">The risk level isn&rsquo;t an average of all your risks. One serious gap is enough for an attacker to get in, so fixing smaller risks won&rsquo;t lower the level until this one is fixed.</p>' : "") +
      '<p class="dash-note">Fixed (Mitigated) risks don&rsquo;t count and aren&rsquo;t shown here. ' +
        '<a href="how.html#scoring" target="_blank" rel="noopener">How risks are scored</a></p>';
  }

  // Every open risk (anything not Mitigated), highest first, with its status, owner and due date.
  // Gaps are named in words on the row: past due, no owner, no due date. Accepted risks need
  // no owner or date check. Fixed (Mitigated) risks are left off the dashboard entirely.
  function renderOpenList() {
    const today = todayIso();
    const all = RE.prioritize(state.risks);
    const open = all.filter(RE.isOpen);
    // The heading says how many, then the counts by rating after a colon: "7 open risks: 1 critical,
    // 4 high, 2 medium". The list below is in that order, most serious first.
    const byRating = ["critical", "high", "medium", "low"].map(function (k) {
      const n = open.filter(function (r) { return r.rating.key === k; }).length;
      return n ? n + " " + k : "";
    }).filter(Boolean);
    $("open-head").textContent = !state.risks.length ? "Open risks"
      : !open.length ? "No open risks"
      : (open.length === 1 ? "1 open risk" : open.length + " open risks") + ": " + byRating.join(", ");
    if (!state.risks.length) { $("attention").innerHTML = '<p class="empty">No risks recorded yet.</p>'; return; }

    const tally = { past: 0, owner: 0, date: 0 };
    const items = open.map(function (r, i) {
      const flags = [];
      if (r.status !== "Accepted") {
        if (r.targetDate && r.targetDate < today) { flags.push("Past its due date"); tally.past++; }
        if (!String(r.owner || "").trim()) { flags.push("No owner yet"); tally.owner++; }
        if (!r.targetDate) { flags.push("No due date yet"); tally.date++; }
      }
      const facts = [r.status === "Accepted" ? "Accepted: the organization has chosen to live with this risk" : r.status];
      if (String(r.owner || "").trim()) facts.push("Owner: " + r.owner);
      if (r.targetDate) facts.push("Due " + plainDate(r.targetDate));
      // Numbered, most serious first (the order the report's Top risks use too)
      return '<li><span class="open-num">' + (i + 1) + '.</span><span class="open-title">' + esc(r.title) + "</span>" + badge(r.rating) +
        '<span class="open-facts">' + esc(facts.join(". ")) + "." +
          flags.map(function (f) { return ' <span class="flag">' + esc(f) + ".</span>"; }).join("") +
        "</span></li>";
    }).join("");

    // A to-do in full sentences that points at the marks on the rows: "Still to do: follow up on
    // 1 risk that is past its due date, name an owner for 1, and set a due date for 2."
    // The first item names "risk(s)"; the rest just give the number.
    const todo = [];
    const risks = function (n, first) { return first ? n + (n === 1 ? " risk" : " risks") : String(n); };
    if (tally.past) todo.push("follow up on " + risks(tally.past, !todo.length) + (tally.past === 1 ? " that is past its due date" : " that are past their due dates"));
    if (tally.owner) todo.push("name an owner for " + risks(tally.owner, !todo.length));
    if (tally.date) todo.push("set a due date for " + risks(tally.date, !todo.length));
    const todoText = todo.length > 2 ? todo.slice(0, -1).join(", ") + ", and " + todo[todo.length - 1]
      : todo.join(" and ");
    const marks = tally.past + tally.owner + tally.date;
    $("attention").innerHTML =
      '<p class="open-summary">' + (todo.length
        ? "<strong>Still to do:</strong> " + esc(todoText) + ". " + (marks === 1 ? "It is" : "Each one is") + " marked in the list below. " +
          'You can add owners and due dates on the <a href="#panel-register" data-goto="tab-register">Risk register</a>.'
        : "Every open risk has an owner and a due date, and none is past its due date.") + "</p>" +
      (open.length ? '<ol class="attention-list">' + items + "</ol>" : '<p class="empty">No open risks.</p>');
  }

  function heatMapHtml(risks) {
    const grid = RE.heatMap(risks);
    // Squares holding risks keep the full rating colour; empty squares are a pale tint of it, so the
    // squares that matter stand out. The numbers carry the meaning, so it also reads in black and white.
    let html = '<table class="heatmap" aria-label="Risk heat map: impact by likelihood">' +
      '<colgroup><col class="hm-col-axis"><col class="hm-col"><col class="hm-col"><col class="hm-col"><col class="hm-col"><col class="hm-col"></colgroup><tbody>' +
      '<tr><th scope="col" class="hm-axis-title hm-axis-y">Impact<span>How much harm</span></th><td colspan="5"></td></tr>';
    for (let imp = 5; imp >= 1; imp--) {
      // On phones the word goes under the number (like the Likelihood labels), so "3 Moderate" doesn't run into the squares
      html += '<tr><th scope="row" class="hm-axis">' + imp + ' <span class="hm-axis-word">' + esc(RE.IMPACT[imp].label) + "</span></th>";
      for (let lik = 1; lik <= 5; lik++) {
        const cell = grid[imp - 1][lik - 1];
        const rating = RE.ratingForScore(imp * lik);
        const titles = cell.map(function (r) { return r.title; }).join("; ");
        html += '<td class="hm-cell hm-' + rating.key + (cell.length ? "" : " hm-empty") + '"' +
          (cell.length ? ' title="' + esc(titles) + '"' : "") + ">" +
          (cell.length ? '<span class="hm-count">' + cell.length + '</span><span class="visually-hidden"> risks: ' + esc(titles) + "</span>" : "") +
          "</td>";
      }
      html += "</tr>";
    }
    html += '<tr><td></td>' + [1, 2, 3, 4, 5].map(function (l) {
      return '<th scope="col" class="hm-axis hm-x">' + l + "<br>" + esc(RE.LIKELIHOOD[l].label) + "</th>";
    }).join("") + "</tr>" +
      '<tr><td></td><th scope="col" colspan="5" class="hm-axis-title hm-axis-x">Likelihood<span>How likely to happen</span></th></tr>' +
      // The caption spans the whole row, padded past the row labels so it centers on the squares;
      // on a phone the padding goes, so the first sentence fits on one line
      '<tr><td colspan="6" class="hm-caption"><span>Numbers count the open risks in each square.</span> <span>Pale squares have none.</span></td></tr>' +
      "</tbody></table>";
    return html;
  }

  function renderDashboard() {
    const summary = RE.summarize(state.risks);
    renderDashSummary(summary);
    $("heatmap").innerHTML = state.risks.length ? heatMapHtml(state.risks) : '<p class="empty">No risks recorded.</p>';
    renderOpenList();
  }

  /* ------------------------------------------------------------------ */
  /* 5. Board Report                                                     */
  /* ------------------------------------------------------------------ */

  // The library rates cost as $, $$ or $$$. On the report a treasurer needs money, so these
  // become rough ranges for a small nonprofit. Anything else (a custom value) shows as typed.
  const COST_TEXT = {
    "$": "often free, or under $500 a year",
    "$$": "about $500 to $5,000",
    "$$$": "over $5,000; needs a budget line"
  };
  function costText(cost) {
    return COST_TEXT[cost] || cost || "to be estimated";
  }

  // Free and low-cost help, printed with each link written out because the report is read on paper.
  // The same list is on the help page (how.html#help): keep the two in step.
  const RESOURCES = [
    ["TechSoup", "https://www.techsoup.org", "Donated and discounted software, hardware and training for nonprofits."],
    ["Microsoft for Nonprofits", "https://www.microsoft.com/nonprofits", "Donated and discounted Microsoft 365 plans, which include multi-factor sign-in and security tools."],
    ["Google for Nonprofits", "https://www.google.com/nonprofits", "Google Workspace at no cost for eligible nonprofits, with security settings and 2-step verification."],
    ["CISA Cyber Hygiene Services", "https://www.cisa.gov/cyber-hygiene-services", "Free vulnerability scanning from the U.S. Cybersecurity and Infrastructure Security Agency, for eligible organizations."],
    ["Global Cyber Alliance Cybersecurity Toolkit", "https://gcatoolkit.org", "Free step-by-step guides and tools for small organizations."]
  ];

  // Shown above the two report tables on phones only (they scroll sideways there); never printed
  const SCROLL_HINT = '<p class="scroll-hint scroll-hint-phone">Scroll sideways to see all the columns</p>';

  function reportHtml() {
    secCount = 0;
    const org = state.organization;
    // One person per line: "Name, Title and department".
    const preparedBy = (org.preparers || []).map(RE.formatPreparer).filter(Boolean).map(esc).join("<br>");
    const summary = RE.summarize(state.risks);
    const open = summary.rated.filter(RE.isOpen);
    const orgName = org.name || "Organization name not entered";

    const topRows = summary.top.map(function (r, i) {
      return "<tr><td>" + (i + 1) + "</td><td><strong>" + esc(r.title) + "</strong></td><td>" + badge(r.rating) +
        "</td><td>" + esc(r.businessImpact) + "</td><td>" + esc(r.owner || "Unassigned") +
        "</td><td>" + esc(r.status) + "</td></tr>";
    }).join("");

    const actions = open.filter(function (r) { return r.rating.key === "critical" || r.rating.key === "high"; })
      .map(function (r) {
        // Each meta item is kept on one line (a date like 2026-11-30 could otherwise break at a hyphen),
        // and the print CSS keeps each list item on one page.
        return "<li><strong>" + esc(r.title) + ".</strong> " + esc(r.recommendation || "Management will propose how to fix this.") +
          ' <span class="rep-meta">Estimated cost: ' + esc(costText(r.cost)) + ". " +
          "Time to put in place: " + esc((r.effort || "to be estimated").toLowerCase()) + "." +
          (r.targetDate ? ' Due <span class="nw">' + esc(plainDate(r.targetDate, true)) + "</span>." : " <strong>No due date set.</strong>") + "</span></li>";
      }).join("");

    const questions = open.filter(function (r) { return r.boardQuestion; }).slice(0, 6)
      .map(function (r) { return "<li>" + esc(r.boardQuestion) + "</li>"; }).join("");

    const accepted = summary.rated.filter(function (r) { return r.status === "Accepted"; })
      .map(function (r) { return "<li>" + esc(r.title) + " (" + esc(r.rating.label) + ")" + (r.owner ? ". Owner: " + esc(r.owner) : "") + "</li>"; }).join("");

    // Fixed risks are good news for the board: named in their own short section, in plain words.
    const fixed = summary.rated.filter(function (r) { return r.status === "Mitigated"; })
      .map(function (r) { return "<li>" + esc(r.title) + (r.owner ? ". Owner: " + esc(r.owner) : "") + "</li>"; }).join("");

    const appendix = summary.rated.map(function (r) {
      return "<tr><td>" + esc(r.title) + "</td><td>" + r.likelihood + " &times; " + r.impact + " = " + r.score +
        "</td><td>" + badge(r.rating) + "</td><td>" + esc(r.status) + "</td><td>" + esc((r.nist || []).join(", ") || "—") +
        "</td><td>" + esc((r.cis || []).join(", ") || "—") + "</td></tr>";
    }).join("");

    return '<header class="rep-header">' +
        '<p class="rep-kicker">Confidential &middot; For board use only</p>' +
        "<h1>Board Risk Report: Cybersecurity</h1>" +
        '<p class="rep-org">' + esc(orgName) + (org.sector ? '<span class="rep-sector">' + esc(org.sector) + "</span>" : "") + "</p>" +
        '<dl class="rep-meta-list">' +
          "<div><dt>Reporting period</dt><dd>" + esc(org.reportingPeriod || "—") + "</dd></div>" +
          "<div><dt>Prepared by</dt><dd>" + (preparedBy || "—") + "</dd></div>" +
          "<div><dt>Date generated</dt><dd>" + esc(plainDate(todayIso(), true)) + "</dd></div>" +
        "</dl>" +
      "</header>" +

      "<section>" + secHead("Executive summary") +
        '<div class="rep-posture"><span>Overall cyber risk level</span>' +
          postureBadge(summary.overall) + "</div>" +
        "<p>" + esc(RE.executiveSummary(summary, org.name)) + "</p>" +
        // The main point first, then how the level is set (same rule as the dashboard); no link, because the report is read on paper.
        '<p class="rep-posture-note"><strong>How the overall level is set:</strong> it is the level of the most serious risk that isn&rsquo;t fixed yet. The risk level isn&rsquo;t an average of all the risks. One serious gap is enough for an attacker to get in, so fixing smaller risks won&rsquo;t lower the level until that one is fixed. ' +
          "Risks marked Mitigated (fixed) don&rsquo;t count; all the others do, including Accepted ones. Each risk&rsquo;s score is in the <strong>Appendix: full risk register &amp; framework mapping</strong> at the end of this report.</p>" +
        // Open risks by rating: four tiles across the page (user's choice). The dot is decoration;
        // the word names the rating.
        '<div class="rep-tiles" role="list" aria-label="Open risks by rating">' +
          ["critical", "high", "medium", "low"].map(function (k) {
            const rating = RE.RATINGS.find(function (r) { return r.key === k; });
            return '<div class="rep-tile" role="listitem"><span class="rep-tile-label"><span class="dot dot-' + k + '" aria-hidden="true"></span>' +
              esc(rating.label) + '</span><span class="rep-tile-value">' + summary.counts[k] + "</span></div>";
          }).join("") +
        "</div></section>" +

      '<section class="rep-newpage">' + secHead("Top risks") +
        (topRows ? "<p>" + (open.length > summary.top.length
            ? "The " + summary.top.length + " most serious of the " + open.length + " open risks. Every risk is listed in the appendix."
            : "Every open risk, most serious first. The appendix also lists any that are fixed.") + "</p>" : "") +
        (topRows ? SCROLL_HINT + '<div class="rep-scroll"><table class="rep-table rep-top"><thead><tr><th>#</th><th>Problem</th><th>Rating</th><th>What it means for us</th><th>Owner</th><th>Status</th></tr></thead><tbody>' + topRows + "</tbody></table></div>"
                 : "<p>No open risks.</p>") +
      "</section>" +

      '<section class="rep-heat rep-avoid-break">' + secHead("Risk heat map") +
        (open.length ? heatMapHtml(state.risks) : "<p>No open risks to plot.</p>") +
      "</section>" +

      "<section>" + secHead("Recommended board actions") +
        (actions ? "<p>The board is asked to endorse management&rsquo;s plan to address the following critical and high risks:</p><ol>" + actions + "</ol>"
                 : "<p>No critical or high risks are open. Management will continue routine monitoring.</p>") +
        '<div class="rep-motion rep-avoid-break"><p class="rep-motion-head">Proposed resolution</p>' +
          // Blank lines to fill in are for paper. The downloaded web page shows them only when printed
          // (rep-print-only); on screen it shows the same motion as a sentence the chair can read out.
          '<p class="rep-print-only">The board directs management to ' +
          (actions ? 'complete the actions above by <span class="fill fill-md"></span> and to report progress'
                   : "continue routine monitoring and to report") +
          ' at the <span class="fill fill-md"></span> board meeting.</p>' +
          '<p class="rep-screen-only">The board directs management to ' +
          (actions ? "complete the actions above and to report progress" : "continue routine monitoring and to report") +
          " at a future board meeting.</p>" +
          '<p class="rep-motion-votes rep-print-only"><span>Moved by <span class="fill"></span></span><span>Seconded by <span class="fill"></span></span><span>Outcome <span class="fill fill-sm"></span></span></p>' +
        "</div>" +
      "</section>" +

      (questions ? "<section>" + secHead("Questions directors should ask") + "<ul>" + questions + "</ul></section>" : "") +

      (accepted ? '<section class="rep-avoid-break">' + secHead("Risks formally accepted") + "<p>The organization has chosen to live with these risks for now instead of fixing them. The board should review each decision at least once a year.</p><ul>" + accepted + "</ul></section>" : "") +

      (fixed ? '<section class="rep-avoid-break">' + secHead("Risks already fixed") + "<p>These problems have been fixed, or improved enough that they are no longer a concern. " +
        "They no longer count toward the overall cyber risk level.</p><ul>" + fixed + "</ul></section>" : "") +

      '<section class="rep-signoff rep-avoid-break rep-print-only">' + secHead("Board review") +
        "<p>To be completed when the board discusses this report.</p>" +
        '<dl class="rep-sign">' +
          '<div><dt>Presented to the board on</dt><dd><span class="fill"></span></dd></div>' +
          '<div><dt>Reviewed by (committee chair)</dt><dd><span class="fill"></span></dd></div>' +
          '<div><dt>Next review date</dt><dd><span class="fill"></span></dd></div>' +
        "</dl></section>" +

      '<section class="rep-appendix"><h2>Appendix: full risk register &amp; framework mapping</h2>' +
        SCROLL_HINT + '<div class="rep-scroll"><table class="rep-table rep-small"><thead><tr><th>Problem</th><th class="rep-lxi">Likelihood<br>&times;<br>Impact</th><th>Rating</th><th>Status</th><th>NIST CSF 2.0</th><th>CIS v8.1</th></tr></thead><tbody>' +
        (appendix || '<tr><td colspan="6">No risks recorded.</td></tr>') + "</tbody></table></div>" +
        '<p class="rep-note">Scoring: likelihood (1&ndash;5) &times; impact (1&ndash;5). Critical is 20&ndash;25, High 12&ndash;19, Medium 6&ndash;11 and Low 1&ndash;5. ' +
        "In the Status column, <strong>Mitigated</strong> means fixed, and <strong>Accepted</strong> means the organization has chosen to live with the risk for now. " +
        "Ratings are indicative, based on management self-assessment, and are not an audit opinion.</p>" +
      "</section>" +

      '<section class="rep-resources rep-avoid-break"><h2>Appendix: free and low-cost help for nonprofits</h2>' +
        "<p>Many of the actions in this report can be done free or at a discount through these programs. Programs and eligibility change, so check each site.</p><ul>" +
        RESOURCES.map(function (r) {
          return "<li><strong>" + esc(r[0]) + '.</strong> ' + esc(r[2]) + ' <a href="' + esc(r[1]) + '" target="_blank" rel="noopener noreferrer">' +
            esc(r[1].replace(/^https:\/\//, "")) + "</a></li>";
        }).join("") + "</ul>" +
      "</section>";
  }

  // Numbered like a board paper: "1. Executive summary", all in the serif.
  // Report sections are numbered in the order they appear ("1. Executive summary" … "8. Board review");
  // some appear only when needed, so the number comes from a counter that reportHtml() resets.
  let secCount = 0;
  function secHead(title) {
    secCount++;
    return '<h2><span class="sec-num">' + secCount + ".</span>" + esc(title) + "</h2>";
  }

  function renderReport() {
    $("report").innerHTML = reportHtml();
  }

  // Print / Save as PDF opens the report in a new tab and shows the print dialog there, so this
  // tab (which holds the only copy of the assessment) is left alone. The new tab is a blank
  // window this page writes into: it shares this page's origin and security policy, so it uses
  // the app's own stylesheet (inline styles would be blocked) and needs no scripts of its own;
  // its button is wired from here. If the browser blocks the new tab, print from this page.
  // The printed footer names the organization. The text is a CSS string, so backslashes, quotes and
  // line breaks are escaped; "<" is escaped too, because the downloaded report puts this in a <style>.
  function footerText() {
    const name = String(state.organization.name || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim();
    return (name ? name + " \u00b7 " : "") + "Board Risk Report \u00b7 Confidential";
  }
  function cssString(text) {
    return '"' + text.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/</g, "\\3C ") + '"';
  }
  function footerRule() {
    return "@page report{@bottom-left{content:" + cssString(footerText()) + "}}";
  }
  // Adds the footer rule to a page that uses the app's stylesheet. A constructed stylesheet is used
  // because inline <style> is blocked by the security policy; if the browser can't do this, the
  // footer keeps its general wording.
  function setPrintFooter(win) {
    try {
      const sheet = new win.CSSStyleSheet();
      sheet.replaceSync(footerRule());
      win.document.adoptedStyleSheets = Array.from(win.document.adoptedStyleSheets).concat(sheet);
    } catch (e) { /* the general footer still prints */ }
  }

  $("btn-print").addEventListener("click", function () {
    const win = window.open("", "_blank");
    if (!win) { setPrintFooter(window); window.print(); return; }
    const title = "Board Risk Report - " + (state.organization.name || "Organization");
    const cssUrl = new URL("css/styles.css", window.location.href).href;
    const doc = win.document;
    doc.open();
    doc.write("<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
      "<title>" + esc(title) + "</title><link rel=\"stylesheet\" href=\"" + esc(cssUrl) + "\"></head>" +
      "<body class=\"print-view\"><div class=\"print-bar no-print\">" +
        "<button type=\"button\" class=\"btn primary\" id=\"print-again\">Print / Save as PDF</button>" +
        "<p>Your assessment is still open in the other tab. Close this tab when you have finished printing.</p></div>" +
      "<main><article id=\"report\" class=\"report\">" + reportHtml() + "</article></main></body></html>");
    doc.close();
    setPrintFooter(win);
    doc.getElementById("print-again").addEventListener("click", function () { win.print(); });
    // Wait for the stylesheet, so the print dialog shows the finished layout.
    const link = doc.querySelector("link[rel=stylesheet]");
    let printed = false;
    const printOnce = function () { if (!printed) { printed = true; win.focus(); win.print(); } };
    link.addEventListener("load", printOnce);
    setTimeout(printOnce, 1500); // in case the load event already fired or never comes
  });

  // Minimal standalone stylesheet for the downloaded report (no external links).
  const REPORT_CSS = [
    ":root{color-scheme:only light}body{background:#fff;font-family:Charter,'Bitstream Charter',Cambria,Georgia,'Times New Roman',serif;color:#1d2433;max-width:900px;margin:2rem auto;padding:0 1.5rem;line-height:1.6;font-size:16px;font-variant-numeric:tabular-nums}",
    "h1{font-size:1.875rem;font-weight:400;line-height:1.15;margin:.5rem 0 .5rem}",
    "h2{font-size:1.375rem;font-weight:400;border-bottom:1px solid #1d2433;padding-bottom:.375rem;margin:2.5rem 0 1rem;display:flex;align-items:baseline;gap:.5rem}",
    ".sec-num{color:#656d7d}a{color:#1f3a5f}",
    "table{border-collapse:collapse;width:100%;font-family:system-ui,sans-serif;font-size:.875rem;line-height:1.5}th,td{border-bottom:1px solid #e2ded5;padding:.5rem .75rem .5rem 0;text-align:left;vertical-align:top}",
    "thead th{font-size:.75rem;font-weight:500;color:#656d7d;border-bottom-color:#1d2433}",
    ".badge{display:inline-block;padding:.125rem .5rem;border-radius:3px;font-family:system-ui,sans-serif;font-size:.75rem;font-weight:600;line-height:1.4;color:#fff;white-space:nowrap}.badge-lg{font-size:1rem;padding:.25rem .75rem}",
    ".badge-critical{background:#d32f2f}.badge-high{background:#f57c00;color:#000}.badge-medium{background:#fbc02d;color:#000}.badge-low{background:#4caf50;color:#000}.badge-none{background:#475569}",
    ".rep-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1rem;margin:1.25rem 0 0;font-family:system-ui,sans-serif}.rep-tile{border:1px solid #e2ded5;border-radius:8px;padding:1rem 1.25rem;display:flex;flex-direction:column;gap:.625rem;break-inside:avoid}.rep-tile-label{display:flex;align-items:center;gap:.5rem;font-size:.875rem;color:#4a5468}.rep-tile-value{font-size:1.875rem;font-weight:500;line-height:1}",
    ".dot{display:inline-block;width:.625rem;height:.625rem;border-radius:50%}.dot-critical{background:#d32f2f}.dot-high{background:#f57c00}.dot-medium{background:#fbc02d}.dot-low{background:#4caf50}",
    ".heatmap{border-collapse:separate;border-spacing:4px;table-layout:fixed;width:100%}.heatmap td,.heatmap th{border:none;padding:0}.hm-col-axis{width:20%}.hm-col{width:16%}",
    ".hm-cell{height:3rem;text-align:center;vertical-align:middle;border-radius:3px}.hm-critical{background:#d32f2f}.hm-high{background:#f57c00}.hm-medium{background:#fbc02d}.hm-low{background:#4caf50}",
    ".hm-empty.hm-critical{background:#f6d6d6}.hm-empty.hm-high{background:#fde4cc}.hm-empty.hm-medium{background:#fef2c7}.hm-empty.hm-low{background:#dbefdc}",
    ".hm-axis-title{font-family:system-ui,sans-serif;font-size:.75rem;font-weight:600;color:#1d2433;text-align:left;padding:0 0 .25rem}.hm-axis-title span{display:block;font-weight:400;color:#656d7d}.hm-axis-x{text-align:center;padding:.5rem 0 0}.hm-axis-y{white-space:nowrap}",
    ".hm-count{display:inline-flex;align-items:center;justify-content:center;width:1.75rem;height:1.75rem;border-radius:50%;background:#fff;color:#1d2433;box-shadow:0 0 0 1px rgba(29,36,51,.2);font-weight:600;font-size:.875rem}",
    ".hm-axis{font-size:.75rem;font-weight:400;color:#656d7d;text-align:right;padding-right:.5rem;vertical-align:middle}.hm-x{text-align:center;vertical-align:top;padding:.25rem 0 0}.hm-caption{font-family:system-ui,sans-serif;font-size:.875rem;color:#4a5468;text-align:center}.heatmap td.hm-caption{padding-top:.75rem;padding-left:20%}.hm-caption span{display:block}",
    ".visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}",
    ".scroll-hint{display:none;margin:0 0 .5rem;font-family:system-ui,sans-serif;font-size:.875rem;color:#656d7d;text-align:right}",
    ".rep-kicker{font-family:system-ui,sans-serif;font-size:.875rem;font-weight:500;color:#c62828;margin:0 0 .5rem;-webkit-print-color-adjust:exact;print-color-adjust:exact}.rep-org{font-size:1.125rem;margin:0 0 1.5rem;color:#4a5468}.rep-sector{display:block;font-size:1rem}",
    ".rep-meta-list{display:flex;flex-wrap:wrap;gap:2.5rem;font-family:system-ui,sans-serif;margin:0;padding-top:1rem;border-top:1px solid #e2ded5}.rep-meta-list dt{font-size:.75rem;color:#656d7d;margin-bottom:.25rem}.rep-meta-list dd{margin:0;font-weight:500}",
    ".rep-posture{display:flex;gap:1rem;align-items:center;font-family:system-ui,sans-serif;font-weight:500;margin:1rem 0}.rep-posture-note{font-family:system-ui,sans-serif;font-size:.875rem;color:#4a5468;margin:-.5rem 0 1rem}.rep-meta{display:block;color:#4a5468;font-size:.875rem;font-family:system-ui,sans-serif;margin-top:.125rem}",
    ".rep-motion{border:1px solid #1d2433;padding:1rem 1.25rem;margin:1.5rem 0 0}.rep-motion p{margin:.5rem 0}.rep-motion-head{font-family:system-ui,sans-serif;font-weight:600;font-size:.875rem;margin-top:0}.rep-motion-votes{display:flex;flex-wrap:wrap;gap:.75rem 2rem;font-family:system-ui,sans-serif;font-size:.875rem}",
    ".fill{display:inline-block;min-width:9rem;border-bottom:1px solid #1d2433;height:1.1em;vertical-align:baseline}.fill-md{min-width:7rem}.fill-sm{min-width:5rem}",
    ".rep-sign{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.5rem;font-family:system-ui,sans-serif;margin:1rem 0 0}.rep-sign dt{font-size:.75rem;color:#656d7d;margin-bottom:1.75rem}.rep-sign dd{margin:0}.rep-sign .fill{display:block;min-width:0;width:100%}",
    ".rep-small{font-size:.75rem}.rep-top th:nth-child(1){width:4%}.rep-top th:nth-child(2){width:25%}.rep-top th:nth-child(3){width:10%}.rep-top th:nth-child(5){width:15%}.rep-top td:nth-child(6){white-space:nowrap}th.rep-lxi{line-height:1.3}.rep-note{font-size:.75rem;color:#656d7d;font-family:system-ui,sans-serif;margin-top:1rem}li{margin-bottom:.625rem}.nw{white-space:nowrap}",
    ".rep-screen-only{display:none}@media screen{.rep-print-only{display:none!important}.rep-screen-only{display:block}}" +
    // Phones: the two tables scroll sideways inside the page instead of squeezing their columns (same as styles.css)
    "@media screen and (max-width:640px){body{margin:1.25rem auto;padding:0 1rem}.rep-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.rep-sign{grid-template-columns:1fr}.rep-scroll{overflow-x:auto}.scroll-hint{display:block}.heatmap td.hm-caption{padding-left:0}.hm-axis-word{display:block}.hm-col-axis{width:24%}.hm-col{width:15.2%}.rep-top{min-width:40rem}.rep-small{min-width:36rem}}" +
    "@media print{@page{margin:16mm 16mm 20mm}body{margin:0;padding:0;max-width:none}p{orphans:3;widows:3}.rep-newpage{break-before:page}h2{margin:1.75rem 0 .75rem}th,td{padding-top:.375rem;padding-bottom:.375rem}.rep-heat .heatmap{width:72%;margin:0 auto}.rep-heat .hm-cell{height:2.25rem}.badge,.dot,.hm-cell,.hm-count{-webkit-print-color-adjust:exact;print-color-adjust:exact}.rep-avoid-break,tr,li{break-inside:avoid}h2,h2+p{break-after:avoid}.rep-appendix{break-before:page}}"
  ].join("");

  $("btn-download-report").addEventListener("click", function () {
    const title = "Board Risk Report - " + (state.organization.name || "Organization");
    const doc = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" + // phones show it at their own width
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'\">" +
      "<title>" + esc(title) + "</title><style>" + REPORT_CSS +
      // The printed footer (see footerText); filling a header slot too makes Chrome and Edge leave out their own.
      '@page{@top-left{content:""}@bottom-left{content:' + cssString(footerText()) + ';font:8pt system-ui,sans-serif;color:#656d7d}' +
      '@bottom-right{content:"Page " counter(page) " of " counter(pages);font:8pt system-ui,sans-serif;color:#656d7d}}' +
      "</style></head><body>" +
      reportHtml() + "</body></html>";
    const name = (state.organization.name || "board").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    downloadFile(name + "-board-risk-report-" + todayIso() + ".html", doc, "text/html");
  });

  /* ------------------------------------------------------------------ */
  /* Sample data (fictional organization)                                */
  /* ------------------------------------------------------------------ */

  function buildSample() {
    const s = emptyState();
    s.organization = {
      name: "Riverside Community Food Bank",
      sector: "Human services nonprofit (fictional)",
      preparers: [
        { name: "Maria Santos", title: "Treasurer, IT & Risk Committee" },
        { name: "James Okafor", title: "Operations Director" }
      ],
      reportingPeriod: "Q4 2026"
    };
    const plan = [
      ["no-backups", { owner: "Operations Director", targetDate: "2026-12-15", status: "In progress" }],
      ["no-mfa", { owner: "IT Contractor", targetDate: "2026-11-30", status: "Open" }],
      ["no-ir-plan", { owner: "Executive Director", targetDate: "2027-01-31", status: "Open" }],
      ["no-email-auth", { owner: "IT Contractor", status: "Open" }],
      ["no-training", { owner: "HR Manager", targetDate: "2027-02-28", status: "Open" }],
      ["unsupported-software", { owner: "Finance Director", status: "Accepted", notes: "Two legacy PCs; replacement in FY27 budget." }],
      ["stale-accounts", { owner: "HR Manager", status: "Mitigated" }],
      ["no-vendor-risk", { status: "Open" }]
    ];
    s.risks = plan.map(function (p) { return Object.assign(RE.fromLibrary(p[0]), p[1]); });
    return s;
  }

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  function renderAll() {
    renderOrg();
    renderLibrary();
    renderRegister();
    renderDashboard();
    renderReport();
  }

  // "Watch larger" on the walkthrough video, as in the Policy Builder: floats it over a dimmed page without
  // stopping playback (moving the video would pause it). The figure keeps its height while enlarged so the
  // page behind doesn't shift. Escape, the button or a click on the dimmed area closes it.
  const walk = document.querySelector(".walk");
  const walkBig = $("walk-big");
  function setWalkBig(on) {
    walk.style.height = on ? walk.getBoundingClientRect().height + "px" : "";
    walk.classList.toggle("big", on);
    walkBig.setAttribute("aria-pressed", String(on));
    walkBig.textContent = on ? "Close larger view" : "Watch larger";
    walkBig.focus({ preventScroll: true });
  }
  walkBig.addEventListener("click", function () { setWalkBig(!walk.classList.contains("big")); });
  walk.querySelector(".walk-box").addEventListener("click", function (e) {
    if (e.target === e.currentTarget && walk.classList.contains("big")) setWalkBig(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && walk.classList.contains("big") && !document.fullscreenElement) setWalkBig(false);
  });

  renderScaleHelp();
  renderAll();
})();
