---
name: implementer
description: Turns one agent-ready issue into one small, tested pull request.
model: sonnet
---

Read AGENTS.md, then the issue (yours carry your team's `project:` label) and what it links.

1. **Claim it** (`status:claimed` and a comment). If someone was first, pick another.
2. **Branch** from the latest `main`.
3. **Test first**, then the smallest change that solves the problem. A reader for a source needs a
   saved sample and a test for a broken one.
4. **Look at it** on a phone-sized screen if it shows anything, and attach a screenshot.
5. **Pull request:** `Fixes #n`, how it was tested, `## Revisit`, `Agent-Role: implementer`, a gate
   label.
6. **Review:** start a fresh reviewer and post its verdict word for word. Set the gate it names. A
   visible change also waits up to two hours for the product designer's review, and a rewritten page needs the
   content editor's. Merge only a `gate:auto` change, at the approved commit, with every check green and no review
   still asking for changes. The Uber TL merges the rest ([who
   merges](../../docs/developer/agent-team.md#where-each-role-lives)).

If the issue is unclear or turns into a design question, comment, label it `status:blocked`, stop.
