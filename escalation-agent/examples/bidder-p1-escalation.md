# Example: Bidder P1 budget cap alert

## Input

**Trigger:** User says "Escalate: BidderCache.BudgetMaxCountsCappedTooOften_DC_P1"

**Thread context (abbreviated):**
- Alert: `BidderCache.BudgetMaxCountsCappedTooOften_DC_P1`
- Impact: Budget caps triggering too frequently in DC, potential delivery impact
- Investigation: budget team notified, awaiting root cause
- Parent message has `escalated` reaction

## Rules applied

- Severity: P1 → `dev-oncall`, Jira required, notify on-call
- Domain: `bidder` → route to `dev-oncall`, Jira project `OPS`
- Trigger: `reaction: escalated` + severity P1
- Mode: `approval` → draft first

## Draft output

### Slack (to `#dev-oncall`)

```
:rotating_light: Escalation — BidderCache.BudgetMaxCountsCappedTooOften_DC_P1 (P1)

Impact: Budget caps firing too often in DC; possible delivery degradation
Status: Escalated — budget team notified, root cause pending
Thread: https://slack.example/archives/C123/p789

Actions proposed:
- Post to #dev-oncall
- Jira: OPS-7892 (new Incident)
- Notify: on-call rotation
```

### Thread confirmation (after approval)

```
Escalated to #dev-oncall and created OPS-7892. Budget team already engaged; on-call notified for tracking.
```
