<div align="center">

<h1>HOPE, Inc. ERP</h1>

<p>
  <strong>Enterprise Resource Planning Workspace</strong> · Customers, Point-in-Time Pricing, HR & Sales Operations
</p>

<p>
  <a href="https://gerodiaspt.vercel.app"><img src="https://img.shields.io/badge/Live_App-gerodiaspt.vercel.app-0f172a?style=flat-square&logo=vercel" alt="Live App" /></a>
  <a href="https://github.com/JoeyGerodiasJr/Gerodias_PT/releases/tag/v1.0.0"><img src="https://img.shields.io/badge/Release-v1.0.0-2563eb?style=flat-square" alt="Release v1.0.0" /></a>
  <img src="https://img.shields.io/badge/Smoke_Tests-47%2F47_Passing-16a34a?style=flat-square" alt="47/47 Smoke Tests Passing" />
</p>

<p>
  <a href="https://gerodiaspt.vercel.app">Live Workspace</a> •
  <a href="#core-modules">Core Modules</a> •
  <a href="#security--architecture">Architecture</a> •
  <a href="docs/s4-review-retro.md">Sprint Docs</a>
</p>

<br />

<img src="https://github.com/user-attachments/assets/367b0e6e-7dee-4b11-9e5f-bed5e7daad3c" alt="HOPE, Inc. ERP — Module Walkthrough" width="100%" />

</div>

## Overview

**Hope, Inc. ERP** (Gerodias_PT) is a full-stack enterprise resource planning workspace built for managing customers, dated product pricing, human resources, and sales operations from a single role-controlled portal.

Every operational flow—from customer payment-term setup and point-in-time price resolution to employee job history and sales order creation—is backed by server-side RBAC middleware, soft-delete integrity guards, and immutable PostgreSQL audit snapshots. Sprint plans, QA suites, and retrospectives are documented in [docs/](docs/) (see the [Sprint 4 Final Review & Retrospective](docs/s4-review-retro.md)).

## Core Modules

- **Authentication & User Governance:** Three-tier role hierarchy (Superadmin, Admin, User) with pending-account approval, last-Superadmin protection, and SHA-256 hashed single-use password reset tokens.
- **Granular 36-Right RBAC:** Module- and action-level permissions (View, Add, Edit, Delete) enforced both in the browser UI and across Express API endpoints.
- **Customers & Sales Operations:** Case-insensitive pg_trgm search, payment-term validation, auto-numbered sales headers, line-item add/edit/soft-delete with sale-date price history and live totals, and balance tracking.
- **Products & Point-in-Time Pricing:** Catalog management paired with dated pricehist records resolved via get_product_price_as_of(prodcode, target_date).
- **Human Resources & Job History:** Department, job role, and employee lifecycle tracking with automatic separation dates on soft-delete/restore and restricted salary visibility.
- **Printable Reports & Audit Trail:** Operational summaries alongside a Superadmin-only, filterable audit viewer for before/after JSON change logs recorded automatically in audit_log.

## Security & Architecture

| Mechanism | Implementation | Purpose |
| :--- | :--- | :--- |
| **Dual-Layer RBAC** | UI element gating + Express permission middleware | Prevents unauthorized UI actions and direct API bypasses across 36 rights |
| **Database Safeguards** | PostgreSQL BEFORE DELETE triggers & child-record checks | Blocks hard deletes and prevents archiving parents with active dependencies |
| **Audit Logging** | Trigger-driven audit_log JSON snapshots | Captures actor, action, and before/after record states on every mutation |
| **Session & Reset Security** | express-session, bcryptjs, expiring SHA-256 OTP hashes | Protects credentials and enforces single-use password recovery flows |

## Technology Stack

<div align="center">

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5, Vanilla JavaScript (ES6+), Tailwind CSS |
| **Backend** | Node.js (v20+), Express, express-session, bcryptjs |
| **Database** | PostgreSQL on Supabase (pg_trgm GIN indexes, Views, Triggers) |
| **CI/CD & Testing** | Node.js Smoke Suite (47/47), GitHub Actions, Vercel |

</div>

## Local Setup

1. Install dependencies:

       npm install

2. Copy .env.example to .env and configure SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SESSION_SECRET, and Resend credentials.
3. Run automated smoke tests and start the server:

       npm test
       npm start

## Project Team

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
