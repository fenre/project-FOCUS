# Sessions (local only)

Session logs are **private and stay on the owner's machine** (D-026). Everything in this folder except this README is git-ignored.

- One file per session: `YYYY-MM-DD-<tool>-session-NN.md`, written during the session.
- Claude cloud sessions: `python3 scripts/export-claude-session.py <session.jsonl> <out.md> --session-url <url>`. Write the file here; don't commit it.
- Claude Code and Cursor read them from this folder on the local machine.
