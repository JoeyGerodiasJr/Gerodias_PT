# S4-SM-02: Sprint 4 Mid-Sprint Impediment Log

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 4
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #189

## Tracked Impediments & Resolutions
| ID | Impediment | Impact | Resolution | Status |
| :--- | :--- | :--- | :--- | :--- |
| **IMP-S4-01** | UTF-8 BOM in `vercel.json` caused Vercel CLI/JSON parsing failures | Blocked automated production deployment previews | Re-encoded `vercel.json` as UTF-8 without BOM and verified JSON syntax | **Resolved** |
| **IMP-S4-02** | Vercel Hobby rolling 24-hour deployment quota (`100` deployments / `86,400`s) hit during frequent doc/CI pushes | Delayed live production deployment verification | Added `"git": { "deploymentEnabled": false }` in `vercel.json`, `paths-ignore` in `.github/workflows/vercel-deploy.yml`, and switched deploys to manual `workflow_dispatch` | **Resolved** |
| **IMP-S4-03** | Windows PowerShell 5.1 default ANSI encoding introduced mojibake in `README.md` | Garbled punctuation/table symbols in repository documentation | Normalized `README.md` to UTF-8 without BOM via .NET `UTF8Encoding($false)` | **Resolved** |
