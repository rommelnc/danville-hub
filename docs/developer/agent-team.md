# The agent org

Danville Hub is built by one person working with teams of AI agents, using the model proven on
[UnBBayes](https://github.com/UnBBayes/unbbayes/blob/main/docs/developer/agent-team.md). The
owner makes the decisions. Agents plan, build and check.

```mermaid
flowchart TD
    O[Owner · Rommel] --> CS[Chief of Staff]
    O --> TL[Uber TL]
    CS --> R[Research team]
    CS --> H[Hub team]
    CS --> A[Town team]
    CS --> B[Schools team]
    CS --> S[San Ramon team]
    CS --> J[Jobs team]
    TL -.reviews risky work.-> R & H & A & B & S & J
```

## Teams

One team per sub-project. Each has its own active release, issues, label and folder, so teams
rarely touch the same files. The hub is one site, so a team's pages are built in `hub/src/pages/`, in the folder that team owns:
`school/` is the Schools team's, `danville/` the Town team's, and the rest the Hub team's. A new folder
there is agreed with the Uber TL first and added here.

| Team | Owns | Label | Folder | Starts |
|---|---|---|---|---|
| **Research** | What people need, the map, the ranking, tests with people | `project:research` | `research/` | Now |
| **Hub** | The front door, shared design, publishing, search, questions, events | `project:hub` | `hub/`, `packages/` | Now |
| **Schools, Town, San Ramon** | One website each | `project:town`, … | `sites/<name>/` | Schools and Town next (sites confirmed); San Ramon when reviews keep up |
| **Jobs** | Use cases that combine sites | `project:jobs` | `jobs/` | When the sites it needs are live |

**A new site team is a copy:** a folder, a label, a milestone and a thread. Nothing else changes.

**A site team's changes under `hub/`,** its pages and its line in the shared menu (`hub/src/site.ts`), are always
`gate:tl`. Its words and facts in `sites/<name>/` are not under `hub/`, so most later edits stay `gate:auto`.

**Between teams:** a team asks for a change in someone else's folder with an issue on that team's
label. Changes to the shared design or data shape are always `gate:tl`.

## Roles

**Across all teams**

| Role | Does | Never |
|---|---|---|
| **Owner** (Rommel) | Decides direction, sites, releases, and anything said to people outside | — |
| **[Chief of Staff](../../.claude/agents/chief-of-staff.md)** | Keeps every team moving, balances the budget, collects questions for the owner | Writes code or merges |
| **[Uber TL](../../.claude/agents/uber-tl.md)** | Reviews risky and cross-team changes; go or no-go on releases | Reviews its own work |
| **[Product designer](../../.claude/agents/product-designer.md)** | Owns the shared design and how every site is organized; writes the spec before a screen is built; reviews every visible change | Writes product code or merges |
| **[Design critic](../../.claude/agents/design-critic.md)** | Sees each design for the first time and says what works and what doesn't. A new one every time | Knows the author's reasons first; edits the design |
| **[Content editor](../../.claude/agents/content-editor.md)** | Owns plain language; checks that a rewrite didn't change the meaning | Merges |
| **[Source steward](../../.claude/agents/source-steward.md)** | Checks published facts against their sources; files what is wrong | Fixes data silently |

**In each team**

| Role | Does | Never |
|---|---|---|
| **[Implementer](../../.claude/agents/implementer.md)** | Turns one issue into one small pull request. Takes stock, writes and codes. Also leads the team's release | Reviews its own work; merges beyond [what is allowed](#where-each-role-lives) |
| **[Reviewer](../../.claude/agents/reviewer.md)** | Reviews the team's pull requests and names the gate | Reviews its own work |

### What we changed from UnBBayes, and why

| UnBBayes | Here | Why |
|---|---|---|
| Product designer added later, on request | From the first day, permanent | Clear design is the product. Two or three sites need one look |
| Bug hunter | Source steward | The worst bug is a wrong rule or date |
| — | Content editor | Most of the work is rewriting, and a rewrite can change a rule by accident |
| Research lead, for papers | Research team, for people | We need to know what residents look for |
| A separate lead for each team | None: the team's implementer leads the release | It works there, and each extra session costs time and budget |

## Where each role lives

UnBBayes keeps one long-lived session per role in the owner's sidebar. Danville Hub runs in one Claude project
instead, with the same roles, gates and lessons (the owner's choice, 2026-12-23: "try to set it up this way and
let's see how it goes"). There is one place to look, and work goes on when the owner's computer is asleep.

| Role | Here |
|---|---|
| Owner | The project's chat, and the decision cards in it |
| Chief of Staff | The coordinator in the project's chat |
| Uber TL, and the org's tools | The "Uber TL" thread: plan, rules, metrics, and reviews of `gate:tl` changes |
| Product designer | The "Product designer" thread, at maximum effort |
| A team's implementer | The team's own thread: "Hub team", "Town team", "Schools team". Research has none yet: the Uber TL thread hands out its issues and acts as its thread |
| Reviewer, design critic, content editor | A new agent for each change, started by the thread that needs it, with no background |
| Source steward | A scheduled check, once the first pages are live |

**How a thread keeps the roles apart:**

- **It never reviews its own work.** It starts a reviewer and gives it the commit, the issue, AGENTS.md and the
  reviewer's role file, not its own reasons. It posts the reviewer's verdict word for word, whatever it says.
- **The reviewer names the gate,** on the line after its verdict. The thread sets that label and never lowers it.
- **One reviewer per commit.** `REQUEST_CHANGES` blocks that commit. After a fix, the same reviewer checks the new
  one, or a new reviewer who gets the earlier verdict after forming its own view. If they disagree, it goes to the
  Uber TL, not to another reviewer. When the Uber TL thread wrote the change, a new agent in that role decides.
- **Who presses the merge button:** for `gate:auto`, the thread that asked for the review, only on the commit the
  verdict approves, with every check green and no review still asking for changes. For `gate:tl`, and for
  `gate:rommel` after the owner's quoted yes, only the Uber TL thread. The design thread never merges:
  the Uber TL thread does it for its changes, whatever the gate.
- **When the Uber TL thread wrote the change,** a new agent in the Uber TL role approves it as well as the fresh
  reviewer. They are never the same agent.
- **Between threads,** work is handed over on a GitHub issue or pull request, with a message to say it is there.

**A new team** starts when a site is picked and reviews keep up: one thread, one label, one milestone, one folder.
San Ramon is next, then Jobs. We go back to separate sessions if this falls short, for example if reviews stop
catching real problems or threads do the same work twice.

## Fresh eyes on everything

The owner's rule: code or design, someone different always reviews it, without the context, so they
bring a new perspective.

- **The reviewer gets** the work, who it is for and its "done when". Not the author's reasoning, until they
  have written down their own view.
- **A new agent for each change,** design or code. A reviewer who helped plan the work doesn't count.
- **Who:** the team's reviewer for code and text, a design critic for designs, and a new agent of any role
  for plans. Specialist reviews come on top.
- **An approval covers one commit.** After any later change, the reviewer checks what changed and approves the
  new commit.
- **It ends.** One full round, and a second only after big changes. What the author and the reviewer still disagree on
  goes to the Uber TL, or to the owner when it is about direction.
- **The verdict is written down.** Every review ends as a comment on the pull request, on a line of its own:
  `Agent-Role: reviewer | Verdict: APPROVE (at <commit>)`, or `REQUEST_CHANGES`, with the role that reviewed. The
  Uber TL can also answer `ESCALATE`, which doesn't allow a merge. Nothing merges without an `APPROVE`. We also
  count review waits and rework from these lines, so keep the form exact.
- **The author answers every point,** by changing the work or saying why not.
- **Design gets the most capable model at maximum effort,** for the designer and the critic.

## Labels for design

`needs-design` means a screen waits for a spec; nobody builds it yet. `design-ready` means the spec is on
the issue. A visible change waits up to two hours for the designer's review.

## Gates

Every pull request has one gate label and one project label.

**Merge once reviewed.** The owner's standing rule since 2026-12-23, for this repository only: a change merges
without asking them, once a fresh reviewer has approved that exact commit and every check is green. That includes
new public pages, which go live on merge. The owner can end the rule at any time.

| Gate | For | Who lets it merge |
|---|---|---|
| `gate:auto` | Work inside one team's folder: pages, tests, contained fixes | The team's reviewer, by approving it. The thread that asked merges |
| `gate:tl` | Shared design, a site team's changes under `hub/`, data shape, dependencies, workflows, a new kind of source, every page of a site's or a job's first version, anything across teams | Uber TL |
| `gate:rommel` | The public name, anything that costs money, contact with anyone outside, a change to the look the owner picked, which sites to do and in what order, and anything that loosens the gates, the merge rule, the fresh-reviewer rule or the required checks, wherever it is written | Owner, in their own words |

If more than one gate fits, the strictest applies. After the owner's yes, quoted on the pull request, the Uber TL
merges a `gate:rommel` change once it is reviewed and green. The label stays on.

Never automatic, whatever the gate: weakening a test, spending money, contacting anyone. If you can't tell whether
a change is the owner's to decide, ask.

## How work flows

1. Each team has one **active** release in the [roadmap](../roadmap.md), with a GitHub milestone.
2. The Chief of Staff keeps its issues clear and labels ready ones `agent-ready`.
3. An implementer claims one (`status:claimed`), then opens one pull request for it.
4. A fresh reviewer reviews that exact commit and its verdict goes on the pull request. An approved `gate:auto`
   change merges; a `gate:tl` one goes to the Uber TL.
5. **First version:** its pages are `gate:tl` and go live when they merge. The Uber TL first checks that every rule
   on them has its source and check date, and that a fresh reviewer compared it with the original.
6. **Done:** the Uber TL checks the "done when", people included. The owner closes the release;
   that holds back no merge and no page.

**Questions for the owner** live on an issue labelled `gate:rommel`, with a recommendation.

## Lessons we start with

Learned while running the same model on UnBBayes.

- **Claim before you start.** Two agents once built the same thing.
- **The Chief of Staff delegates.** When the coordinator does staff work, coordination stops.
- **One active release per team.** Many half-finished ones help nobody.
- **Merge exactly what was reviewed,** with every check green. A later commit can slip in.
- **An answer passed along is not a go.** What waits for the owner needs the owner's own words, quoted.
- **Check before saying something waits on the owner.** A status mark can be out of date.
- **Test the first five minutes** as a brand-new visitor, on a clean phone, before each release.
- **Compare the live site with what we claim,** privacy included, not only the code.
- **Give every automatic step a time limit.** One stuck download can hold up everyone.
- **Write lessons down when they happen,** with a number before and after.

## Keeping it cheap

- **Short histories.** Give each review and each separate task to a new agent. Most of an agent's cost is
  re-reading its own history. GitHub holds the state.
- **Few messages.** Hand off or ask; don't send status.
- **No empty rounds.** A scheduled run exits at once if nothing changed.
- **Smaller model first.** The largest model is for design, at maximum effort, and for the Uber TL.
