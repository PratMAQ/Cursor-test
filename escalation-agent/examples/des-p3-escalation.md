# Example: DES P3 alert escalated to SME

## Input

**Trigger:** User says "Escalate this thread — DES.ErrorsPerSecond.WarningActionRequired_P3, no SME response in 2h."

**Thread context (abbreviated):**
- Parent in `#dev-prod-issues` with link to `#dev-prod-issues-gronc`
- Alert: `DES.ErrorsPerSecond.WarningActionRequired_P3`
- Investigation: error rate spike on DES cluster, within warning threshold
- Last update 2.5h ago; someone asked for SME review, no reply
- Reactions: none on parent

## Rules applied

- Severity: P3 → `dev-prod-issues-gronc`, Jira optional
- Domain: `des` → route to `dev-oncall`, Jira project `OPS`
- Trigger: `no_response` (2h threshold exceeded)
- Mode: `approval` → draft first

## Draft output

### Slack (to `#dev-oncall`)

```
:rotating_light: Escalation — DES.ErrorsPerSecond.WarningActionRequired_P3 (P3)

Impact: DES error rate elevated; warning threshold breached, no SME response
Status: Investigating — stalled 2.5h awaiting SME
Thread: https://slack.example/archives/C123/p456

Actions proposed:
- Post to #dev-oncall
- Jira: OPS-7891 (new Incident)
- Notify: @des-oncall
```

### Jira draft

| Field | Value |
|-------|-------|
| Project | OPS |
| Type | Incident |
| Priority | Medium |
| Summary | DES.ErrorsPerSecond.WarningActionRequired_P3 — escalated from Slack |
| Labels | escalation-agent, production-alert, des |
| Description | Error rate spike on DES cluster. Warning threshold breached. SME requested in thread 2.5h ago with no response. Thread: {link} |

### Thread confirmation (after approval)

```
Escalated to #dev-oncall and created OPS-7891. Pinged @des-oncall for SME review.
```
