# Repository skills

This directory contains the 27 skills listed in the [Matt Pocock plugin
manifest](https://github.com/mattpocock/skills/blob/558baad362af1352fb24c7998d758ba15ed8d581/.claude-plugin/plugin.json)
at commit `558baad362af1352fb24c7998d758ba15ed8d581` (MIT, see LICENSE).
The additional `impliment` directory is a local spelling alias.

Start Codex in the repository root. Invoke `$implement #123` or
`$impliment #123` with the actual ticket number. If the client accepts
plain slash-prefixed messages, the repository instructions also handle
`/implement #123` and `/impliment #123`. If a client intercepts unknown slash
commands, use the dollar form. Restart an existing session after installation
if the client caches its skill list.

To refresh, review the upstream manifest at a chosen revision, replace each
listed skill directory by basename, update LICENSE and the revision here, and
preserve the local alias. Check the skill list from a fresh repository session.
