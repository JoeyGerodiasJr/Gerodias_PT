---
name: pr-reviewer
description: Audits Gerodias_PT pull requests for RBAC permissions, soft-delete rules, smoke test coverage, and GitHub Sprint/Kanban metadata before merging to main.
---

# Gerodias PT Pull Request Reviewer

When asked to review or check a pull request (`#<PR_NUMBER>`):

1. **Inspect PR Metadata & Linked Issue:**
   - Run `gh pr view <PR_NUMBER> --json number,title,state,mergeable,milestone,projectItems,closingIssuesReferences,body`
   - Verify:
     - `mergeable` is `MERGEABLE`
     - `milestone` is set to the active sprint (e.g., `Sprint 3`)
     - `closingIssuesReferences` is non-empty (`Closes #<ISSUE_NUMBER>` without extra words between `Closes` and `#`)
     - Project board (`Gerodias PT Progress`) is linked

2. **Audit Code Diff Against Hope, Inc. Rules:**
   - Run `gh pr diff <PR_NUMBER>`
   - Verify:
     - Backend routes in `index.js` enforce `checkPermission(...)` middleware matching the 36-right RBAC matrix
     - Delete operations use soft-delete (`is_deleted = true`) and never physically purge records
     - Create/update/delete queries record `stamp` / audit metadata
     - No secrets, `.env` values, or unrelated file changes are included

3. **Run Syntax & Automated Smoke Tests:**
   - Check out the PR branch (`gh pr checkout <PR_NUMBER>`), run `node --check index.js; npm test`, and verify 100% of smoke tests pass before returning to `main`.

4. **Output Verdict:**
   - Report **READY TO MERGE** or **NEEDS FIXES** with exact `gh pr edit` or code-fix commands if any metadata, RBAC guard, or test is missing.
