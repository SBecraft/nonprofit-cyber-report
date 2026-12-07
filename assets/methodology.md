# Risk Methodology

## Purpose

Give a nonprofit board a consistent, explainable way to understand cybersecurity risk without technical background. The method is deliberately simple: a qualitative 5×5 likelihood × impact matrix, the approach most boards already know from enterprise risk management (ERM).

## Likelihood scale (next 12 months)

| Level | Label | Meaning |
|---|---|---|
| 5 | Almost certain | Expected to happen, or already happening |
| 4 | Likely | More likely than not this year |
| 3 | Possible | Reasonable chance it happens this year |
| 2 | Unlikely | Could happen, but not expected this year |
| 1 | Rare | Unlikely to happen in the next few years |

## Impact scale

| Level | Label | Meaning for a nonprofit |
|---|---|---|
| 5 | Severe | Mission cannot be delivered; lasting reputational or financial harm |
| 4 | Major | Weeks of disruption; public notice; regulatory or grant exposure |
| 3 | Moderate | Days of disruption; some donor/client notice; moderate cost |
| 2 | Minor | Short disruption; small cost; internal only |
| 1 | Minimal | Minor inconvenience; no effect on mission or donors |

Impact considers: mission delivery, donor and client trust, financial loss, legal/regulatory exposure (e.g. breach notification laws, grant conditions), and safety of vulnerable clients.

## Rating bands

| Score | Rating | Board expectation |
|---|---|---|
| 20–25 | Critical | Requires board attention now; board-approved remediation plan and timeline |
| 12–19 | High | Board tracks until resolved |
| 6–11 | Medium | Management handles; progress reported |
| 1–5 | Low | Accept or monitor |

**Overall cyber risk level** equals the rating of the highest-scoring open risk. One critical gap makes the organization's overall level critical regardless of how many low risks are closed — this mirrors how attackers behave (they need one way in).

## Default ratings for the brief's examples

| Issue | L | I | Score | Rating | Rationale |
|---|---|---|---|---|---|
| No backups | 4 | 5 | 20 | Critical | Ransomware is the most common disruptive attack on small organizations; without backups, data loss may be permanent |
| No MFA | 4 | 4 | 16 | High | Credential theft is a leading initial access method; MFA blocks most of it |
| No training | 3 | 3 | 9 | Medium | Increases phishing success but is partly offset by other controls |

Defaults are starting points. The register lets the assessor adjust both values for the organization's context, which should be documented in the register's owner/notes.

## Risk treatment statuses

| Status | Meaning | In board summary? |
|---|---|---|
| Open | Identified, no action yet | Yes |
| In progress | Remediation underway | Yes |
| Accepted | Leadership has decided not to fix it for now and to live with the risk, usually because fixing it would cost more than the harm it could cause | Yes, and listed separately |
| Mitigated | Fixed, or improved enough that it is no longer a concern (controls in place; residual risk acceptable) | No (shown in appendix) |

## Framework alignment

Each library issue maps to:

- **NIST Cybersecurity Framework (CSF) 2.0** subcategories (e.g. `PR.AA-03`). CSF 2.0 added the **Govern** function, which is where board oversight sits (`GV.OV`, `GV.RR`).
- **CIS Critical Security Controls v8.1** safeguards (e.g. `6.3`). Most library items fall in Implementation Group 1 (IG1), the baseline recommended for small organizations.

Mappings are for orientation and audit trail; verify against the current published frameworks before formal use.

## Limitations

- Qualitative scoring is subjective; two assessors may differ by a level. Document assumptions.
- It does not quantify financial loss (for that, see FAIR — a possible extension).
- It reflects a point in time; reassess at least twice a year or after major changes.
- It is not an audit opinion or a substitute for a professional assessment.
