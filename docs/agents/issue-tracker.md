# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files in `.scratch/`.

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is `.scratch/<feature-slug>/spec.md`
- Implementation issues are one file per ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` — never a single combined tickets file
- Triage state is recorded as a `Status:` line near the top of each issue file (see `triage-labels.md` for the role strings)
- Comments and conversation history append to the bottom of the file under a `## Comments` heading
- When a user story in a `spec.md` is completed, actualize the spec immediately, without waiting to be asked: check it off in `## User Stories` (`1. [x] ...`), set `Status: in-progress` if the spec isn't fully done, and append a note under `## Comments` naming what was implemented (file/line) and any relevant testing decision (e.g. "no unit test — thin Electron wiring, deferred to e2e per Testing Decisions").
- No established repo convention marks a spec `Status:` as fully "done" once every story is finished (precedent: `make-a-sale`'s spec stayed at `ready-for-agent` even after full implementation and commit). If every story in a spec is checked off, ask the user what terminal `Status:` value they want rather than guessing one (e.g. `done`).
- A single implementation pass may satisfy several stories at once when they share one underlying function or component (precedent: `.scratch/theming/spec.md`'s stories 1–4 were implemented together this way). When that happens, check off every story the change actually satisfies, not just the one that was asked for, and say so in the `## Comments` note.
- User stories in `## User Stories` must be atomic: each one implementable and shippable on its own, in listed order, with the app fully working after every story — not just independently readable. Before finalizing a spec's story list, check each story against the ones before it: does it need something a later story provides? Would landing it alone regress or half-build a currently-working feature? If so, re-slice (merge, reorder, or split) rather than leaving the dependency implicit. When stories are merged or reordered for this reason, add a `## Story Sequencing` section explaining why (precedent: `.scratch/external-plugins/spec.md`).

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/` (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `.scratch/<effort>/map.md` — the Notes / Decisions-so-far / Fog body.
- **Child ticket**: `.scratch/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `.scratch/<effort>/issues/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then append a context pointer (gist + link) to the map's Decisions-so-far in `map.md`.
