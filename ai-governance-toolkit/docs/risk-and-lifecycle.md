# Demonstration policy and lifecycle

Policy version: `demo-1`. These rules are independently authored examples for discussing product governance, not a reproduction of an institutional policy or a legal risk-classification standard.

## Matrix

| Context impact / Autonomy | Low | Medium | High |
| --- | --- | --- | --- |
| Low | Low | Medium | Medium |
| Medium | Medium | Medium | High |
| High | High | High | Restricted |

An unresolved security concern, or sensitive information transmitted externally, imposes a High floor. Restricted is never downgraded. Sensitive data alone adds privacy checks without pretending that every such use has the same legal classification.

## Independent state dimensions

Risk describes potential impact and control boundaries. The traffic-light selection simulates lifecycle status. Green does not grant approval. Yellow describes bounded trials or shadow evaluation. Red suspends operational use and requires issue handling, revalidation and appropriate review before any return to service.

Monitoring cadence is unset by default and must be selected by the user. Under Red, the result replaces routine cadence with a remediation and review requirement. No institutional time limit is embedded.

## URL contract

`v=1` stores only enumerated context, autonomy, system kind, traffic light, cadence, boolean modifiers and IDs of applicable checked items. Unknown or inapplicable selections are discarded. Unsupported schema versions open a blank assessment. Share links are rebuilt from the allowed state, so unknown query keys and fragments are not copied.

The URL may be retained in history, host logs, or by its recipient. No free-text or case-level data inputs exist. The app does not use analytics, remote model calls or localStorage.

## State and checklist semantics

Changing system type drops hidden inapplicable checkmarks. Examples and reset clear the prior checklist. Checkmarks are user assertions; the tool does not check evidence or authorize deployment. The nine transparency topics are opt-in and their applicability still needs review.

## Lifecycle

```mermaid
flowchart LR
  A[Trial request] --> B[Local validation]
  B --> C[Monitoring]
  C --> D[Change review]
  D --> B
  C --> E[Suspend and assess]
  E --> B
  E --> F[Retire]
  F --> G[Revoke access and handle data]
```
