Open a pull request from the current branch changes.

$ARGUMENTS is an optional mode. Use `draft` to open a draft pull request.

Workflow:

1. Collect context from git:
   - Branch name.
   - Commits ahead of `dev`.
   - Changed files.
2. Set base branch to `dev`.
3. Summarise what changed, why, context, risks, and manual testing evidence.
4. Produce a pull request body using this exact template and section order:
   `.claude/commands/assets/pull-request-template.md`
5. When the work comes from a Linear ticket, start the "Summary" section with a
   line linking it:
   - `Resolves TEC-XXX` when the pull request completes the ticket. Linear
     closes it automatically.
   - `Part of TEC-XXX` when work remains on the ticket.
   - `Related to TEC-XXX` to only mention the ticket. Linear never closes it.
6. If any section details are unknown, write "N/A".
7. Do not remove sections.
8. Ensure the branch is pushed to origin.
9. Decide draft mode from $ARGUMENTS:
   - If `draft`, create a draft pull request.
   - Otherwise, create a ready-for-review pull request.
10. Verify `gh` is installed and authenticated.
11. Open the pull request using `gh pr create` with explicit title and body,
    always with `--base dev`. Use `--draft` only when mode is `draft`.
12. Return the created pull request URL. Once its checks pass, ask for the
    approval to merge it, as described in `CLAUDE.md`.
