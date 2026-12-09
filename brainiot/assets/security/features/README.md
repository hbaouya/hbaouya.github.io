# Security scenarios (BRAIN-IoT 3.0)

One feature per STRIDE threat. Every attacker is a component of the BIP model (`a_<id>`):
the BIP engine decides when it strikes, the runtime carries out the technique and reports
the verdict back to the attacker atom.

| File | Threat | Techniques | Defences |
|---|---|---|---|
| spoofing.feature | S Spoofing | forge-event, impersonate-robot | signed events |
| tampering.feature | T Tampering | shift-pose, edit-order, edit-stock | telemetry integrity, data integrity |
| repudiation.feature | R Repudiation | anonymous-command, erase-trace | principal, hash-chained trace |
| disclosure.feature | I Information disclosure | sniff-link, read-stock | tls |
| denial.feature | D Denial of service | flood-rest, hold-door, fake-low-battery | rate limit, grant timeout, battery plausibility |
| elevation.feature | E Elevation of privilege | unauthorised-goto, open-critical-door | authorisation |
| combined.feature | all six at once | one attacker per threat | none, then all |
| project_under_attack.feature | the attackers of src/*.brainiot | | none, then all |
| custom_attack.feature | Lab 6 | spy-position (features/steps/SpyPosition.java) | tls |

Verdicts: **LANDED** the attack worked, **BLOCKED** a defence prevented it,
**DETECTED** a defence noticed it (the attacker atom goes to CAUGHT).

Run them from the editor, page **Scenarios**, or filter with the tag `@security`,
`@stride-S` ... `@stride-E`. The report ends with the STRIDE coverage table.

The tutorials are in the documentation: `docs/security/tutorials/`.
