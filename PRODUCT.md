# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Confirmed by user:** two audiences matter equally.

- Requesters submitting a complaint and tracking its status; mobile-friendly access is a first-class need.
- Staff (agents/technicians and administrators) triaging and resolving complaints at desks; desktop is their primary setting.

Inferred from repository evidence: the product uses three roles — `Utilisateur`, `Technicien`, `Admin` — and the interface is French-language.

## Product Purpose

HelpDesk lets a requester submit and follow a complaint, lets a technician claim and resolve it, and lets an administrator oversee users, assignments, analytics and exports. Success means a requester can tell what happens next without asking, and a staff member can move the right ticket forward without hunting.

## Positioning

The product's concrete mechanism is a role-based complaint lifecycle with an explicit approval gate: a technician cannot close a complaint until the requester approves the proposed solution, and the requester can rate it once closed. Status changes are pushed in real time through SignalR and persisted as notifications. (Inferred from `README.md`, models and controllers.)

## Operating Context

French-language interface; ASP.NET Core 8 MVC with Razor views; role-aware dashboards; status badges; Chart.js dashboard charts; Excel/PDF exports; LocalDB demo accounts for local demonstration. The existing public landing page is anonymous; the rest of the app is role-protected. (Inferred from repository.)

## Capabilities and Constraints

Confirmed by user: replace the visual world, keep the functions. No feature or backend changes are part of this redesign.

Inferred, must be preserved: complaint create/edit/delete before processing; claim/assign; corrective actions; status transitions; approve/reject; close after approval; 1–5 star rating; per-role dashboards; user management; all-complaints table; Excel/PDF export; notification bell, toast and `Recent` endpoint; public landing, login, register, profile and privacy pages.

Open decision: whether to keep Bootstrap as the implementation base or replace it with a small custom CSS layer while staying inside Razor views.

## Product Principles

1. Task-first: the next useful action is visible before decoration.
2. Status is never ambiguous: the same status vocabulary appears on cards, tables, details and notifications.
3. Role-aware, not role-fragmented: one design system, with role-specific content and density.
4. Mobile parity for requesters; desktop efficiency for staff.
5. Preserve the workflow truth and existing functionality while replacing the look.

## Evidence on Hand

`README.md` documents features, roles, routes, workflow and demo accounts. `Views/` contains the incumbent screens; `wwwroot/css/site.css` and `wwwroot/js/site.js` contain the incumbent visual world and interaction layer. No deployed production URL, real user data, or brand assets were supplied.

## Product Principles Note

The principles above are derived from the confirmed redesign goal and the repository evidence; they are not new product claims.
