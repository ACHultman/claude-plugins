# Security

## Reporting a vulnerability

Use GitHub's private reporting: [Report a vulnerability](https://github.com/ACHultman/claude-plugins/security/advisories/new). It goes to me and nobody else. Please do not open a public issue for something exploitable.

I maintain this alone. Expect an answer within a week. A fix is a commit on `main`; there are no releases here, and `main` is the only supported state.

If the problem is in one of the servers and not in how it is packaged, report it in that server's repository. Each has its own SECURITY.md and its own private reporting.

## What installing a plugin does, said plainly

Each plugin's `.mcp.json` runs `npx -y --allow-git=all github:ACHultman/<repo>#<sha>`. On first launch npm clones that repository at that commit, installs its dependencies, runs its build, and starts the result on your machine, as you, with your permissions and your files. Nothing here sandboxes it. That is how every plugin in this marketplace works, not a flaw in one of them.

What this repository does about it:

- Every server is pinned to a commit, so what you install today and what you install next month are the same code until I move the pin in a commit you can read. `scripts/check.mjs` fails CI if a server is not pinned or the pinned commit does not exist on GitHub.
- The pin is 12 hex characters, not 40. npm 10.9 fails on a full-length SHA, and Node 22 ships npm 10. An abbreviated SHA is weaker than a full one in principle: git resolves it only while it is unambiguous in that repository. The repositories are mine and small.
- The pin fixes the server's source. It does not fix the server's dependencies beyond what that commit's lockfile does, and `npx` on a git spec runs the package's `prepare` script, which is how the build happens.
- The plugins need no accounts and no API keys, and the manifests pass none. One plugin takes a setting: `noise-log` reads the one file named in `NOISE_LOG_FILE`.
- The skills are Markdown prompts. They contain no scripts and no hooks.
- CI installs Claude Code to run `claude plugin validate`. It does not log in and holds no secrets.

What each server can reach, read and write is in its own README and SECURITY.md. The [Remove](README.md#remove) section lists where each one stores data.

## What I would treat as a vulnerability

- A manifest that starts anything other than the pinned commit of the server it names, or a pin that can be moved without a commit here.
- A plugin that passes a server more environment or more arguments than its README section says.
- A skill that instructs the model to do something its description does not say, or that carries text meant to steer the model against the person using it.
- The check or smoke scripts writing to the home directory of whoever runs them, apart from npm's own cache.

## What is not

- "Installing the plugin ran code from GitHub." It does, and the README says so.
- A bug in a server. I want to hear about it, in that server's repository.
