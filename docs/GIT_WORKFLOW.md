# Git Workflow

This lightweight GitHub Flow supports a solo developer working with Codex. `main` is the stable integration branch.

## Branches and changes

- Start each task from an up-to-date `main` and use a short-lived, task-focused branch. Keep it focused and delete it after merging.
- Use `feat/`, `fix/`, `refactor/`, `chore/`, or `docs/` prefixes. An optional `codex/` prefix can identify Codex-assisted work (for example, `codex/docs/git-workflow`).
- Keep feature branches synchronized with `main`. Fetch regularly and, when needed, rebase or merge the latest `main` into the branch before review and merge.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages. Use a Conventional Commit title for the Pull Request and resulting squash commit.

## Pull Requests and review

- Open a Pull Request for every change, including small documentation changes. Describe its summary, verification, and risks or limitations.
- The active GitHub ruleset **Protect main** applies to the default branch. It requires Pull Requests and the **Frontend** and **Backend** GitHub Actions status checks, permits zero approving reviews for solo development, and allows squash merges only. It also requires linear history and prohibits force pushes and branch deletion. There are no bypass actors, and branches do not have to be up to date with `main` before merging.
- Every Pull Request must undergo manual human review before merging, including changes written or assisted by AI. In solo development, the repository owner reviews the diff, CI results, and reported local verification before squash merging. Required CI checks do not replace this review.
- GitHub Actions runs independent frontend and backend verification jobs for Pull Requests targeting `main` and pushes to `main`. CI installs dependencies reproducibly with `npm ci`, then runs frontend lint, typecheck, and production build, and backend lint, typecheck, unit tests, HTTP integration tests, and production build. The current tests mock PostgreSQL and Redis and do not verify live infrastructure connectivity.
- Before pushing a branch, run the local checks appropriate to the changed scope, following the `project-verification` skill and the relevant application instructions. Runtime changes require the affected application's lint and typecheck; backend behavior changes also require relevant unit tests, and backend HTTP, authentication, authorization, or API contract changes require relevant HTTP integration tests. Run builds for build-sensitive changes, full application verification when requested, or release preparation. Do not run unrelated application checks for documentation-only changes; use the scoped documentation formatting and diff checks instead.
- Report each selected check in the Pull Request description as **passed**, **failed** (with the diagnostic), or **skipped** (with the reason). Include manual verification performed when relevant. Do not describe skipped checks as passing.
- Squash merge is the only permitted merge method. Remove the source branch after merging.

## Worktrees for parallel tasks

Git worktrees let parallel tasks use separate working directories and branches in one repository:

```bash
git fetch origin
git worktree add -b feat/task-name ../ai-knowledge-hub-task origin/main
git worktree list
git worktree remove ../ai-knowledge-hub-task
```

Create each task branch from current `origin/main`, and remove its worktree after its branch is merged or no longer needed. Coordinate overlapping changes before editing shared files or interfaces: agree on ownership or sequence the work, and integrate/review each task through its own Pull Request.

Worktrees share the Git object store, but their working files are separate. Dependencies may need to be installed in each worktree; environment files are not automatically available and must be configured without copying secrets into tracked files. Avoid port collisions when running multiple applications. Do not point parallel tasks at the same mutable database or shared infrastructure unless their work is coordinated and isolated.

## Agent permissions and releases

Repository agent instructions require explicit approval before committing, pushing, merging, or switching branches, and before destructive Git operations. The branch and Pull Request workflow does not override these requirements.

Preserve the existing release process: use Semantic Versioning, record notable changes in `CHANGELOG.md`, and publish releases using Git tags.
