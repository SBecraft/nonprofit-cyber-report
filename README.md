# Nonprofit Cyber Report

**Board-level cyber risk reporting for nonprofits: a free plain-English risk report for your board, no IT experience needed.**

<table>
  <tr>
    <td><strong>Live site</strong></td>
    <td><a href="https://nonprofit-cyber-report.pages.dev">nonprofit-cyber-report.pages.dev</a> (coming soon)</td>
    <td rowspan="4" valign="middle" align="center"><a href="#terms-of-use">Terms of Use</a></td>
  </tr>
  <tr><td><strong>Version</strong></td><td>1.0.0</td></tr>
  <tr><td><strong>Download</strong></td><td><a href="#download-the-app">Get the app</a></td></tr>
  <tr><td><strong>Report</strong></td><td><a href="../../issues">A problem</a> · <a href="SECURITY.md">A security flaw in the app</a></td></tr>
</table>

<table>
  <tr>
    <td valign="middle"><a href="assets/board-report-full-page.png"><img src="assets/board-report.png" width="640" alt="The Nonprofit Cyber Report Board report for a fictional food bank: overall cyber risk level Critical Risk, the executive summary, counts by rating and the top risks"></a></td>
    <td valign="middle" align="center"><em>The Board Report with its sample answers.</em><br><em>The sample organization is fictional.</em><br><br><strong>Click the picture to see the whole page.</strong></td>
  </tr>
</table>

Nonprofit boards are legally and ethically responsible for overseeing risk, but most directors are not technologists. A finding like *"No MFA on M365 tenant"* means little in a boardroom. *"One stolen password lets a criminal redirect donations or impersonate our executive director"* means a lot.

This tool translates technical cybersecurity issues into **business impact language**, scores them on a standard likelihood × impact matrix, and generates a printable **Board Risk Report**.

---

<a id="contents"></a>**Contents:** [Features](#features) · [Privacy & security by design](#privacy--security-by-design) · [Saving your work](#saving-your-work) · [Search engines and AI crawlers](#search-engines-and-ai-crawlers) · [Download the app](#download-the-app) · [Running it locally](#running-it-locally) · [Workflow](#workflow) · [Scoring](#scoring) · [Project structure](#project-structure) · [How it was built](#how-it-was-built) · [Tools used](#tools-used) · [Limitations](#limitations) · [Terms of Use](#terms-of-use) · [License](#license)

---

## Features

- **Issue library** of 14 common nonprofit findings, shown as a checklist grouped under plain headings, each pre-translated into plain language with a board question, recommendation, cost/effort estimate, and mappings to **NIST CSF 2.0** and **CIS Controls v8.1**
- **Custom issues** for anything not in the library
- **Risk register** with editable likelihood, impact, owner, due date and status (Open / In progress / Accepted / Mitigated)
- **Risk dashboard**: overall cyber risk level, every open risk with its owner, due date and any gaps, 5×5 heat map
- **Board Risk Report**: executive summary, top 5 risks, heat map, recommended board actions with estimated costs in dollars, a proposed resolution with blanks to fill in at the meeting, questions directors should ask, accepted risks, risks already fixed, board review sign-off lines, a framework-mapping appendix, and a list of free and low-cost help for nonprofits
- **Print / Save as PDF** and **download as standalone HTML**
- **Export / import** assessments as JSON

## Privacy & security by design

There is **no backend server**. Everything runs in the browser.

| Control | How |
|---|---|
| No data leaves the device | Content-Security-Policy `connect-src 'none'` blocks all network requests from scripts |
| No third-party code | No CDNs, frameworks, fonts or analytics; all assets are local |
| Nothing stored | The app uses **no browser storage** (no cookies, localStorage or IndexedDB); work is kept only in a file the user exports |
| Untrusted input handled safely | Imported JSON is validated, size-limited and sanitized; all user text is HTML-escaped before rendering |
| Exports flagged as sensitive | The UI reminds users that exported assessments describe weaknesses and should be stored securely |
| Code checked automatically | GitHub CodeQL and Semgrep code scanning on every change, secret scanning with push protection, Dependabot alerts (including malware alerts), and private vulnerability reporting (see [`SECURITY.md`](SECURITY.md)) |
| Hosting headers | On Cloudflare, `app/_headers` adds a strict CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, a restrictive `Permissions-Policy` and `Cross-Origin-Opener-Policy: same-origin`, and removes Cloudflare's default `Access-Control-Allow-Origin: *`. Cloudflare's own `Report-To`/`NEL` error reporting can't be removed on a `pages.dev` address |
| Tested (December 7, 2026) | Script injection into every text box and every imported field (63 of 63 and 7 of 7, checked on every tab, the print tab and the downloaded report); OWASP ZAP active scan (local) and baseline scan (live): no weaknesses in the app; live site A+ on SecurityHeaders.com, Mozilla HTTP Observatory (135) and Qualys SSL Labs, Lighthouse Best Practices 100; Semgrep (130 rules) and CodeQL: only false alarms, closed with reasons. Details: help page, [Security](app/how.html#security) |

## Saving your work

The app saves nothing. An assessment exists only in the open browser tab: **closing or refreshing the tab erases it.** If you try to close or refresh after typing, the browser asks you to confirm first.

- **Export assessment (.json)**, in the "Save your work" section on the Organization tab (and at the bottom of the Assess, Risk register and Dashboard tabs, and beside the Board report's print button), downloads a file with everything you entered. **Import assessment (.json)** opens it again later, so you can pick up where you left off.
- The file works anywhere: in another browser, on another computer, for a colleague, or next year, when you can import this year's file and update it instead of starting over.
- Export whenever you stop, and again after big changes.
- The file lists your organization's security weaknesses. Store it in your organization's account, not a personal one, and share it only with people who need it.

## Search engines and AI crawlers

- **`robots.txt`** lets search engines and AI search tools list the site, and asks AI training crawlers (such as GPTBot, ClaudeBot, Google-Extended and CCBot) not to copy it. It is a request, not a security control, and it lists no private paths, because the site has none. The crawlers that build share previews are allowed.
- **`sitemap.xml`** lists the site's two pages for search engines. `robots.txt` points to it with a `Sitemap:` line.

## Download the app

You can keep your own copy of the app on your computer. It's free, needs no installation and works without an internet connection. Use this if your organization doesn't allow staff to use websites or online tools for this kind of work.

1. Go to the [latest release](../../releases/latest).
2. Under **Assets**, download `nonprofit-cyber-report-<version>.zip` (for example, `nonprofit-cyber-report-1.0.0.zip`). It holds only the app, plus the `LICENSE`, `NOTICE` and `TERMS-OF-USE` files. You don't need the **Source code** files that GitHub adds to every release.
3. Unzip the file.
4. Open the `app` folder and double-click `index.html`. The app opens in your browser. To see an example, click **Load sample nonprofit**.

**Optional: check the download.** Each release lists the zip's SHA-256 hash. If your copy's hash matches, the file hasn't been changed. On Windows, run `certutil -hashfile nonprofit-cyber-report-1.0.0.zip SHA256` in Command Prompt; on a Mac, run `shasum -a 256 nonprofit-cyber-report-1.0.0.zip` in Terminal.

A downloaded copy doesn't update itself. To check for a newer version, compare the version number in the app's footer with the latest release.

A downloaded copy works like the website: it never saves your assessment or sends it over the internet. To keep your work, use **Export assessment (.json)** and later **Import assessment (.json)**. Some of the site's security settings are sent by the web host, so they don't apply to a copy on your computer; the ones built into the page, including the block on sending anything over the internet, still do.

## Running it locally

The app needs no build step and no server.

- **Quickest:** open the `app` folder and double-click `index.html`. The app opens in a browser tab.
- **Closer to the live site:** serve the folder locally, then open http://localhost:8000:

  ```bash
  cd app
  python3 -m http.server 8000
  ```

The security headers in `app/_headers` are sent by Cloudflare, so they only apply on the live site. A local copy still never saves your assessment or sends it over the internet.

## Workflow

1. **Organization** – name, sector (choose a type of nonprofit or type your own), the people preparing the report, reporting period
2. **Assess** – tick the issues that apply (or add custom ones)
3. **Risk register** – tailor likelihood/impact, assign owners, due dates and statuses
4. **Dashboard** – review the overall cyber risk level, open risks and heat map
5. **Board report** – print to PDF or download for the board packet

## Scoring

**Score = Likelihood (1–5) × Impact (1–5)**

| Rating | Score | Board expectation |
|---|---|---|
| Critical | 20–25 | Requires board attention now |
| High | 12–19 | Board should track until resolved |
| Medium | 6–11 | Management handles; report progress |
| Low | 1–5 | Accept or monitor |

See [`assets/methodology.md`](assets/methodology.md) for the full scales and rationale.

## Project structure

**Only `app/` is deployed. Everything else stays in the repository.**

```
nonprofit-cyber-report/
├── app/                        # Everything needed to run the app
│   ├── index.html              # The app (open this)
│   ├── how.html                # Help page: scoring, privacy, security, terms, license
│   ├── css/styles.css          # Styles, incl. print stylesheet for the report
│   ├── favicon.ico, favicon.svg, apple-touch-icon.png  # Browser tab and home-screen icons
│   ├── Nonprofit_Cyber_Report_Walkthrough.mp4  # 2-minute how-to video on the Organization tab
│   ├── Nonprofit_Cyber_Report_Walkthrough.vtt  # Its captions
│   ├── walkthrough-poster.png  # The video's first picture before it plays
│   ├── _headers                # Security headers for the website host (Cloudflare Pages)
│   ├── robots.txt              # Lets search engines list the site; asks AI training crawlers to stay out
│   ├── sitemap.xml             # Lists the site's two pages for search engines
│   └── js/
│       ├── risk-engine.js      # Pure logic: issue library, scoring, validation (testable in Node)
│       └── app.js              # UI: tabs, forms, register, dashboard, report
├── coming-soon/                # Placeholder page for the website until the app is published
├── .github/ISSUE_TEMPLATE/     # Forms for reporting a problem or suggesting an improvement
├── .github/workflows/semgrep.yml  # Semgrep code scan on every push
├── assets/
│   ├── methodology.md          # Risk scales, mappings, limitations
│   ├── board-report.png        # README picture: top of the sample Board report
│   └── board-report-full-page.png  # The whole sample Board report
├── sample-data/
│   └── sample-assessment.json  # Fictional nonprofit to demo Import
├── tests/risk-engine.test.js   # Unit tests (Node built-in test runner)
├── .gitignore
├── CLAUDE.md                   # Guidance for Claude Code when working on this repo
├── LICENSE                     # Nonprofit Cyber Report License
├── NOTICE                      # Framework attributions; not an audit opinion
├── package.json                # `npm test` shortcut (no dependencies)
├── README.md
├── SECURITY.md                 # How to report a security problem
└── TERMS-OF-USE                # Terms of Use as a plain-text file, for the release package
```

## How it was built

Nonprofit Cyber Report was conceived, designed, and developed by the creator as a GRC project to help nonprofit boards understand and oversee cybersecurity risk. The creator defined the application's purpose, scope, user experience, scoring method, issue library, plain-language business impact text, framework mappings, report layout, and security requirements.

**Claude Code**, Anthropic's AI coding assistant, was used as a development tool to help implement the application. It assisted with coding tasks, drafting issue and report text, reviewing code, and identifying potential issues.

[`CLAUDE.md`](CLAUDE.md) provides standing instructions for the AI assistant, including security requirements such as escaping all input, avoiding inline scripts, and never loading external resources. These guardrails help maintain the application's security design during future development.

AI-generated code and content were treated as drafts. The creator reviewed, edited, tested, and approved all code, issue text, scoring rules, framework mappings, and security controls before publication. Final decisions regarding application design, content, framework alignment, and security requirements were made by the creator.

## Tools used

- **Visual Studio Code:** code editor.
- **Claude Code:** AI coding assistant used in the terminal to help write and review the code and draft content.
- **Git:** version control for every change.
- **GitHub CLI (`gh`):** command-line tool for working with the GitHub repository, releases and settings.
- **Piper TTS** (en_US-lessac-medium voice): the walkthrough video narration (non-commercial use only; see NOTICE).
- **FFmpeg:** put the walkthrough video together from the app's screenshots and the narration.

## Limitations

- Ratings are indicative, based on self-assessment; they are **not an audit opinion**.
- The issue library is a starting point and should be reviewed against the organization's context.
- Framework references are for orientation; verify against the current published frameworks.
- **The framework mappings show alignment, not compliance or certification.**
- No tool can prevent every incident. Your organization is responsible for its own security decisions.

## Terms of Use

Last updated: December 6, 2026

By using Nonprofit Cyber Report, you agree to these terms.

- **Free to use.** The app is free for individuals and nonprofit organizations, for internal use, under the Nonprofit Cyber Report License (see [License](#license)).
- **Indicative ratings, not an audit.** Risk ratings are based on your own self-assessment. They are not an audit opinion or professional advice, and may not reflect every risk your organization faces. Have qualified professionals validate them before relying on them.
- **Your assessment and reports.** The app doesn't send or save what you enter. Once you export, print or save a report or assessment, keeping it safe is your responsibility.
- **Provided as is.** The app and its reports are provided as is, without warranty of any kind. They may change, contain errors, or stop being available at any time.
- **Limitation of liability.** To the fullest extent the law allows, SBecraft is not liable for any loss or damage arising from your use of the app or the reports it produces.
- **Changes to these terms.** These terms may be updated. The date at the top shows the latest version.

Questions? [Report a problem](../../issues).

## License

Nonprofit Cyber Report © 2026 SBecraft. Free for individuals and nonprofit organizations to use for internal purposes under the Nonprofit Cyber Report License; other uses need written permission. See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). To report a security problem, see [`SECURITY.md`](SECURITY.md).

<p align="center"><a href="#nonprofit-cyber-report">↑ Back to top</a></p>
