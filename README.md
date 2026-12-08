# Nonprofit Cyber Report

**Board-level cyber risk reporting for nonprofits: a free plain-English risk report for your board, no IT experience needed.**

<table>
  <tr>
    <td><strong>Live site</strong></td>
    <td><a href="https://nonprofit-cyber-report.pages.dev">nonprofit-cyber-report.pages.dev</a></td>
    <td rowspan="4" valign="middle" align="center"><a href="#terms-of-use">Terms of Use</a></td>
  </tr>
  <tr><td><strong>Version</strong></td><td>1.0.0</td></tr>
  <tr><td><strong>Download</strong></td><td><a href="#download-the-app">Get the app</a></td></tr>
  <tr><td><strong>Report</strong></td><td><a href="../../issues">A problem</a> · <a href="SECURITY.md">A security flaw in the app</a></td></tr>
</table>

> **Self-assessment, not an audit.** Ratings come from your own answers. Have a qualified professional check them before relying on them.

<table>
  <tr>
    <td valign="middle"><a href="assets/board-report-full-page.png"><img src="assets/board-report.png" width="640" alt="The Nonprofit Cyber Report Board report tab for a fictional food bank: the Print / Save as PDF, Download report and Export assessment buttons, then the report with overall cyber risk level Critical Risk, the executive summary, counts by rating and the top risks"></a></td>
    <td valign="middle" align="center"><em>The Board Report with its sample answers.</em><br><em>The sample organization is fictional.</em><br><br><strong>Click the picture to see the whole page.</strong></td>
  </tr>
</table>

---

<a id="contents"></a>**Contents:** [Why&nbsp;it&nbsp;exists](#why-it-exists) · [What&nbsp;it&nbsp;does](#what-it-does) · [Works&nbsp;on&nbsp;any&nbsp;device](#works-on-any-device) · [Framework&nbsp;mappings](#framework-mappings) · [Privacy](#privacy) · [Search&nbsp;engines&nbsp;and&nbsp;AI&nbsp;crawlers](#search-engines-and-ai-crawlers) · [Security](#security) · [Using&nbsp;the&nbsp;app](#using-the-app) · [Download&nbsp;the&nbsp;app](#download-the-app) · [Running&nbsp;it&nbsp;locally](#running-it-locally) · [Project&nbsp;structure](#project-structure) · [How&nbsp;it&nbsp;was&nbsp;built](#how-it-was-built) · [Tools&nbsp;used](#tools-used) · [Limitations](#limitations) · [Terms&nbsp;of&nbsp;Use](#terms-of-use) · [License](#license)

---

## Why it exists

Nonprofit boards are legally and ethically responsible for overseeing risk, but most directors are not technologists. A finding like *"No MFA on M365 tenant"* means little in a boardroom. *"One stolen password lets a criminal redirect donations or impersonate our executive director"* means a lot.

Nonprofit Cyber Report translates technical cybersecurity problems into **business impact language**, scores them on a standard likelihood × impact matrix, and produces a printable **Board Risk Report** that directors can read before the meeting and act on at it. It is free, needs no IT experience, and nothing you enter leaves your browser.

## What it does

You work through five tabs, in order:

| Tab | What you do |
|---|---|
| **1. Organization** | Enter the organization's name, its sector (choose a type of nonprofit or type your own), the people preparing the report and the reporting period. Or load the sample nonprofit to see how it works |
| **2. Assess** | Tick the security problems that apply, from a checklist of 14 common nonprofit problems grouped under plain headings, and add your own for anything not listed |
| **3. Risk register** | Adjust each problem's likelihood and impact, and give it an owner, a due date and a status (Open, In progress, Accepted or Mitigated) |
| **4. Dashboard** | See the overall cyber risk level and why, every open risk most serious first with any gaps (no owner, no due date, past due), and a 5×5 heat map |
| **5. Board report** | Print it, save it as a PDF, or download it as a single web page |

**Every problem comes pre-written in plain English:** what it means for the organization (donors, money, mission, reputation), a question a director could ask management word for word, a budget-aware recommendation with an estimated cost and time to put in place, and its links to two security standards.

**The Board Risk Report** has an executive summary with the overall cyber risk level, the top 5 risks, the heat map, recommended board actions with estimated costs in dollars, a proposed resolution with blanks to fill in at the meeting, questions directors should ask, risks formally accepted, risks already fixed, board review sign-off lines, an appendix with the full risk register and framework mapping, and a list of free and low-cost help for nonprofits. Printed, it has page numbers and the organization's name in the footer, and the summary on page 1.

**Scoring.** Score = Likelihood (1–5) × Impact (1–5).

| Rating | Score | Board expectation |
|---|---|---|
| Critical | 20–25 | Requires board attention now |
| High | 12–19 | Board should track until resolved |
| Medium | 6–11 | Management handles; report progress |
| Low | 1–5 | Accept or monitor |

The overall cyber risk level is the rating of the most serious risk that isn't fixed yet, not an average: one serious gap is enough for an attacker to get in. See [`assets/methodology.md`](assets/methodology.md) for the full scales and rationale.

**Getting the report out:**
- **Print / Save as PDF** opens the report in a new tab and brings up the browser's print dialog, so the assessment tab is left as it was.
- **Download report (.html)** saves the report as a single web page that opens in any browser without an internet connection, for showing on a screen at the meeting. The lines to fill in and sign appear only when it is printed.
- **Export assessment (.json)** saves your answers (not the report) so you can pick up where you left off. See [Privacy](#privacy).

**Nonprofit-specific content** that corporate checklists usually miss: donation and payment redirection by email, former staff and volunteer accounts left active, shared admin logins, spoofed email from the executive director, vendors that hold donor data, cyber insurance, and who on the board is accountable for cybersecurity.

## Works on any device

- **Computers, tablets and phones.** The app works in any up-to-date browser. On a narrow screen the layout stacks, and the risk register scrolls sideways with the problem names kept in view. For printing the report, a computer is easier.
- **Light and dark mode.** Both pages follow your device's light or dark setting.
- **Accessibility.** Every field has a label, the tabs work with the arrow keys and Home and End, ratings are always written in words as well as shown in color, and the "Watch larger" button tells screen readers whether it is on. The app has not yet been formally tested for accessibility (with a screen reader or against the WCAG guidelines). If something doesn't work for you, please [report it](../../issues).

## Framework mappings

Every problem in the checklist is mapped to the **NIST Cybersecurity Framework (CSF) 2.0** and the **CIS Critical Security Controls v8.1**. The app shows them under "Security standards" beside each problem, and the report's appendix lists them for every risk.

| Problem | Default rating | NIST CSF 2.0 | CIS Controls v8.1 |
|---|---|---|---|
| No multi-factor authentication (MFA) | High | PR.AA-03 | 6.3 · 6.5 |
| No tested, offline backups | Critical | PR.DS-11 · RC.RP-03 | 11.2 · 11.4 · 11.5 |
| No security awareness training | Medium | PR.AT-01 | 14.1 · 14.2 |
| Systems not kept up to date | High | ID.RA-01 · PR.PS-02 | 7.3 · 7.4 |
| Unsupported (end-of-life) software in use | High | ID.AM-02 · PR.PS-02 | 2.2 |
| No incident response plan | High | ID.IM-04 · RS.MA-01 | 17.1 · 17.4 |
| Shared or excessive admin accounts | High | PR.AA-05 | 5.1 · 5.4 |
| Former staff and volunteer accounts still active | Medium | PR.AA-01 | 5.3 · 6.2 |
| No endpoint protection on devices | High | DE.CM-09 | 10.1 |
| Sensitive data not inventoried or encrypted | High | ID.AM-07 · PR.DS-01 | 3.2 · 3.6 |
| Vendors not reviewed for security | Medium | GV.SC-07 | 15.1 · 15.4 |
| Email domain not protected from spoofing | High | PR.PS-01 | 9.5 |
| No one accountable for cybersecurity | Medium | GV.RR-02 · GV.OV-01 | — |
| No cyber insurance (or coverage unknown) | Medium | GV.RM-04 | — |

**The framework mappings show alignment, not compliance or certification.** Mappings are kept by hand in the app's code. The app never fetches framework data.

## Privacy

- **Nothing is saved.** An assessment exists only in the open browser tab: no cookies, no local storage, no database. **Closing or refreshing the tab erases it**, and the browser asks you to confirm first.
- **Nothing is sent.** No server, accounts or logins. The app makes no network calls and loads no outside fonts, analytics or trackers. Its own security policy blocks every outgoing connection.
- **Keep your work in a file.** **Export assessment (.json)**, in "Save your work" on the Organization tab (and at the bottom of the other tabs, and beside the Board report's print button), downloads a file with everything you entered. **Import assessment (.json)** opens it again later, in any browser, on any computer, or next year to update instead of starting over. Export whenever you stop.
- **After you export, print or save, your devices take over.** The exported file and the report list your organization's security weaknesses. Store them in your organization's account, not a personal one, and share them only with people who need them.
- **You can check this yourself.** Open the browser's developer tools, clear the Network tab, then use the app. No new requests appear. Entries from browser extensions aren't the app; a private window usually turns extensions off.

Like every website, the host that delivers the page (Cloudflare) sees visitors' IP addresses. If a page fails to load, the visitor's browser may also send Cloudflare a short error report. It never receives anything typed into the app.

## Search engines and AI crawlers

- **`robots.txt`** lets search engines and AI search tools list the site, and asks AI training crawlers (such as GPTBot, ClaudeBot, Google-Extended and CCBot) not to copy it. It is a request, not a security control, and it lists no private paths, because the site has none. The crawlers that build share previews are allowed.
- **`sitemap.xml`** lists the site's two pages for search engines. `robots.txt` points to it with a `Sitemap:` line.

## Security

The app is a security tool, so it follows the practices it recommends:

- **Output escaping:** everything typed or imported is shown as plain text and can never run as code.
- **Untrusted imports:** an imported file is size-limited (1 MB, 500 risks), checked field by field and cleaned before the app uses it.
- **Strict Content Security Policy** (in the pages and in `app/_headers`): only the app's own two script files run. Inline and injected scripts are refused, outgoing connections and form submissions are blocked, and the app can't be embedded in another site. A downloaded report has no scripts and its own policy blocks it from loading anything.
- **No third-party code:** no outside scripts, fonts or libraries, so there's no supply chain to tamper with.
- **Other headers** on Cloudflare: HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, a restrictive `Permissions-Policy` and `Cross-Origin-Opener-Policy: same-origin`. Cloudflare's default `Access-Control-Allow-Origin: *` is removed. Its `Report-To` and `NEL` error-reporting headers can't be removed on a `pages.dev` address.
- **Code checked automatically:** GitHub CodeQL and Semgrep scan every change, secret scanning with push protection blocks passwords and keys, Dependabot alerts (including malware alerts) are on, and security problems can be reported privately.

**Testing** (November 30 to December 7, 2026, on the live site on Cloudflare unless noted):

- **Dependencies** (December 7, 2026): none. The app has no third-party code, libraries, fonts or runtime packages and makes no network calls.
- **CodeQL** (GitHub code scanning, since November 30, 2026): scans the JavaScript on every push. First analysis: 87 rules, two alerts about `Math.random()` making internal row IDs. Those IDs protect nothing, so both were closed as false positives.
- **Semgrep 1.188.0** (GitHub Action, since December 7, 2026): 130 rules (JavaScript, XSS, security audit, secrets, OWASP Top Ten) on every push, with metrics off. First scan: one alert, `raw-html-concat` on the HTML that builds the print tab. Every value in it is escaped first, so it was closed as a false positive. It runs on GitHub because Windows Smart App Control blocks Semgrep's unsigned files on the development computer.
- **Script injection** (December 7, 2026, local copy): seven payloads (the Policy Builder's five, plus two aimed at the printed footer's CSS) in each of the 9 text boxes (63 checks), and in every field of an imported file (7 runs), checked on every tab, the print tab and the downloaded report. All passed; every payload showed as plain text. A control test with a planted, unescaped payload confirmed the check catches real injections.
- **OWASP ZAP 2.17.0 active scan** (December 7, 2026, local copy served with the site's headers): no high or medium alerts. One low alert (the local test server's version header) and two informational false alarms.
- **AI-assisted code review** (December 7, 2026, Claude Code): every place the code inserts HTML was reviewed. Every typed or imported value passes through `escapeHtml()` first; no problems found.
- **Live site header and HTTPS scans** (December 7, 2026): SecurityHeaders.com A+; Mozilla HTTP Observatory A+ (135, 12 of 12 tests passed); Qualys SSL Labs A+ on both addresses, no warnings; Google CSP Evaluator, no high-severity findings; Lighthouse Best Practices 100.
- **OWASP ZAP baseline scan of the live site** (passive only, December 7, 2026): one medium alert, Cloudflare's default `Access-Control-Allow-Origin: *`, removed in `app/_headers` the same day; otherwise the same informational notes as the local scan and a note about caching.
- **Browser checks on the live site** (December 7, 2026, Chrome): only the site's own files load, and no requests are made while using the app. There are no cookies or stored data, and answers are gone after reopening the tab. Inline scripts, inline handlers, outside scripts and outgoing connections are refused, the page can't be framed, and the host adds no scripts. All 13 served files match the repository.

**Found a problem?** Please report it privately. See [SECURITY.md](SECURITY.md).

## Using the app

1. Open the live site (https://nonprofit-cyber-report.pages.dev). No sign-up, download or login.
2. Watch the two-minute walkthrough video on the Organization tab, and open **Before you start** to see what to gather first.
3. To see how it works, click **Load sample nonprofit** and look through the tabs. When you're ready, click **Enter my organization's details** (it asks before clearing the sample).
4. Work through the tabs in order: tick the problems that apply, adjust the ratings and fill in owners and due dates on the Risk register, check the Dashboard, then print or download the Board report.
5. Click **Export assessment (.json)** whenever you stop, so you can import it and carry on later. Share the report only with people who need it.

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

## Project structure

**Only `app/` is deployed. Everything else stays in the repository.**

```
nonprofit-cyber-report/
├── app/                                        # Everything needed to run the app
│   ├── index.html                              # The app (open this)
│   ├── how.html                                # Help page: scoring, privacy, security, terms, license
│   ├── css/styles.css                          # Styles, incl. print stylesheet for the report
│   ├── js/
│   │   ├── risk-engine.js                      # Pure logic: issue library, scoring, validation (testable in Node)
│   │   └── app.js                              # UI: tabs, forms, register, dashboard, report
│   ├── favicon.ico                             # Browser tab icon for older browsers
│   ├── favicon.svg                             # Browser tab icon (light and dark mode)
│   ├── apple-touch-icon.png                    # Home-screen icon on phones and tablets
│   ├── Nonprofit_Cyber_Report_Walkthrough.mp4  # 2-minute how-to video on the Organization tab
│   ├── Nonprofit_Cyber_Report_Walkthrough.vtt  # Its captions
│   ├── walkthrough-poster.png                  # The video's first picture before it plays
│   ├── _headers                                # Security headers for the website host (Cloudflare Pages)
│   ├── robots.txt                              # Lets search engines list the site; asks AI training crawlers to stay out
│   └── sitemap.xml                             # Lists the site's two pages for search engines
├── coming-soon/                                # Placeholder page for the website until the app is published
├── .github/
│   ├── ISSUE_TEMPLATE/                         # Forms for reporting a problem or suggesting an improvement
│   └── workflows/semgrep.yml                   # Semgrep code scan on every push
├── assets/                                     # Pictures and notes used by this README
│   ├── methodology.md                          # Risk scales, mappings, limitations
│   ├── board-report.png                        # README picture: top of the sample Board report
│   └── board-report-full-page.png              # The whole sample Board report
├── sample-data/
│   └── sample-assessment.json                  # Fictional nonprofit to demo Import
├── tests/risk-engine.test.js                   # Unit tests (Node built-in test runner)
├── .gitignore                                  # Files kept out of the repository
├── CLAUDE.md                                   # Guidance for Claude Code when working on this repo
├── LICENSE                                     # Nonprofit Cyber Report License
├── NOTICE                                      # Framework attributions; not an audit opinion
├── package.json                                # `npm test` shortcut (no dependencies)
├── README.md                                   # This file
├── SECURITY.md                                 # How to report a security problem
└── TERMS-OF-USE                                # Terms of Use as a plain-text file, for the release package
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
- **puppeteer-core with headless Chrome:** browser automation used to run the script injection tests and take the README screenshots. It was installed in a temporary folder outside the project and is not part of the app.
- **Security testing tools:** see [Security](#security).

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

<p align="center"><a href="#contents">Back to Contents ↑</a></p>
