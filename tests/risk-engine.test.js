// Run with: node --test tests/
// Uses only Node's built-in test runner (Node 18+). No dependencies.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const RE = require("../app/js/risk-engine.js");

test("headline examples from the project brief map to the expected ratings", () => {
  const rating = (id) => RE.rate(RE.ISSUE_LIBRARY.find((i) => i.id === id)).rating.label;
  assert.equal(rating("no-mfa"), "High");
  assert.equal(rating("no-backups"), "Critical");
  assert.equal(rating("no-training"), "Medium");
});

test("rating bands cover 1-25 with no gaps or overlaps", () => {
  for (let s = 1; s <= 25; s++) {
    const matches = RE.RATINGS.filter((r) => s >= r.min && s <= r.max);
    assert.equal(matches.length, 1, `score ${s} should match exactly one band`);
  }
});

test("band boundaries", () => {
  assert.equal(RE.ratingForScore(5).key, "low");
  assert.equal(RE.ratingForScore(6).key, "medium");
  assert.equal(RE.ratingForScore(11).key, "medium");
  assert.equal(RE.ratingForScore(12).key, "high");
  assert.equal(RE.ratingForScore(19).key, "high");
  assert.equal(RE.ratingForScore(20).key, "critical");
});

test("levels are clamped to 1-5", () => {
  assert.equal(RE.clampLevel(0), 1);
  assert.equal(RE.clampLevel(9), 5);
  assert.equal(RE.clampLevel("abc"), 1);
  assert.equal(RE.score(10, 10), 25);
});

test("every library item is complete and mapped to a framework", () => {
  const ids = new Set();
  for (const item of RE.ISSUE_LIBRARY) {
    assert.ok(!ids.has(item.id), `duplicate id ${item.id}`);
    ids.add(item.id);
    for (const f of ["title", "businessImpact", "boardQuestion", "recommendation"]) {
      assert.ok(item[f] && item[f].length > 10, `${item.id} missing ${f}`);
    }
    assert.ok(item.nist.length > 0, `${item.id} has no NIST CSF mapping`);
    item.nist.forEach((n) => assert.match(n, /^(GV|ID|PR|DE|RS|RC)\.[A-Z]{2}-\d{2}$/));
  }
});

test("summary ignores mitigated risks and picks overall posture from the worst open risk", () => {
  const risks = [
    Object.assign(RE.fromLibrary("no-backups"), { status: "Mitigated" }),
    RE.fromLibrary("no-mfa"),
    RE.fromLibrary("no-training")
  ];
  const s = RE.summarize(risks);
  assert.equal(s.open, 2);
  assert.equal(s.counts.critical, 0);
  assert.equal(s.overall.key, "high");
  assert.equal(s.top[0].libraryId, "no-mfa");
});

test("heat map places risks by impact and likelihood", () => {
  const grid = RE.heatMap([RE.fromLibrary("no-backups")]); // L4 I5
  assert.equal(grid[4][3].length, 1);
});

test("executive summary mentions counts and top risk", () => {
  const s = RE.summarize([RE.fromLibrary("no-backups"), RE.fromLibrary("no-training")]);
  const text = RE.executiveSummary(s, "Test Org");
  assert.match(text, /Test Org currently has 2 open/);
  assert.match(text, /rated Critical\./);
  assert.match(text, /backups/i);
});

test("executive summary names the overall level in sentence case, not capitals", () => {
  const high = RE.executiveSummary(RE.summarize([RE.fromLibrary("no-mfa")]), "Test Org");
  assert.match(high, /rated High\./);
  const medium = RE.executiveSummary(RE.summarize([RE.fromLibrary("no-training")]), "Test Org");
  assert.match(medium, /rated Medium\./);
  assert.doesNotMatch(high + medium, /RISK/);
});

test("import validation rejects junk and sanitizes fields", () => {
  assert.equal(RE.validateAssessment(null).ok, false);
  assert.equal(RE.validateAssessment({}).ok, false);
  const r = RE.validateAssessment({
    organization: { name: "X" },
    risks: [
      { title: "Ok", likelihood: 99, impact: -3, status: "Hacked" },
      { title: "" },
      "not an object"
    ]
  });
  assert.equal(r.ok, true);
  assert.equal(r.assessment.risks.length, 1);
  assert.equal(r.assessment.risks[0].likelihood, 5);
  assert.equal(r.assessment.risks[0].impact, 1);
  assert.equal(r.assessment.risks[0].status, "Open");
  assert.equal(r.errors.length, 1);
});

test("prepared-by people are sanitized and old files still import", () => {
  // Schema 1 files had one "preparedBy" string.
  const old = RE.validateAssessment({ schemaVersion: 1, organization: { preparedBy: "IT Committee" }, risks: [] });
  assert.equal(old.assessment.schemaVersion, RE.SCHEMA_VERSION);
  assert.deepEqual(old.assessment.organization.preparers, [{ name: "IT Committee", title: "" }]);
  assert.equal(old.assessment.organization.preparedBy, undefined);

  const many = [{ name: "A", title: "Treasurer", extra: "<b>" }, { name: "", title: "" }, "junk", null, { title: 42 }];
  for (let i = 0; i < 20; i++) many.push({ name: "P" + i });
  const r = RE.validateAssessment({ organization: { preparers: many }, risks: [] });
  const list = r.assessment.organization.preparers;
  assert.deepEqual(list[0], { name: "A", title: "Treasurer" }); // unknown keys dropped
  assert.deepEqual(list[1], { name: "", title: "42" });          // blank and non-object entries skipped
  assert.ok(list.length <= RE.MAX_PREPARERS);

  assert.equal(RE.formatPreparer({ name: " Jo ", title: "Treasurer" }), "Jo, Treasurer");
  assert.equal(RE.formatPreparer({ name: "", title: "Finance" }), "Finance");
  assert.equal(RE.formatPreparer({ name: "Jo" }), "Jo");
});

test("escapeHtml neutralizes markup", () => {
  assert.equal(RE.escapeHtml('<img src=x onerror="alert(1)">'),
    "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
});

test("bundled sample assessment file is valid", () => {
  const file = path.join(__dirname, "..", "sample-data", "sample-assessment.json");
  const r = RE.validateAssessment(JSON.parse(fs.readFileSync(file, "utf8")));
  assert.equal(r.ok, true);
  assert.deepEqual(r.errors, []);
  assert.ok(r.assessment.risks.length >= 3);
});
