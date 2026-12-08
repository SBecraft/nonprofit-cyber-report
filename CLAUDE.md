# CLAUDE.md

Guidance for Claude Code when working in this repository. For where the work stands, read `HANDOFF.md` (local only, not in Git).

## What this project is

**Nonprofit Cyber Report** is a **browser-only** dashboard that converts technical cybersecurity issues into business-impact ratings for nonprofit boards and generates a printable "Board Risk Report". Audience for the output is non-technical board directors; audience for the code is the maintainer and reviewers.

## Hard constraints (do not violate)

1. **No backend.** No server code, no API calls, no `fetch`/`XMLHttpRequest`/WebSocket/beacon. The CSP in `app/index.html` (and `app/how.html`) sets `connect-src 'none'`; do not loosen it. `app/_headers` sends the same policy (stricter: `default-src 'none'`) when the app is hosted on Cloudflare Pages; keep the two in step.
2. **No external dependencies at runtime.** No CDNs, npm packages in the browser, web fonts, or analytics. Everything ships in the `app/` folder.
3. **Must open from `file://` by double-clicking `app/index.html`.** Therefore: classic `<script src>` tags only — **no ES modules** (`type="module"` fails on `file://` in Chrome) and no build step.
4. **No inline scripts or inline `style="..."` attributes** in HTML (CSP has no `'unsafe-inline'`). Style via classes in `app/css/styles.css`. Setting `el.style.x` from JS is fine.
5. **Escape all user/imported text** with `RiskEngine.escapeHtml()` before putting it in an HTML string, or use `textContent`. Never interpolate raw values into `innerHTML`.
6. **No browser storage.** Do not use `localStorage`, `sessionStorage`, cookies or IndexedDB. Work lives only in the open tab; users keep it by exporting a .json file and importing it later. (An opt-in "Remember" checkbox was removed on December 6, 2026 so the app, like the Nonprofit Policy Builder, can say it saves nothing.)
7. **Imported JSON is untrusted.** All imports go through `RiskEngine.validateAssessment()`; extend `sanitizeRisk()` when adding fields.

## Architecture

- `app/` holds only the files needed to run the app (`index.html`, `how.html`, `css/`, `js/`, the icons `favicon.ico`, `favicon.svg`, `apple-touch-icon.png` (linked with `?v=2`; when the icons change, raise the number in `index.html`, `how.html` and `coming-soon/index.html`, because browsers keep old tab icons), the walkthrough video `Nonprofit_Cyber_Report_Walkthrough.mp4` with its captions (`.vtt`, made from the narration script) and poster `walkthrough-poster.png` (the title card), and the host files `_headers`, `robots.txt`, `sitemap.xml`), so it can be copied, zipped or hosted on its own. Keep tests, docs, sample data and project files outside it.
- `app/js/risk-engine.js` — pure functions and data (issue library, scales, scoring, summary, heat map, validation, escaping). **No DOM, no storage.** UMD wrapper: `window.RiskEngine` in browser, `module.exports` in Node.
- `app/js/app.js` — all DOM work. Single in-memory `state` object; every mutation calls `changed()` → `markUnsaved()` + `renderAll()`. Rendering is full re-render per tab section (small data, keep it simple). Text boxes that must keep the cursor (organization fields, Prepared by rows, register Owner) update `state` and call `markUnsaved()` on `input` without re-rendering.
- Leave-page warning: `markUnsaved()` sets an `unsaved` flag and a `beforeunload` handler asks before the tab closes. Every edit path must go through `markUnsaved()`; any new way of loading or saving a whole assessment (like Load sample, Import, Clear, Export) must set `unsaved = false` afterwards.
- `app/css/styles.css` — CSS custom properties on `:root`, dark mode via `prefers-color-scheme`, and an `@media print` block that prints only `#report`. Print rules keep rows, list items and the heat map whole (`break-inside: avoid`), keep each report heading and its intro with what follows (`break-after: avoid`), and start the appendix on a new page. Page 1 is the summary on its own (Top risks has `rep-newpage`); short sections and the free-help list stay whole (`rep-avoid-break`); the heat map prints smaller (`rep-heat`). Report pages use the named page `report` (set on `body:has(.report)`, so the help page keeps the browser's own header and footer): a footer with "Page n of N", and an empty `@top-left` so Chrome and Edge leave out their own header and footer. `setPrintFooter()` in `app.js` adds the organization's name to the footer through a constructed stylesheet (inline `<style>` is blocked by the CSP); the downloaded report writes the same footer into its own `<style>`. Outer margins and padding are zeroed in print, or Chrome adds an empty last page.
- Design direction (since December 6, 2026): a printed board paper. Navy ink on cream; rating colors only in badges, dots, the overall level badge and the heat map (do not change them; in the heat map, empty squares are a pale tint of their rating color, `.hm-empty`, so the squares holding risks stand out). System fonts only: `--serif` / `--serif-text` (Charter, Sitka, Georgia) and the system sans; the header tagline (`--label`, Bahnschrift) and the h1 (`--display`, Segoe UI Variable Display, weight 600; also the help page's h1) and the Organization intro paragraph (16px) and disclaimer (14px, `--warn` brown bar and lead-in), both in `--serif-text`, the Policy Builder's serif list (Charter, then Cambria where Charter is missing; the report and help page use it too, and `REPORT_CSS` repeats it), copy the Nonprofit Policy Builder so the toolkit's apps match; monospace only for code on the help page. Radius by role: `--r-paper` (report and cover, square), `--r-sm` (badges), `--r-ctl` (controls), `--r-card` (boxes people act in); information sections are ruled, not boxed (except on the help page, which is laid out like the Policy Builder's help page at the user's request: no header bar but a "Help for Nonprofit Cyber Report" top line, display-font headings, serif body text, each section a white box, brown note bars). Avoid template habits: no middle dots joining phrases (except the footer and the report's "Confidential · For board use only" line, which the user chose), no arrows on buttons ("Next: Assess"), no all-caps labels, no repeated privacy claims (the promise is said in the header, in the Organization tab's intro paragraph, and in the footer; nowhere else on the main page). The walkthrough video on the Organization tab shows the sample and the screens as they were on December 7, 2026: when a screen it shows changes a lot, remake that scene (the narration voice is Piper, credited in NOTICE; `_headers` allows `media-src 'self'` for it).
- Messages: confirmations (export, import, load sample) go to the visually hidden `#status-msg` live region, so screen readers announce them and nothing shows in "Save your work"; problems (bad or too-large file, failed import) use `showProblem()`, a `window.alert()`. Load sample also shows "Sample nonprofit loaded." beside its button (`#sample-msg`), cleared by Clear, Import and Enter my organization's details.
- Organization tab order: hero (intro paragraph, disclaimer, "Before you start"; the walkthrough video on the right, `.walk`, labeled "(2 min)" with "Watch larger" at the right, which floats it over a dimmed page as in the Policy Builder: `setWalkBig()` in `app.js`; Escape, the button or a click outside closes it), then two boxes across the full width with "OR" between them (`.start-cards`, `.start-or`; "OR" is the one all-caps word, the user's choice: "See a sample report first" with Load sample, "Start your own" with Enter my organization's details, both primary blue buttons), "Save your work", "Get started" (h2, one paragraph, "Know the terms." line), then "Organization details" (a smaller h2, 22px serif, under Get started).
- Enter my organization's details (`#btn-start`, in the "Start your own" box; it was called Start my own) moves focus to Organization name. If the sample is loaded (`sampleLoaded`, set by Load sample and cleared by Clear, Import and Enter my organization's details, and still true after edits), it first asks to clear it; it never clears the user's own work. Any new way of loading a whole assessment must set `sampleLoaded` too.
- Assess: the library shows as a checklist grouped under plain headings by `LIB_GROUPS` in `app.js` (library category → heading; an unmapped category falls under "Other", so map any new category). `#lib-count` sits beside "Next: Risk register" at the bottom and says "You ticked n of 14 problems (and added n of your own). They will appear on the risk register."; the register intro starts with `#reg-count` ("These are the n problems you ticked or added on the Assess tab."), for people who switch tabs instead. Each row is a `div.lib-item` holding the `label.lib-main` (tick, title, explanation) and, outside the label so it doesn't tick the box, a `<details class="lib-std">` "Security standards" with the NIST/CIS codes (open state kept in `openStd`). The page says "problem" throughout.
- Risk register: column widths are set so the table fits a 1280px screen; each issue's business impact sits under its title in a `<details class="why">` "Why it matters" (open state kept across re-renders in `openWhy`), and Mitigated/Accepted rows say in words how they count (`ROW_STATE`). On narrower screens it scrolls sideways inside `#register-wrap`, with the Problem column sticky, scroll shadows and a "Scroll sideways…" hint driven by `updateScrollHint()`. Sticky cells need solid backgrounds; `box-shadow` on cells does not draw with `border-collapse: collapse`, so edge shadows use `::after`. `.table-wrap` needs `position: relative`, or absolutely positioned children (the visually hidden "Remove" header) escape it and make the whole page scroll sideways.
- Dashboard: the overall level and why (`renderDashSummary()`), then two columns: the open risks (`renderOpenList()`, left and wider) and the heat map (right). The list heading carries the count and the counts by rating ("7 open risks: 1 critical, 4 high, 2 medium"), with a "Still to do:" sentence that names the gaps, says they are marked in the list and links to the Risk register (`data-goto`, handled on `#panel-dashboard`; there is no "Open the risk register" button); the number of open risks is said once. Rows are numbered (`<ol>`, `.open-num`), most serious first. Each row has status, owner and due date, and gaps named in words (Past its due date, No owner yet, No due date yet; not checked for Accepted). Fixed (Mitigated) risks are left off the dashboard on purpose (the user found them confusing there); they stay in the register and the report appendix.
- Print / Save as PDF opens the report in a new tab (`window.open("", "_blank")`, then `document.write`), so the assessment tab is untouched. The blank tab shares this page's origin and CSP, so it links the app's own `css/styles.css` by absolute URL (inline styles would be blocked) and has no scripts: its "Print / Save as PDF" button is wired from `app.js`, and the print dialog opens once the stylesheet loads. Page rules for it are under `.print-view` / `.print-bar` in `styles.css`. If the browser blocks the tab, it falls back to `window.print()` in place (the `@media print` rules still print only `#report`).
- The report is also downloadable as standalone HTML; its stylesheet is the `REPORT_CSS` string in `app.js`. Keep it in sync with report-related rules in `styles.css`. The downloaded page is meant for showing on a screen, so the parts to fill in and sign (the proposed resolution's blank lines and Moved by/Seconded by/Outcome, and the Board review section) carry `rep-print-only` and appear only when it is printed; on screen the resolution shows as a sentence (`rep-screen-only`). In the app (preview and the Print / Save as PDF tab) `rep-screen-only` is always hidden, so the report shows as it will print. Links in the report (the free-help appendix) use `target="_blank" rel="noopener noreferrer"`, because leaving the tab would lose the in-memory assessment. The free-help list (`RESOURCES` in `app.js`) is repeated on the help page (`how.html#help`, "Free and low-cost help"); keep the two in step.
- Security documentation lives in three places that must agree: `app/how.html#security` ("How the code is checked" and dated results under Testing), `SECURITY.md` ("How the code is checked") and the README's "Privacy & security by design" table. When GitHub security settings change or a new dated scan or test result is added, update all three.
- GitHub CodeQL runs on every push. Review new alerts before changing code; dismiss false positives on GitHub with a recorded reason (the row-ID `Math.random()` calls in `risk-engine.js` are known false positives). Issue forms live in `.github/ISSUE_TEMPLATE/`.
- The README's Terms of Use section and the plain-text `TERMS-OF-USE` file (for the release package, beside `LICENSE` and `NOTICE`) are word-for-word copies of `app/how.html#terms`; the README's top table and Board report picture follow the Nonprofit Policy Builder README. When the terms change, update all three. When the report's look changes, retake `assets/board-report.png` (1440×1100) and `assets/board-report-full-page.png` (full height) with the sample loaded.

## Data model

```js
state = {
  schemaVersion: 2,
  organization: { name, sector, reportingPeriod,
                  preparers: [{ name, title }] },   // up to 10; title = title or department
  risks: [{ uid, libraryId?, title, category, technical, businessImpact, boardQuestion,
            recommendation, cost, effort, likelihood (1-5), impact (1-5),
            status ("Open"|"In progress"|"Accepted"|"Mitigated"), owner, targetDate (shown as "Due date"), notes,
            nist: [..], cis: [..] }]
}
```

Schema 1 files (one `preparedBy` string) still import: `validateAssessment()` turns it into the first person's name. If you change the schema, bump `schemaVersion`, update `validateAssessment()`, regenerate `sample-data/sample-assessment.json`, and add a test.

## Scoring rules

Score = likelihood × impact. Bands: Critical 20–25, High 12–19, Medium 6–11, Low 1–5. Overall cyber risk level = rating of the highest open (non-Mitigated) risk. Never call it "posture" on screen: users are not IT people. The brief requires: No MFA → High, No Backups → Critical, No Training → Medium — a test enforces this.

## Writing style for issue library text

- `businessImpact`: one or two sentences, plain English, consequences for mission/donors/money/reputation. No jargon or acronyms without explanation.
- `boardQuestion`: a question a director could ask management verbatim.
- `recommendation`: concrete, budget-aware for small nonprofits.
- Framework IDs: NIST CSF 2.0 format `XX.YY-NN` (tests check this); CIS Controls v8.1 safeguard numbers.

## Commands

```bash
npm test                               # or: node --test tests/risk-engine.test.js
python3 -m http.server 8000 --directory app   # optional local server
```

## Before finishing a change

- Run the tests.
- Open `app/index.html`, click **Load sample nonprofit**, check every tab and the browser console (CSP violations show there).
- Check Print preview of the Board Report, including where pages break (no heading left alone at the bottom of a page).
- Keep accessibility: labeled inputs, keyboard-navigable tabs, ratings never conveyed by color alone (badges carry text).
- Update `HANDOFF.md` with every change: it records where the work stands (current state, a dated log, open items). It is ignored by Git and stays on this computer, so private notes go there, never in this file.
