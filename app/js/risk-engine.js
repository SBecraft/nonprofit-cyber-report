/*
 * risk-engine.js
 * Pure risk logic for the Board-Level Cyber Risk Reporting Tool.
 * - No DOM access, no network access, no storage access.
 * - Works in the browser (window.RiskEngine) and in Node (module.exports) for tests.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.RiskEngine = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Scales                                                              */
  /* ------------------------------------------------------------------ */

  const LIKELIHOOD = {
    1: { label: "Rare", plain: "Unlikely to happen in the next few years" },
    2: { label: "Unlikely", plain: "Could happen, but not expected this year" },
    3: { label: "Possible", plain: "Reasonable chance it happens this year" },
    4: { label: "Likely", plain: "More likely than not this year" },
    5: { label: "Almost certain", plain: "Expected to happen, or already happening" }
  };

  const IMPACT = {
    1: { label: "Minimal", plain: "Minor inconvenience; no effect on mission or donors" },
    2: { label: "Minor", plain: "Short disruption; small cost; internal only" },
    3: { label: "Moderate", plain: "Days of disruption; some donor/client notice; moderate cost" },
    4: { label: "Major", plain: "Weeks of disruption; public notice; regulatory or grant exposure" },
    5: { label: "Severe", plain: "Mission cannot be delivered; lasting reputational or financial harm" }
  };

  // Score = likelihood x impact (1-25). Bands are inclusive.
  const RATINGS = [
    { key: "critical", label: "Critical", min: 20, max: 25, board: "Requires board attention now" },
    { key: "high", label: "High", min: 12, max: 19, board: "Board should track until resolved" },
    { key: "medium", label: "Medium", min: 6, max: 11, board: "Management handles; report progress" },
    { key: "low", label: "Low", min: 1, max: 5, board: "Accept or monitor" }
  ];

  const STATUSES = ["Open", "In progress", "Accepted", "Mitigated"];

  /* ------------------------------------------------------------------ */
  /* Issue library: technical finding -> business language               */
  /* Framework references: NIST CSF 2.0 and CIS Controls v8.1.           */
  /* ------------------------------------------------------------------ */

  const ISSUE_LIBRARY = [
    {
      id: "no-mfa",
      title: "No multi-factor authentication (MFA)",
      category: "Identity & Access",
      technical: "Email, cloud and remote-access accounts are protected by password only.",
      businessImpact: "One stolen or guessed password lets a criminal read email, redirect donations, or impersonate leadership to staff and donors.",
      boardQuestion: "Is multi-factor sign-in turned on for every staff email and finance account, and how do we know?",
      recommendation: "Turn on multi-factor sign-in (a code from a phone as well as a password) for email, finance, the donor database and remote access. Most nonprofit plans include it at no extra cost.",
      cost: "$", effort: "Days",
      likelihood: 4, impact: 4,
      nist: ["PR.AA-03"], cis: ["6.3", "6.5"]
    },
    {
      id: "no-backups",
      title: "No tested, offline backups",
      category: "Resilience",
      technical: "Critical data is not backed up, or backups are untested and reachable from the main network.",
      businessImpact: "A ransomware attack, flood or failed laptop could permanently erase donor records, case files and financials. Recovery may be impossible at any price.",
      boardQuestion: "When did we last restore our critical data from backup, and how long did it take?",
      recommendation: "Set backups of important files and systems to run automatically, keep one copy offline or in a form that can't be changed or deleted, and test restoring from it every three months.",
      cost: "$$", effort: "Weeks",
      likelihood: 4, impact: 5,
      nist: ["PR.DS-11", "RC.RP-03"], cis: ["11.2", "11.4", "11.5"]
    },
    {
      id: "no-training",
      title: "No security awareness training",
      category: "People",
      technical: "Staff and volunteers receive no phishing or security awareness training.",
      businessImpact: "Staff are the most common entry point. Untrained people are more likely to click a link in a scam email or approve a fake payment request.",
      boardQuestion: "What share of staff and volunteers completed security training this year?",
      recommendation: "Run short yearly training, plus practice scam emails every few months so staff learn to spot them. Free and low-cost nonprofit programs exist.",
      cost: "$", effort: "Weeks",
      likelihood: 3, impact: 3,
      nist: ["PR.AT-01"], cis: ["14.1", "14.2"]
    },
    {
      id: "no-patching",
      title: "Systems not kept up to date",
      category: "Technology",
      technical: "Operating systems and applications are patched irregularly or not at all.",
      businessImpact: "Attackers use known, published weaknesses. Out-of-date systems are an open door that requires no skill to walk through.",
      boardQuestion: "How quickly are critical security updates applied after release?",
      recommendation: "Turn on automatic updates and aim to install the most important security updates within 14 days.",
      cost: "$", effort: "Days",
      likelihood: 4, impact: 3,
      nist: ["ID.RA-01", "PR.PS-02"], cis: ["7.3", "7.4"]
    },
    {
      id: "unsupported-software",
      title: "Unsupported (end-of-life) software in use",
      category: "Technology",
      technical: "Some computers run operating systems or software the vendor no longer supports.",
      businessImpact: "These systems will never be fixed. Some funders, insurers and payment processors may refuse coverage or contracts.",
      boardQuestion: "Do we have a budget line to replace equipment before it goes out of support?",
      recommendation: "List your computers and devices, replace or disconnect any that no longer get security updates, and add a line to the budget for replacing equipment.",
      cost: "$$$", effort: "Months",
      likelihood: 3, impact: 4,
      nist: ["ID.AM-02", "PR.PS-02"], cis: ["2.2"]
    },
    {
      id: "no-ir-plan",
      title: "No incident response plan",
      category: "Governance",
      technical: "There is no documented, tested plan for what to do during a cyber incident.",
      businessImpact: "During a breach, the first hours are lost to confusion: who to call, whether to pay, what to tell donors and regulators. Delays increase cost and legal exposure.",
      boardQuestion: "If we were hit by ransomware tomorrow, who decides what, and when is the board told?",
      recommendation: "Write a short plan for what to do if you are hacked, with who to call (IT, legal, insurer), and spend an hour with leadership talking through a practice scenario.",
      cost: "$", effort: "Weeks",
      likelihood: 3, impact: 4,
      nist: ["ID.IM-04", "RS.MA-01"], cis: ["17.1", "17.4"]
    },
    {
      id: "shared-admin",
      title: "Shared or excessive admin accounts",
      category: "Identity & Access",
      technical: "Staff share logins or use administrator accounts for everyday work.",
      businessImpact: "One compromised account can take over everything, and there is no way to tell who did what during an investigation.",
      boardQuestion: "How many people can change any system, and is each one individually named?",
      recommendation: "Give everyone their own login, limit who can change settings for everyone (admin rights) to a few named people, and give them a separate login for that work.",
      cost: "$", effort: "Days",
      likelihood: 3, impact: 4,
      nist: ["PR.AA-05"], cis: ["5.1", "5.4"]
    },
    {
      id: "stale-accounts",
      title: "Former staff and volunteer accounts still active",
      category: "Identity & Access",
      technical: "Accounts are not disabled promptly when people leave.",
      businessImpact: "Former staff, or anyone who obtains their password, can still access donor data and email.",
      boardQuestion: "Is closing accounts part of our checklist when someone leaves, and does someone check it?",
      recommendation: "Make closing accounts part of the steps when someone leaves, and review all accounts every three months.",
      cost: "$", effort: "Days",
      likelihood: 3, impact: 3,
      nist: ["PR.AA-01"], cis: ["5.3", "6.2"]
    },
    {
      id: "no-endpoint",
      title: "No endpoint protection on devices",
      category: "Technology",
      technical: "Laptops and desktops lack managed anti-malware / endpoint detection.",
      businessImpact: "Malware can run unnoticed for weeks, stealing data or spreading ransomware.",
      boardQuestion: "Are all organization devices, including volunteers' laptops, protected and monitored?",
      recommendation: "Install security software that a provider manages and monitors on every organization computer and phone; many vendors offer nonprofit pricing.",
      cost: "$$", effort: "Weeks",
      likelihood: 3, impact: 4,
      nist: ["DE.CM-09"], cis: ["10.1"]
    },
    {
      id: "unencrypted-data",
      title: "Sensitive data not inventoried or encrypted",
      category: "Data Protection",
      technical: "No record of where donor, client or payment data lives; laptops and file shares are unencrypted.",
      businessImpact: "A single lost laptop could trigger breach notification laws, donor loss and regulatory scrutiny. We cannot protect what we cannot find.",
      boardQuestion: "Where is our most sensitive donor and client data, and who can access it?",
      recommendation: "Make a simple list of where sensitive data is kept, and turn on the built-in encryption on every laptop (BitLocker on Windows, FileVault on Mac) so a lost laptop can't be read.",
      cost: "$", effort: "Weeks",
      likelihood: 3, impact: 4,
      nist: ["ID.AM-07", "PR.DS-01"], cis: ["3.2", "3.6"]
    },
    {
      id: "no-vendor-risk",
      title: "Vendors not reviewed for security",
      category: "Third Parties",
      technical: "Software and service vendors (donor CRM, payroll, IT provider) are not assessed for security.",
      businessImpact: "A vendor breach becomes our breach. Donors hold us responsible regardless of whose system failed.",
      boardQuestion: "Which vendors hold our donor and client data, and what do our contracts require of them?",
      recommendation: "List the outside companies that hold sensitive data, and add basic security terms to their contracts, including telling you promptly about a breach.",
      cost: "$", effort: "Weeks",
      likelihood: 3, impact: 3,
      nist: ["GV.SC-07"], cis: ["15.1", "15.4"]
    },
    {
      id: "no-email-auth",
      title: "Email domain not protected from spoofing",
      category: "Technology",
      technical: "SPF, DKIM and DMARC are missing or not enforced on the organization's email domain.",
      businessImpact: "Criminals can send email that appears to come from our executive director, asking donors or staff to send money.",
      boardQuestion: "Can someone send email that looks like it came from our organization's address?",
      recommendation: "Ask your IT provider or email company to turn on three standard email settings (called SPF, DKIM and DMARC) that stop criminals sending email in your name. Usually a few hours of work.",
      cost: "$", effort: "Days",
      likelihood: 4, impact: 3,
      nist: ["PR.PS-01"], cis: ["9.5"]
    },
    {
      id: "no-owner",
      title: "No one accountable for cybersecurity",
      category: "Governance",
      technical: "No staff member or committee has defined responsibility for cyber risk.",
      businessImpact: "Risks fall between the cracks, and the board receives no regular reporting. This is a governance gap, not just a technical one.",
      boardQuestion: "Who on staff owns cyber risk, and which board committee oversees it?",
      recommendation: "Name an accountable staff owner and assign oversight to a board committee (often Audit or Finance) with twice-yearly reporting.",
      cost: "$", effort: "Days",
      likelihood: 3, impact: 3,
      nist: ["GV.RR-02", "GV.OV-01"], cis: []
    },
    {
      id: "no-insurance",
      title: "No cyber insurance (or coverage unknown)",
      category: "Governance",
      technical: "The organization lacks cyber liability insurance or has not reviewed its coverage.",
      businessImpact: "The full cost of investigation, notification, legal fees and recovery would come from operating reserves.",
      boardQuestion: "What would a breach cost us, and how much of that is insured?",
      recommendation: "Review coverage with your insurance broker. Insurers increasingly require multi-factor sign-in, backups and training.",
      cost: "$$", effort: "Weeks",
      likelihood: 2, impact: 4,
      nist: ["GV.RM-04"], cis: []
    }
  ];

  /* ------------------------------------------------------------------ */
  /* Scoring                                                             */
  /* ------------------------------------------------------------------ */

  function clampLevel(n) {
    const v = Math.round(Number(n));
    if (!Number.isFinite(v)) return 1;
    return Math.min(5, Math.max(1, v));
  }

  function score(likelihood, impact) {
    return clampLevel(likelihood) * clampLevel(impact);
  }

  function ratingForScore(s) {
    const v = Math.min(25, Math.max(1, Math.round(Number(s) || 1)));
    return RATINGS.find(function (r) { return v >= r.min && v <= r.max; });
  }

  function rate(risk) {
    const s = score(risk.likelihood, risk.impact);
    return Object.assign({}, risk, { score: s, rating: ratingForScore(s) });
  }

  function isOpen(risk) {
    return risk.status !== "Mitigated";
  }

  /** Sort highest score first; ties broken by impact, then title. */
  function prioritize(risks) {
    return risks.map(rate).sort(function (a, b) {
      return b.score - a.score || b.impact - a.impact || String(a.title).localeCompare(String(b.title));
    });
  }

  /** Summary numbers for the dashboard and report. */
  function summarize(risks) {
    const rated = prioritize(risks);
    const open = rated.filter(isOpen);
    const counts = { critical: 0, high: 0, medium: 0, low: 0 };
    open.forEach(function (r) { counts[r.rating.key] += 1; });

    let overall;
    if (open.length === 0) overall = { key: "none", label: "No open risks recorded" };
    else overall = open[0].rating; // highest open risk sets the overall cyber risk level

    const byStatus = {};
    STATUSES.forEach(function (s) { byStatus[s] = 0; });
    rated.forEach(function (r) { byStatus[r.status] = (byStatus[r.status] || 0) + 1; });

    return {
      total: rated.length,
      open: open.length,
      counts: counts,
      overall: overall,
      byStatus: byStatus,
      top: open.slice(0, 5),
      rated: rated
    };
  }

  /** 5x5 heat map: grid[impact-1][likelihood-1] = array of open risks. */
  function heatMap(risks) {
    const grid = [];
    for (let i = 0; i < 5; i++) {
      grid.push([[], [], [], [], []]);
    }
    prioritize(risks).filter(isOpen).forEach(function (r) {
      grid[clampLevel(r.impact) - 1][clampLevel(r.likelihood) - 1].push(r);
    });
    return grid;
  }

  /** Plain-language one-paragraph summary of the overall cyber risk level, for directors. */
  function executiveSummary(summary, orgName) {
    const org = orgName || "The organization";
    if (summary.open === 0) {
      return org + " has no open cybersecurity risks recorded in this assessment. Management should confirm the assessment scope is complete.";
    }
    const parts = [];
    if (summary.counts.critical) parts.push(summary.counts.critical + " critical");
    if (summary.counts.high) parts.push(summary.counts.high + " high");
    if (summary.counts.medium) parts.push(summary.counts.medium + " medium");
    if (summary.counts.low) parts.push(summary.counts.low + " low");
    const top = summary.top[0];
    let text = org + " currently has " + summary.open + " open cybersecurity " +
      (summary.open === 1 ? "risk" : "risks") + " (" + parts.join(", ") + "). " +
      "The overall cyber risk level is rated " + summary.overall.label + ". " +
      "The most serious risk is “" + top.title + "”: " + top.businessImpact;
    if (summary.counts.critical > 0) {
      text += " Critical risks need a plan to fix them, with a timeline, approved by the board.";
    }
    return text;
  }

  /** Create a risk entry for the register from a library item. */
  function fromLibrary(libId) {
    const item = ISSUE_LIBRARY.find(function (i) { return i.id === libId; });
    if (!item) throw new Error("Unknown library issue: " + libId);
    return Object.assign({}, item, {
      uid: libId + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      libraryId: libId,
      status: "Open",
      owner: "",
      targetDate: "",
      notes: "",
      nist: item.nist.slice(),
      cis: item.cis.slice()
    });
  }

  /* ------------------------------------------------------------------ */
  /* Import validation (assessment JSON files are untrusted input)       */
  /* ------------------------------------------------------------------ */

  const MAX_TEXT = 2000;
  const TEXT_FIELDS = ["title", "category", "technical", "businessImpact", "boardQuestion",
    "recommendation", "cost", "effort", "owner", "targetDate", "notes", "uid", "libraryId"];

  function cleanText(v) {
    if (v === undefined || v === null) return "";
    return String(v).slice(0, MAX_TEXT);
  }

  function sanitizeRisk(raw) {
    if (!raw || typeof raw !== "object") return null;
    const out = {};
    TEXT_FIELDS.forEach(function (f) { out[f] = cleanText(raw[f]); });
    if (!out.title.trim()) return null;
    if (!out.uid) out.uid = "custom-" + Math.random().toString(36).slice(2, 10);
    out.likelihood = clampLevel(raw.likelihood);
    out.impact = clampLevel(raw.impact);
    out.status = STATUSES.indexOf(raw.status) >= 0 ? raw.status : "Open";
    out.nist = Array.isArray(raw.nist) ? raw.nist.slice(0, 20).map(cleanText) : [];
    out.cis = Array.isArray(raw.cis) ? raw.cis.slice(0, 20).map(cleanText) : [];
    return out;
  }

  const SCHEMA_VERSION = 2;
  const MAX_PREPARERS = 10;

  /**
   * The people who prepared the report: [{ name, title }]. Schema 1 files
   * had a single "preparedBy" string; it becomes the first person's name.
   */
  function sanitizePreparers(org) {
    let list = org.preparers;
    if (!Array.isArray(list)) list = org.preparedBy ? [{ name: org.preparedBy }] : [];
    return list.slice(0, MAX_PREPARERS).map(function (p) {
      if (!p || typeof p !== "object") return null;
      return { name: cleanText(p.name).slice(0, 200), title: cleanText(p.title).slice(0, 200) };
    }).filter(function (p) { return p && (p.name.trim() || p.title.trim()); });
  }

  /** "Name, Title", or whichever part is filled in. */
  function formatPreparer(p) {
    return [p.name, p.title].map(function (v) { return String(v || "").trim(); })
      .filter(Boolean).join(", ");
  }

  /** Validate a parsed assessment object. Returns { ok, assessment, errors }. */
  function validateAssessment(obj) {
    const errors = [];
    if (!obj || typeof obj !== "object") {
      return { ok: false, errors: ["File is not a valid assessment object."] };
    }
    if (!Array.isArray(obj.risks)) errors.push("Missing 'risks' array.");
    if (Array.isArray(obj.risks) && obj.risks.length > 500) errors.push("Too many risks (max 500).");
    if (errors.length) return { ok: false, errors: errors };

    const risks = obj.risks.map(sanitizeRisk).filter(Boolean);
    const dropped = obj.risks.length - risks.length;
    if (dropped) errors.push(dropped + " invalid risk entr" + (dropped === 1 ? "y was" : "ies were") + " skipped.");

    const org = obj.organization && typeof obj.organization === "object" ? obj.organization : {};
    return {
      ok: true,
      errors: errors,
      assessment: {
        schemaVersion: SCHEMA_VERSION,
        organization: {
          name: cleanText(org.name),
          preparers: sanitizePreparers(org),
          reportingPeriod: cleanText(org.reportingPeriod),
          sector: cleanText(org.sector)
        },
        risks: risks
      }
    };
  }

  /** Escape text for safe insertion into HTML strings. */
  function escapeHtml(v) {
    return String(v === undefined || v === null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  return {
    LIKELIHOOD: LIKELIHOOD,
    IMPACT: IMPACT,
    RATINGS: RATINGS,
    STATUSES: STATUSES,
    ISSUE_LIBRARY: ISSUE_LIBRARY,
    clampLevel: clampLevel,
    score: score,
    ratingForScore: ratingForScore,
    rate: rate,
    isOpen: isOpen,
    prioritize: prioritize,
    summarize: summarize,
    heatMap: heatMap,
    executiveSummary: executiveSummary,
    fromLibrary: fromLibrary,
    sanitizeRisk: sanitizeRisk,
    validateAssessment: validateAssessment,
    formatPreparer: formatPreparer,
    SCHEMA_VERSION: SCHEMA_VERSION,
    MAX_PREPARERS: MAX_PREPARERS,
    escapeHtml: escapeHtml
  };
});
