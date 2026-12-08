# Security Policy

Thank you for helping keep Nonprofit Cyber Report safe for the nonprofits that use it.

## Supported versions

Only the latest release is supported. Fixes go into a new release rather than into older versions.

| Version | Supported |
|---|---|
| 1.0.x (latest) | Yes |
| Older | No |

The version number is shown at the bottom of the app.

## How to report a problem

**Please report security problems privately. Do not open a public issue.**

Use GitHub's private reporting: go to this repository's **Security** tab and choose **Report a vulnerability**. Only the maintainer can see the report. You'll need a free GitHub account.

Please include:

- what the problem is and why it matters
- the steps to reproduce it, such as the exact text typed into which field or the assessment file you imported, and the browser and version you used
- any proof-of-concept you have. Keep it harmless: show that a script could run (for example, a visible message on the page). Don't show that it could cause damage.

**Please don't send a real organization's assessment.** Assessment files describe security weaknesses. Use the sample nonprofit or made-up data.

## How the code is checked

This repository uses GitHub's automatic checks:

- **Code scanning:** CodeQL and Semgrep scan every change for common security mistakes, such as text that could run as a script. Semgrep runs as a GitHub Action (`.github/workflows/semgrep.yml`) with the JavaScript, XSS, security-audit, secrets and OWASP Top Ten rule sets, and sends no usage data. Alerts from both appear in the Security tab and are reviewed; ones that turn out to be false alarms are closed with the reason recorded.
- **Secret scanning with push protection:** blocks any change that contains a password or access key.
- **Dependabot alerts, malware alerts and security updates:** the app has no outside packages, so there is nothing to check today. If one is ever added, known security problems in it are flagged and Dependabot proposes a fix, and a package reported as malicious (deliberately harmful) is flagged too.
- **Private vulnerability reporting:** the Security tab's **Report a vulnerability** button, described above.

The first CodeQL scan, on November 30, 2026, checked 87 rules. It raised two alerts about `Math.random()` creating internal row IDs. Those IDs protect nothing, so both were closed as false positives. The first Semgrep scan, on December 7, 2026, ran 130 rules and raised one alert (`raw-html-concat`) on the HTML string that builds the print tab. Every value in it is escaped first, so it was closed as a false positive.

Further tests on December 7, 2026 (script injection into every text box and imported field, OWASP ZAP active and baseline scans, browser checks and header scans of the live site, and a code review) are listed under Testing on the app's help page (`app/how.html#security`). The live site scored A+ on SecurityHeaders.com, Mozilla HTTP Observatory and Qualys SSL Labs. ZAP found one default Cloudflare header, `Access-Control-Allow-Origin: *`, which was removed in `app/_headers` the same day. Cloudflare's `Report-To` and `NEL` headers (browser error reports to Cloudflare when a page fails to load) can't be removed on a `pages.dev` address.

## What to expect

Reports are reviewed by the maintainer. Fixes are announced in the release notes and, for serious problems, as a GitHub security advisory in this repository's Security tab.
