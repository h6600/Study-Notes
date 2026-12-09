Notes are prepared by Harshal Dhake

<pre>
<a href="#version-control">3. VERSION CONTROL</a>
│   ├── <a href="#git">Git</a>
│   ├── <a href="#github">GitHub</a>
│   ├── <a href="#azure-repos">Azure Repos</a>
│   ├── <a href="#git-bash">Git Bash</a>
│   ├── <a href="#github-desktop">GitHub Desktop</a>
│   └── <a href="#git-extensions">Git Extensions</a>
│
</pre>

<a id="version-control"></a>
# 3. VERSION CONTROL

**Simplest Definition:** Version control records related file changes as history so people can review, compare, and collaborate without relying on manually named copies.

**How to Explain in an Interview:** I use version control to make changes understandable and recoverable, not simply to back up files. Git records local history, hosting platforms coordinate collaboration, and desktop clients provide alternative interfaces to the same repository concepts. I keep commits focused, review their diffs, and use branches and pull requests for shared work. Staging selects the next snapshot, committing records it locally, and pushing transfers commits to a remote. The tradeoff is learning history and conflict resolution carefully; a hosting service does not prevent incorrect or sensitive content from being committed.

**Real-World Analogy or Example:** A shared policy document needs a clear record of what changed, who approved it, and why. A folder of `final-v7` copies cannot reliably answer those questions.

**Implementation Details:**

Prerequisites: Git and an existing local repository with at least one commit. Run from that repository in PowerShell; these commands inspect state and do not publish anything:

```powershell
git status --short
git diff
git diff --staged
git log -5 --oneline
```

Inspect both diffs: working-tree edits can differ from already-staged content. Before any commit, check for credentials, generated binaries, and unrelated changes. `.gitignore` does not stop tracking files already in history.

```mermaid
flowchart LR
    W[Working tree] -->|git add| S[Staging area]
    S -->|git commit| L[Local commits]
    L -->|git push after review| R[Remote repository]
    R -->|Pull request and policy| M[Reviewed shared branch]
```

| Action | Records or moves | Does not do |
|---|---|---|
| Stage | Selected file content into the index | Create a commit |
| Commit | A snapshot and metadata locally | Publish to teammates |
| Push | Local commits/references to a remote | Approve or merge a pull request |

<a id="git"></a>
## Git

**Simplest Definition:** Git is a distributed version-control system in which each normal clone contains local commit history and can create commits independently.

**How to Explain in an Interview:** I use Git to create small, reviewable snapshots and work on branches without immediately affecting shared code. Its index lets me select exactly what belongs in a commit, and local history remains available without a hosting connection. I inspect status and diffs before staging, then inspect the staged diff before committing. A push is a separate publication step, not part of a local commit. Git is powerful and fast, but careless history rewriting or broad staging can disrupt collaboration, so I prefer non-destructive inspection and deliberate changes.

**Real-World Analogy or Example:** Fixing a price calculation and reformatting an unrelated file are two separate changes; stage only the calculation fix for its review.

**Implementation Details:**

Prerequisites: an existing repository, configured author identity, and a tracked `README.md`. Run in PowerShell after editing that file:

```powershell
git switch -c docs/clarify-build
git diff -- README.md
git add -- README.md
git diff --staged -- README.md
git commit -m "docs: clarify the build steps"
git status --short
```

Read each diff before proceeding. Further edits made after `git add` are not automatically included; stage them intentionally if needed. No reset, force push, or remote operation is required. To publish later, first verify the remote and branch with `git remote -v` and `git branch -vv`; follow the team's approved push workflow rather than assuming a destination.

<a id="github"></a>
## GitHub

**Simplest Definition:** GitHub hosts Git repositories and adds collaboration features such as pull requests, issues, reviews, and automated checks.

**How to Explain in an Interview:** I distinguish Git, which manages commits, from GitHub, which hosts repositories and coordinates teamwork around them. I typically publish a feature branch, open a pull request, explain the change, and request review while required checks run. Repository rules can require approvals and passing checks before a protected branch changes. Issues capture work, but they are not commits. GitHub makes collaboration visible and auditable, although permissions, repository visibility, and automation settings still need careful management; hosting code does not automatically make it tested or safe.

**Real-World Analogy or Example:** A tax-rule change has a pull request linking the requirement, showing the diff, and recording why reviewers accepted the new calculation.

**Implementation Details:**

Prerequisites for this illustrative GUI workflow: an authorized repository and an already-published non-production feature branch. No service access is needed to study it. A useful local pull-request description is:

```markdown
Change: clarify local build instructions.
Reason: readers were building from the wrong directory.
Verification: followed the documented commands in a local checkout.
Risk: documentation only; no application behavior changed.
```

In the repository's **Pull requests → New pull request**, choose the intended base and feature branch, inspect **Files changed**, paste the description, and select reviewers. Confirm checks refer to the current commit before merging through team policy. Opening a pull request neither stages local files nor creates missing commits. Never put secrets into descriptions, screenshots, workflow logs, or repository files; changing visibility later does not undo disclosure.

<a id="azure-repos"></a>
## Azure Repos

**Simplest Definition:** Azure Repos is the Azure DevOps source-control service, supporting Git repositories and also the distinct centralized TFVC model.

**How to Explain in an Interview:** I use Azure Repos for team-hosted source control when the organization works within Azure DevOps. For Git repositories, the local commands and staging model are still standard Git; the service adds pull requests, permissions, branch policies, and links to work items and pipelines. I configure review requirements on important branches rather than relying on informal agreement. This integrates planning and delivery well, but policy scope, bypass permissions, and project access need attention. I also verify whether a repository uses Git or TFVC before recommending a workflow.

**Real-World Analogy or Example:** A payroll team links a reviewed change to a work item, requires a build validation, and keeps direct writes to the main branch restricted.

**Implementation Details:**

Prerequisites for the offline-described GUI workflow: an existing Azure DevOps Git repository and rights to review its policies. This local artifact can guide a documentation-only pull request:

```markdown
Work item: BUILD-42 (illustrative identifier)
Source branch: docs/local-build
Target branch: main
Summary: explain the project's local build directory.
Validation: commands checked against the local project.
```

In **Repos → Branches**, inspect the target branch's **Branch policies** for reviewer and build-validation requirements. In **Repos → Pull requests → New pull request**, select the correct branches, review the diff, and complete only after required policies pass. The artifact is descriptive, not an importable policy configuration. A work-item reference alone is not validation, and a Git commit remains local until separately pushed. Do not copy organization URLs or access tokens into teaching examples.

<a id="git-bash"></a>
## Git Bash

**Simplest Definition:** Git Bash supplies a Bash-style shell and common Unix-like utilities with Git for Windows.

**How to Explain in an Interview:** I use Git Bash on Windows when repository scripts and documentation assume Bash syntax. It runs Git commands just as other shells do, but quoting, variables, path handling, and pipelines follow Bash conventions rather than PowerShell conventions. It is not a repository host, a separate version-control system, or a full Linux environment. It helps teams reuse lightweight scripts, but native Windows programs and automatic path conversion can produce surprises. I state the required shell explicitly and avoid assuming that a working Bash command can be pasted unchanged into PowerShell.

**Real-World Analogy or Example:** A teammate writes `export NAME=value`; that instruction describes a Bash session, not a PowerShell environment-variable assignment.

**Implementation Details:**

Prerequisites: Git for Windows with Git Bash, and an existing repository opened using **Git Bash Here** in File Explorer. These commands are Bash, not PowerShell:

```bash
set -e
branch="$(git branch --show-current)"
printf 'Branch: %s\n' "$branch"
git status --short
git diff --stat
git log -3 --format='%h %s'
```

The script inspects history and pending changes without modifying them. An empty branch name can mean a detached HEAD; inspect `git status` rather than guessing that a branch was lost. Quote variables and filenames containing spaces. Use the shell's directory picker or **Git Bash Here** to avoid mixing Windows path notation into unquoted Bash arguments. Do not assume Linux services, package managers, or filesystem permissions are emulated.

<a id="github-desktop"></a>
## GitHub Desktop

**Simplest Definition:** GitHub Desktop is a graphical Git client focused on common repository, branch, commit, and GitHub collaboration workflows.

**How to Explain in an Interview:** I use GitHub Desktop to make local diffs and commit selection approachable, especially when reviewing a focused change. It provides visual controls for branches, selected file changes, commits, and synchronization, but those controls still map to Git concepts. A local commit is not published until a push, and a pull request is a separate collaboration step. The client reduces command memorization, but understanding the underlying repository state remains essential. For complex history analysis or specialized operations, I may use Git directly rather than expect every capability in the GUI.

**Real-World Analogy or Example:** A writer can commit a README correction while leaving unfinished source changes unselected, then have the documentation reviewed separately.

**Implementation Details:**

Prerequisites: GitHub Desktop and an existing local repository with `README.md`. Use **File → Add local repository**, then **Current Branch → New Branch**. Make this small file change in an editor:

```diff
-Build from any folder.
+Build from the folder containing the project file.
```

In **Changes**, select only `README.md`, inspect the exact diff, enter `docs: clarify build directory`, and choose **Commit to …** for the selected branch. Inspect **History** to confirm the commit. This works locally; no publish step is required. If publishing later, verify account, repository visibility, and destination first. The selected changes control commit content; do not assume every edited file belongs in the commit. Buttons such as Fetch, Pull, and Push represent different operations.

<a id="git-extensions"></a>
## Git Extensions

**Simplest Definition:** Git Extensions is a graphical Git client offering repository browsing, a commit graph, staging, and integration with external diff and merge tools.

**How to Explain in an Interview:** I use Git Extensions when I want a visual view of branch relationships and a detailed commit workflow around an ordinary Git repository. The graph helps identify which commits belong to which branch, while the commit dialog lets me inspect and stage changes. It is a client rather than a hosting service, so remotes and access rules still come from the repository's configuration. Its breadth is useful for experienced Git users, but visible advanced actions are not automatically safe; I review their effect before modifying shared history.

**Real-World Analogy or Example:** Before reviewing a release fix, I select its commit in the graph and compare the changed file against its parent to understand the actual patch.

**Implementation Details:**

Prerequisites: Git Extensions with its Git integration configured, and a local repository with a tracked `README.md`. Edit one sentence:

```diff
-Run tests when convenient.
+Run the focused tests before requesting review.
```

Open the repository, inspect the working-directory changes, and use the commit dialog to stage just that file or intended hunk. Review the staged diff, enter a focused message, and commit locally. In the revision graph, select the new commit and inspect its file diff against its parent. There is no need to push for this exercise. If launching an external merge tool, configure it explicitly and verify the resulting file before marking a conflict resolved; removing conflict markers alone does not establish semantic correctness.
