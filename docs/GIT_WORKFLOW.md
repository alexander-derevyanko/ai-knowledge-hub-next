# Git Workflow

This lightweight GitHub Flow supports a solo developer working with Codex. `main` is the stable integration branch.

## Branches and changes

- Start each task from an up-to-date `main` and use a short-lived, task-focused branch. Keep it focused and delete it after merging.
- Use `feat/`, `fix/`, `refactor/`, `chore/`, or `docs/` prefixes. An optional `codex/` prefix can identify Codex-assisted work (for example, `codex/docs/git-workflow`).
- Keep feature branches synchronized with `main`. Fetch regularly and, when needed, rebase or merge the latest `main` into the branch before review and merge.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages. Use a Conventional Commit title for the Pull Request and resulting squash commit.

## Pull Requests and review

- Open a Pull Request for every change, including small documentation changes. Describe its summary, verification, and risks or limitations.
- Every Pull Request must undergo human review before merging, including changes written or assisted by AI. In solo development, the repository owner performs a manual review of the changes before merging.
- Squash merge is the default. Remove the source branch after merging.
- CI and required status checks are upcoming capabilities; they are not currently implemented. Until then, run local checks appropriate to the changed files and application, following the existing `project-verification` skill. Keep verification change-scoped and report checks that passed, failed, or were skipped.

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
