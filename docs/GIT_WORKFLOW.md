# Git Workflow

## Session lifecycle and handoff

At the start of a task, record the repository, branch, working-tree state, and baseline commit (`git rev-parse HEAD`). Keep the task scope and relevant findings in the task notes or Pull Request description so another session can resume without repeating unrelated discovery.

When resuming, compare the current commit and working tree with that baseline. Recheck only findings affected by changed files, configuration, dependencies, environment, or external information that may have changed. Treat uncommitted changes as part of the comparison; do not assume a prior result covers them. Preserve security boundaries and approval requirements throughout the handoff.

For an audit handoff, record its scope, baseline, confirmed findings with file references, unresolved questions, and recommended next actions. Reuse findings while their evidence remains applicable; refresh affected findings when the baseline or relevant inputs have changed.

For verification handoffs, follow the reuse and invalidation criteria in the [project-verification skill](../.agents/skills/project-verification/SKILL.md). Required CI checks and human review remain required regardless of prior local results.

This lightweight GitHub Flow supports a solo developer working with Codex. `main` is the stable integration branch.

## Issue-based task workflow

[GitHub Issues](https://github.com/alexander-derevyanko/ai-knowledge-hub-next/issues) are the source of truth for active task descriptions, priorities, and status. Use one focused task per branch, worktree, implementation session, and Pull Request, with a separate agent or session for independent review. Small ad hoc tasks may use an explicitly approved prompt without creating an unnecessary issue.

Track status using native issue state, labels, and the linked Pull Request:

- **Planned:** open issue.
- **In Progress:** open issue with `in-progress`.
- **In Review:** linked Pull Request ready for review.
- **Blocked:** open issue with `blocked` and a documented reason.
- **Completed:** closed issue after full completion.

Remove transient status labels when work completes or their conditions no longer apply. Priority labels are `priority:high`, `priority:medium`, `priority:low`, and `priority:future`. Category labels include `enhancement`, `technical-debt`, `security`, `testing`, and `infrastructure`; `deployment-blocker` identifies work that must be resolved or explicitly accepted before external deployment. GitHub Projects and GitHub Milestones are not part of the current workflow.

Use issue comments for useful task handoffs where appropriate and authorized. Never publish secrets, sensitive local environment information, or private data in public issues.

## Autonomous task lifecycle

1. Define the goal, acceptance criteria, scope, baseline, and relevant issue or approved prompt. Identify applicable instructions, existing infrastructure, and approval boundaries. Obtain explicit task-scoped authorization upfront for any planned branch switch, commit, push, or other Git operation requiring approval; an approved task alone does not authorize them. Existing `AGENTS.md` boundaries remain in force, and only a human merges.
2. Plan the work, execute within the authorized scope, verify the result, and repair failures or review findings. Repeat this plan–execute–verify–repair loop as evidence warrants, rerunning affected checks after changes. Do not infer permission to expand scope.
3. Verify using the applicable instructions and [project-verification](../.agents/skills/project-verification/SKILL.md). For UI tasks, include browser-driven verification of affected flows and visual, responsive, and accessibility behavior as relevant; report coverage and any gaps.
4. Obtain independent review from a separate agent or session, not the implementing session's self-review, against the goal, boundaries, regressions, and verification evidence. Address material findings and repeat review where needed. Record findings and unresolved risks in the task handoff or PR.
5. Stop and report a blocker when required approval, access, an independent reviewer, or prerequisites are missing; when a safety or scope boundary would be crossed; or when failures or review findings cannot be resolved within scope. Preserve diagnostics and avoid repeated retries without new evidence.
6. Summarize results in the existing PR template. Briefly evaluate quality (acceptance criteria, review findings, and residual risks), autonomy (human interventions, runtime approval requests, blockers, and problems resolved autonomously, distinguished separately), and efficiency (useful checks, retries, and avoidable rework). Report unavailable metrics as unknown. Required checks and human review remain mandatory; only a human merges.

## Branches and changes

- Start each task from an up-to-date `main` and use a short-lived, task-focused branch. Keep it focused and delete it after merging.
- Use issue-based branch names when applicable, for example `fix/17-spa-navigation`. Use `feat/`, `fix/`, `refactor/`, `chore/`, or `docs/` prefixes. An optional `codex/` prefix can identify Codex-assisted work (for example, `codex/docs/git-workflow`).
- Keep feature branches synchronized with `main`. Fetch regularly and, when needed, rebase or merge the latest `main` into the branch before review and merge.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages. Use a Conventional Commit title for the Pull Request and resulting squash commit.

Before editing, agents must verify their working directory, repository root, current branch, and working tree status. Confirm that the directory and branch match the task and preserve any existing changes.

## Pull Requests and review

- Open a Pull Request for every change, including small documentation changes. Describe its summary, verification, and risks or limitations.
- Use `Closes #N` in the PR description only when the issue is fully implemented; GitHub automatically closes it when the linked PR merges into `main`. Use `Refs #N` for partial implementation and keep parent issues open until their complete scope is satisfied. For approved work without an issue, use `Related Issue: N/A`.
- The active GitHub ruleset **Protect main** applies to the default branch. It requires Pull Requests and the **Frontend**, **Backend**, **Containers**, and **Integration** GitHub Actions status checks, permits zero approving reviews for solo development, and allows squash merges only. The ruleset also requires linear history and prohibits force pushes and branch deletion. There are no bypass actors, and branches do not have to be up to date with `main` before merging.
- Every Pull Request must undergo manual human review before merging, including changes written or assisted by AI. In solo development, the repository owner reviews the diff, CI results, and reported local verification before squash merging. Required CI checks do not replace this review.
- GitHub Actions runs independent frontend, backend, container, and integration jobs for Pull Requests targeting `main` and pushes to `main`. The frontend and backend jobs install dependencies reproducibly with `npm ci`, then run frontend lint, typecheck, and production build, and backend lint, typecheck, unit tests, HTTP integration tests, and production build. The backend unit and HTTP tests use test doubles. The container job builds the application images and checks migration completion, service health, and frontend HTTP availability against an isolated Compose stack. The Integration job runs process-runner regression tests, backend real-provider tests, and Playwright Chromium tests using isolated services. See [testing guidance](TESTING.md) for prerequisites and cleanup limitations.
- Before pushing a branch, follow the root and applicable application instructions and use `project-verification` for scoped application checks. For documentation-only changes, run formatting and diff checks scoped to the changed documentation without unrelated application checks.
- Report each selected check in the Pull Request description as **passed**, **failed** (with the diagnostic), or **skipped** (with the reason). Include manual verification performed when relevant. Do not describe skipped checks as passing.
- Squash merge is the only permitted merge method. Remove the source branch after merging.

## Worktrees for parallel tasks

Use one task, one branch, one worktree, one implementation session, and one Pull Request; use a separate agent or session for independent review. Start task branches from the latest `origin/main`, and keep worktrees in a dedicated sibling directory (for example, `../ai-knowledge-hub-worktrees/`).

```bash
git fetch origin
mkdir -p ../ai-knowledge-hub-worktrees
git worktree add --no-track -b feat/task-name ../ai-knowledge-hub-worktrees/task-name origin/main
cd ../ai-knowledge-hub-worktrees/task-name
git worktree list
```

Open each worktree in a separate VS Code window; this is the recommended current workflow for Codex. Worktrees isolate working directories, not security boundaries or sandboxes: processes can still access shared files and resources according to their permissions. They also share the repository's Git object store and refs.

For the first push of a task branch, set its upstream:

```bash
git push -u origin HEAD
```

Run `git fetch origin` in a worktree to refresh remote references. To synchronize an independently owned task branch, first ensure its working tree is clean and no agent operations are active, then rebase it on current `origin/main`:

```bash
git fetch origin
git rebase origin/main
```

Rebase only work you own; coordinate before rebasing a branch another person or session is using. Rebasing an already published task branch may require updating it with `git push --force-with-lease`, which is permitted only with explicit approval and never on `main`. Resolve overlapping changes before editing shared files or interfaces by agreeing on ownership or sequencing the edits.

Dependencies and environment files are not automatically copied between worktrees. Install dependencies and configure each environment as needed; do not copy secrets into tracked files. Assign distinct application ports and isolate mutable runtime resources: use separate databases, Redis instances/namespaces, and file-storage locations for parallel tasks. Never let concurrent tasks mutate the same database or storage location without coordination.

Use a distinct Compose project name (`-p`) per worktree to isolate containers, the default network, and the `postgres_data`, `redis_data`, and `uploads_data` volumes. Reuse that name for startup, migrations, and shutdown. Base Compose publishes only the frontend, so set a distinct `FRONTEND_PORT` for each running stack. The development override publishes `POSTGRES_PORT` and `REDIS_PORT` on loopback. Assign distinct values when running multiple development projects, and match each host-based backend's `DATABASE_URL` and `REDIS_URL` to its own ports. Host-based application processes also need distinct listen ports and their own upload directories. See the [Compose instructions](../README.md#run-the-full-stack-in-docker-compose).

After the Pull Request is squash merged, confirm the merge and that the worktree has no needed changes, then remove the worktree and its local branch:

```bash
cd /path/to/main-worktree
git worktree list
git worktree remove ../ai-knowledge-hub-worktrees/task-name
git branch -d feat/task-name
```

Squash commits do not make the original branch tip an ancestor of `main`, so `git branch -d` may refuse even after a successful merge. In that case, verify the merged Pull Request and branch identity before deleting its local branch with `git branch -D`. Remove a remote branch only when repository policy permits it. Do not force-remove a worktree with uncommitted work.

## Agent permissions and releases

Repository agent instructions require explicit approval before committing, pushing, merging, or switching branches, and before destructive Git operations such as force-removing a worktree or force-deleting a branch. The branch and Pull Request workflow does not override these requirements.

Preserve the existing release process: use Semantic Versioning, record notable changes in `CHANGELOG.md`, and publish releases using Git tags.
