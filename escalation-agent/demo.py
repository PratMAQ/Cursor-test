#!/usr/bin/env python3
"""Simulated escalation agent demo (no Slack/Jira MCP required)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from textwrap import indent

# Sample thread modeled on a real #dev-prod-issues alert pattern
THREAD = {
    "parent_channel": "#dev-prod-issues",
    "thread_channel": "#dev-prod-issues-gronc",
    "alert": "DES.ErrorsPerSecond.WarningActionRequired_P3",
    "severity": "P3",
    "posted_at": "2026-06-01 09:14 IST",
    "reactions": [],
    "messages": [
        ("09:14", "PagerDuty", "Alert: DES.ErrorsPerSecond.WarningActionRequired_P3 — error rate 12/s (threshold 10/s)"),
        ("09:18", "alice", "Checking DES cluster metrics. Looks like a transient spike on shard-3."),
        ("09:31", "bob", "Spike still elevated. Can someone from DES SME take a look?"),
        ("09:45", "alice", "Metrics show gradual decline but still above warning threshold."),
        ("11:52", "you", "Escalate this thread — no SME response in 2h."),
    ],
}

RULES = {
    "mode": "approval",
    "domain": "des",
    "slack_target": "#dev-oncall",
    "jira_project": "OPS",
    "jira_priority": "Medium",
}


@dataclass
class EscalationDraft:
    alert: str
    severity: str
    impact: str
    status: str
    triggers: list[str]
    slack_target: str
    jira_key: str
    notify: str


def hr(title: str) -> None:
    print(f"\n{'─' * 60}")
    print(f"  {title}")
    print(f"{'─' * 60}\n")


def step_read_thread() -> None:
    hr("Step 1 · Read Slack thread")
    print(f"  Parent:  {THREAD['parent_channel']}")
    print(f"  Thread:  {THREAD['thread_channel']}")
    print(f"  Alert:   {THREAD['alert']}")
    print(f"  Posted:  {THREAD['posted_at']}")
    print(f"  Reactions: {THREAD['reactions'] or '(none)'}")
    print()
    for ts, author, text in THREAD["messages"]:
        print(f"  [{ts}] {author}: {text}")


def step_summarize() -> dict:
    hr("Step 2 · Summarize")
    summary = {
        "alert": THREAD["alert"],
        "severity": THREAD["severity"],
        "impact": "DES error rate above warning threshold (12/s vs 10/s); possible data pipeline degradation",
        "participants": ["alice", "bob", "PagerDuty"],
        "tried": ["Checked DES cluster metrics", "Identified shard-3 spike", "Requested SME review"],
        "status": "Investigating — stalled ~2h awaiting DES SME",
        "last_update": "09:45 IST (2h 7m ago)",
    }
    for key, val in summary.items():
        if isinstance(val, list):
            print(f"  {key}:")
            for item in val:
                print(f"    • {item}")
        else:
            print(f"  {key}: {val}")
    return summary


def step_apply_rules(summary: dict) -> EscalationDraft:
    hr("Step 3 · Apply rules.yaml")
    triggers = ["explicit_request", "no_response (>2h)"]
    print(f"  guardrails.mode     → {RULES['mode']}")
    print(f"  severity match      → {summary['severity']} (Medium)")
    print(f"  domain match        → {RULES['domain']} (keyword: DES)")
    print(f"  triggers fired      → {', '.join(triggers)}")
    print(f"  route slack         → {RULES['slack_target']}")
    print(f"  route jira          → {RULES['jira_project']} / Incident / {RULES['jira_priority']}")
    print(f"  action              → DRAFT (approval mode — waiting for your OK)")

    return EscalationDraft(
        alert=summary["alert"],
        severity=summary["severity"],
        impact=summary["impact"],
        status=summary["status"],
        triggers=triggers,
        slack_target=RULES["slack_target"],
        jira_key="OPS-7891",
        notify="@des-oncall",
    )


def step_draft(draft: EscalationDraft) -> None:
    hr("Step 4 · Draft escalation (awaiting approval)")

    slack_msg = f"""\
🚨 Escalation — {draft.alert} ({draft.severity})

Impact: {draft.impact}
Status: {draft.status}
Thread: https://slack.example/archives/C123/p456

Actions proposed:
• Post to {draft.slack_target}
• Jira: {draft.jira_key} (new Incident)
• Notify: {draft.notify}"""

    jira_desc = f"""\
h2. Summary
{draft.alert} escalated from Slack production alert thread.

h2. Impact
{draft.impact}

h2. Investigation so far
* Checked DES cluster metrics — transient spike on shard-3
* Error rate 12/s vs 10/s warning threshold
* SME requested at 09:31, no response after 2h

h2. Thread
https://slack.example/archives/C123/p456

h2. Labels
escalation-agent, production-alert, des"""

    print("  ┌─ Slack draft → #dev-oncall " + "─" * 28 + "┐")
    print(indent(slack_msg, "  │ "))
    print("  └" + "─" * 58 + "┘")

    print("\n  ┌─ Jira draft → OPS-7891 " + "─" * 33 + "┐")
    print(f"  │  Project:   {RULES['jira_project']}")
    print(f"  │  Type:      Incident")
    print(f"  │  Priority:  {RULES['jira_priority']}")
    print(f"  │  Summary:   {draft.alert} — escalated from Slack")
    print("  │  Description:")
    for line in jira_desc.splitlines():
        print(f"  │    {line}")
    print("  └" + "─" * 58 + "┘")

    print("\n  ⏸  Approval required. Reply 'approve' to execute, or edit the draft.")


def step_execute(draft: EscalationDraft) -> None:
    hr("Step 5 · Execute (simulated — user approved)")
    actions = [
        f"Posted escalation summary to {draft.slack_target}",
        f"Created Jira {draft.jira_key} (Incident, Medium priority)",
        f"Pinged {draft.notify} in {draft.slack_target}",
        "Added ↗️ escalated reaction on parent message in #dev-prod-issues",
    ]
    for i, action in enumerate(actions, 1):
        print(f"  [{i}/4] ✓ {action}")

    hr("Step 6 · Confirm in original thread")
    confirmation = (
        f"Escalated to {draft.slack_target} and created {draft.jira_key}. "
        f"Pinged {draft.notify} for SME review."
    )
    print(f"  [{THREAD['messages'][-1][0]}] escalation-agent: {confirmation}")


def main() -> None:
    print("╔══════════════════════════════════════════════════════════╗")
    print("║           ESCALATION AGENT — LIVE DEMO (simulated)       ║")
    print("╚══════════════════════════════════════════════════════════╝")
    print(f"\n  Run at: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}")
    print("  MCP status: Slack ✗  Jira ✗  (using simulated data)")

    step_read_thread()
    summary = step_summarize()
    draft = step_apply_rules(summary)
    step_draft(draft)
    step_execute(draft)

    print("\n" + "═" * 60)
    print("  Demo complete. Connect Slack + Atlassian MCP for live runs.")
    print("═" * 60 + "\n")


if __name__ == "__main__":
    main()
