# HOPE, Inc. ERP

<p align="center">
  <img src="https://github.com/user-attachments/assets/367b0e6e-7dee-4b11-9e5f-bed5e7daad3c" alt="HOPE, Inc. ERP — Module Walkthrough" width="100%" />
</p>

## About the project

**HOPE, Inc. ERP** (Gerodias_PT) is a web-based enterprise resource planning platform that brings customer relationships, product pricing, employee records, and sales into a shared workspace. Teams can follow the full operational workflow—from managing customer payment terms and applying point-in-time product prices to recording sales transactions and tracking HR job history.

Granular 36-right role-based permissions ensure each user only accesses authorized modules and actions, while soft-delete safeguards, immutable database audit logs, and printable reports keep daily operations organized and accountable.

## Project documentation

Explore the [live production app](https://gerodiaspt.vercel.app) (1.0.0), the [Sprint 1–4 roadmap](docs/sprint-roadmap.md), the [Sprint 4 final review & retrospective](docs/s4-review-retro.md), and the [QA test suite](docs/testing/) for architecture details, 47/47 automated smoke test verification, and governance logs.

## Key capabilities

- **Customers & sales —** Maintain customer records and payment terms, create itemized sales transactions with auto-numbered IDs, and track payments and balances.
- **Products & pricing —** Manage the product catalog and dated price history (pricehist), with automatic point-in-time price resolution for each transaction date.
- **People & job history —** Organize departments, job roles, employee records, and career progression timelines, with automatic separation date handling and salary visibility rights.
- **Reports & audit trail —** Generate printable operational reports and inspect before/after JSON change snapshots in the database audit log (udit_log).
- **Access & governance —** Enforce 3-tier role hierarchy (Superadmin, Admin, User) and granular 36-right per-action RBAC across both UI controls and Express API routes.

## Built with

<div align="center">

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5 · JavaScript (ES6+) · Tailwind CSS |
| **Backend** | Node.js · Express · express-session · cryptjs |
| **Database** | PostgreSQL · Supabase (pg_trgm, Views, Audit Triggers) |
| **Quality & delivery** | Node.js Smoke Suite (47/47) · GitHub Actions · Vercel |

</div>

## Development team

<table>
  <tr>
    <td align="center" width="20%">
      <a href="https://github.com/JoeyGerodiasJr">
        <img src="https://github.com/JoeyGerodiasJr.png?size=120" width="84" alt="Joey Gerodias Jr." />
      </a>
      <br />
      <strong>Joey Gerodias Jr.</strong>
      <br />
      <sub>Scrum Master</sub>
      <br />
      <a href="https://github.com/JoeyGerodiasJr">@JoeyGerodiasJr</a>
    </td>
    <td align="center" width="20%">
      <a href="https://github.com/StevenAborde17">
        <img src="https://github.com/StevenAborde17.png?size=120" width="84" alt="Steven Aborde" />
      </a>
      <br />
      <strong>Steven Aborde</strong>
      <br />
      <sub>Developer</sub>
      <br />
      <a href="https://github.com/StevenAborde17">@StevenAborde17</a>
    </td>
    <td align="center" width="20%">
      <a href="https://github.com/KenjiRayTraquena">
        <img src="https://github.com/KenjiRayTraquena.png?size=120" width="84" alt="Kenji Ray Traqueña" />
      </a>
      <br />
      <strong>Kenji Ray Traqueña</strong>
      <br />
      <sub>DB Admin</sub>
      <br />
      <a href="https://github.com/KenjiRayTraquena">@KenjiRayTraquena</a>
    </td>
    <td align="center" width="20%">
      <a href="https://github.com/MatthewYoung23">
        <img src="https://github.com/MatthewYoung23.png?size=120" width="84" alt="Matthew Henry Young" />
      </a>
      <br />
      <strong>Matthew Henry Young</strong>
      <br />
      <sub>UI/UX Designer</sub>
      <br />
      <a href="https://github.com/MatthewYoung23">@MatthewYoung23</a>
    </td>
    <td align="center" width="20%">
      <a href="https://github.com/hazelespiso">
        <img src="https://github.com/hazelespiso.png?size=120" width="84" alt="Hazel Ann Espiso" />
      </a>
      <br />
      <strong>Hazel Ann Espiso</strong>
      <br />
      <sub>QA / Tester</sub>
      <br />
      <a href="https://github.com/hazelespiso">@hazelespiso</a>
    </td>
  </tr>
</table>
