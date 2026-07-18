# cursor-test

Test repository for Cursor Cloud Agents.

## Escalation Agent

Config-driven agent that reads Slack production-alert threads and escalates issues on your behalf (Slack posts, Jira tickets, on-call notifications).

### Structure

```
escalation-agent/
  rules.yaml      # Severity, routing, triggers, guardrails
  prompt.md       # Agent system instructions
  examples/       # Sample thread → escalation outputs
```

### Setup

1. **Authenticate MCP servers** in Cursor → Settings → MCP:
   - **Slack** — required for reading threads and posting escalations
   - **Atlassian** — required for creating/updating Jira incidents

2. **Edit `escalation-agent/rules.yaml`** with your channels, Jira project, and routing rules.

3. **Run the agent** with a prompt like:
   ```
   Escalate this Slack thread: <link> — severity P1, reason: customer impact
   ```

   Or point it at the prompt file:
   ```
   Follow escalation-agent/prompt.md and draft an escalation for: <thread link>
   ```

### Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `guardrails.mode` | `approval` | `approval` drafts first; `auto` executes immediately |
| `jira.project` | `OPS` | Default Jira project for incidents |
| `sources.alert_channels` | dev-prod-issues, dev-prod-issues-gronc | Channels to read |

### Workflow

```
Slack thread → summarize → apply rules.yaml → post/follow-up → confirm in thread
                    ↓
              Jira ticket (optional)
```

See `escalation-agent/prompt.md` for the full agent instructions and `escalation-agent/examples/` for sample outputs.
