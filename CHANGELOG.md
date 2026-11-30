# Changelog

All notable changes to **HelpDesk** from the first commit (`b653542`) through the current working tree on `redesign1`.

Dates use `YYYY-MM-DD`. Commit hashes are included so each entry can be traced in Git history.

---

## [Unreleased] — 2026-11-30 — working tree

> Not committed and not pushed yet.

### Fixed

- **Admin role changes to `Technicien` now work, including self-edits.** `AdminController.EditUser` no longer blocks an admin from changing their own role away from `Admin`. It keeps the Identity role and `ApplicationUser.Role` in sync, updates the security stamp so stale sign-in cookies cannot keep the old role, and refreshes the current user's cookie when editing themselves. If the edited user is the signed-in admin, the app redirects to the dashboard for the new role instead of back to the now-inaccessible admin area.
- **Role-change messaging is clear in FR/EN.** `Views/Admin/EditUser.cshtml` and `wwwroot/js/preferences.js` now explain re-authentication and the self-edit redirect instead of the removed self-edit restriction.

### Verification

- `dotnet build --no-restore`: **0 warnings, 0 errors**.
- Admin editing another user: changing `Utilisateur Demo` from `Utilisateur` to `Technicien` updated both `AspNetUserRoles` and `AspNetUsers.Role` and rotated the security stamp; QA data restored afterwards.
- Admin self-edit: changing `admin@helpdesk.com` from `Admin` to `Technicien` redirected to `/Technician/Dashboard`; QA data restored and the admin session reset.

### Preserved constraints

- Dark-only interface; no light/system theme toggle.
- FR/EN language toggle and French-first copy remain intact.
- Literal `{{lien_conditions_utilisation}}` in the landing footer remains unchanged.
- All routes and role guards remain unchanged.
- CSS animations/transitions and `scroll-behavior` remain globally disabled; motion stays JS-driven through `HDMotion`.
- Uiverse-derived elements keep their exact credit comments, scoped/renamed classes, visuals, animations, and behavior.

---

## [1.2.1] — 2026-11-30 — `ad52b0d`

**Fix technician action binding, PDF export, landing cube copy, and add full changelog**

### Fixed

- **Technician corrective actions now submit correctly.** `TechnicianController.AddAction` now binds the `AddAction.*` field names produced by `Views/Technician/Details.cshtml` using `[Bind(Prefix = "AddAction")]`. The UI POST previously returned `404`.
- **Admin PDF export now renders successfully.** `Services/ExportService.cs` no longer uses the unavailable `Arial` font family; it uses QuestPDF's bundled `Lato` family. A second layout failure in the fixed-size `HD` logo tile was also fixed by replacing inner padding with `AlignCenter()` + `AlignMiddle()`.
- **Landing GitHub cube copy no longer reads as placeholder text.** The Uiverse cube faces now say `Voir le projet` / `Sur GitHub` in French and `View the project` / `On GitHub` in English. The Uiverse credit comment, scoped classes, animation, hover/focus behavior, and link semantics are unchanged.
- Added the new cube labels to the runtime FR/EN dictionary in `wwwroot/js/preferences.js`.

### Added

- This `CHANGELOG.md` with the complete history from the first version.

### Verification

- `dotnet build --no-restore`: **0 warnings, 0 errors**.
- Technician action form: selecting `Diagnostic`, submitting, and reloading `Technician/Details/3` showed the saved corrective action and no `404`.
- Admin PDF export: `/Admin/ExportToPdf` returned `200`, `application/pdf`, with `%PDF-` bytes and a valid PDF payload.
- Landing cube: French and English labels verified through the language toggle; hover/focus cube motion verified through `HDMotion`.
- QA data restored after the action-binding test (test action removed, request status and timestamp reset).
- QA browser tab closed and the QA server stopped.

### Preserved constraints

- Dark-only interface; no light/system theme toggle.
- FR/EN language toggle and French-first copy remain intact.
- Literal `{{lien_conditions_utilisation}}` in the landing footer remains unchanged.
- All routes and role guards remain unchanged.
- CSS animations/transitions and `scroll-behavior` remain globally disabled; new motion is JS-driven through `HDMotion`.
- Uiverse-derived elements keep their exact credit comments, scoped/renamed classes, visuals, animations, and behavior.

---

## [1.2.0] — 2026-11-30 — `dc8c093`

**Add request evidence, animated confirmation, and dashboard spacing polish**

### Added

- **Request evidence.** `Reclamation` gained screenshot and logs support with migration `20261129224802_AddRequestEvidence`.
- `Services/RequestAttachmentService.cs` for validating, saving, and deleting uploaded request screenshots.
- Shared `Views/Shared/_RequestEvidence.cshtml` partial for consistent evidence display across user, technician, and admin-facing details views.
- Optional screenshot upload and logs field on request creation, with local thumbnail preview and upload cleanup on delete.
- Animated request-created confirmation card in `Views/Shared/_Layout.cshtml`, driven by `HDMotion` springs in `wwwroot/js/site.js`; reduced-motion users get the final state immediately.
- Uiverse-derived animated sign-in loader in `wwwroot/css/auth-loader.css` and `wwwroot/js/auth-loader.js`, adapted to `HDMotion` because CSS transitions are globally disabled.
- Uiverse-derived GitHub cube button in `wwwroot/css/github-cube-button.css` and `wwwroot/js/github-cube-button.js`, with scoped `hd-gh-*` classes and preserved credit comment.
- `wwwroot/uploads/requests/.gitkeep` and ignore rules for uploaded evidence files.

### Changed

- `ReclamationController`, `UserController`, `AppDbContext`, `ReclamationCreateViewModel`, and `ReclamationViewModel` updated for screenshot/logs persistence.
- Create, details, dashboard, privacy, account, and admin views updated to show evidence and improve spacing.
- `landing.js`, `preferences.js`, and `site.css` updated for the new confirmation, loader, cube interaction, and responsive polish.

### Notes

- Other environments must run `dotnet ef database update` to apply `20261129224802_AddRequestEvidence`.

---

## [1.1.0] — 2026-11-29 — `7811155`

**Redesign 1: premium bento UI, motion system and sign-up polish**

### Added

- `DESIGN.md`, `PRODUCT.md`, and `landing.md` documenting the product and visual direction.
- Full dark bento design system with self-hosted Geist, General Sans, Caveat, IBM Plex Mono, and Plus Jakarta Sans fonts.
- Self-hosted Tabler icon set and `wwwroot/css/tabler-icons.css`.
- `wwwroot/js/motion.js` with a shared reduced-motion gate, spring engine, scroll/reveal helpers, and interaction motion.
- `wwwroot/js/preferences.js` and `Views/Shared/_Preferences.cshtml` for FR/EN language switching with dark-only theme behaviour.
- `wwwroot/js/landing.js` and `wwwroot/js/auth-motion.js` for landing-page sequences and authentication motion.
- New `wwwroot/img/weblogo.png`, favicon, and apple-touch icon.

### Changed

- Every major Razor view restyled: landing, login, register, profile, admin, technician, user, reclamation, shared layout, sidebar, status badge, and error pages.
- Sign-up and login screens polished with the new visual system.
- `Program.cs` updated for the new static assets and middleware needs.
- `site.css` and `site.js` rewritten around the premium dark theme, bento cards, scoped motion, and reduced-motion support.

### Design rules established

- Dark mode only; language toggle remains.
- No CSS keyframes, CSS transitions, or `scroll-behavior` animations; motion is written in JavaScript with transform/opacity/custom properties.
- `prefers-reduced-motion: reduce` is respected through `HDMotion.canAnimate()` and spring snapping.

---

## [1.0.0] — 2026-11-27 — `5de1d09`

**Complete role-based HelpDesk modules, premium UI, notifications, ratings, exports and documentation**

### Added

- Complete role-based modules:
  - `AdminController` with dashboard, user management, complaint overview, technician assignment, and exports.
  - `TechnicianController` with available complaints, claim flow, assigned work, corrective actions, status updates, and closure.
  - `UserController` with canonical complaint create/edit/delete/details flows and solution approval/rejection.
  - `NotificationsController` for recent notifications and mark-as-read endpoints.
- SignalR real-time notifications with `Hubs/NotificationHub.cs`, persisted `Notification` model, and `Services/NotificationService.cs`.
- Migrations `20261124212751_AddNotifications` and `20261125180025_AddAverageRatingToUser`.
- User ratings with 1–5 stars, optional comments, and `ApplicationUser.AverageRating`.
- `Services/ExportService.cs` with ClosedXML Excel export and QuestPDF PDF export.
- Admin, technician, user, and shared auth/additional Razor views and typed view models.
- `.gitignore` and expanded `README.md` documentation.

### Changed

- `IdentitySeeder.cs` seeded roles and demo accounts.
- `Program.cs` wired SignalR, notification services, export services, and role-based access.
- `AppDbContext`, `Reclamation`, `ApplicationUser`, `AccountController`, `HomeController`, layout, sidebar, and existing user complaint views expanded for the full workflow.
- `site.css` and `site.js` updated for the richer UI and notification client.

### Removed

- Accidentally committed `bin/` and `obj/` build artifacts, now prevented by `.gitignore`.

---

## [0.2.0] — 2026-11-23 — `bdf8db6`

**First push: functional ASP.NET Core MVC foundation**

### Added

- ASP.NET Core 8 MVC project with Razor views, ASP.NET Core Identity, EF Core, and SQL Server/LocalDB.
- Initial migrations `20261121140001_InitialIdentity` and `20261121140721_InitialCreate`.
- Core domain models: `ApplicationUser`, `Reclamation`, `CorrectiveAction`, and `ReclamationStatus`.
- Initial controllers: `AccountController`, `HomeController`, and `ReclamationController`.
- Initial account, home, reclamation, and shared Razor views plus partials such as `_Layout`, `_Sidebar`, `_LoginPartial`, `_StatusBadge`, and `_ValidationScriptsPartial`.
- View models for login, registration, and complaints.
- Bootstrap, jQuery, jQuery Validation, and custom `site.css` / `site.js`.
- Application settings, launch profiles, favicon, and project file.

### Notes

- Build artifacts were included in this commit and later removed in `1.0.0`.

---

## [0.1.0] — 2026-11-23 — `b653542`

**First commit**

### Added

- Initial `README.md` project overview.

---

## Full end-to-end QA summary

A complete manual web pass was completed across public, user, technician, and admin roles.

### Verified

- All GET routes loaded for each role.
- Role guards redirected unauthenticated and wrong-role access correctly.
- No horizontal overflow at `320`, `390`, `768`, `1024`, and `1440` px widths.
- FR/EN toggle updated visible copy, including newly added cube labels.
- Literal `{{lien_conditions_utilisation}}` remained unchanged.
- Screenshot upload, upload rejection, evidence rendering, and upload cleanup worked.
- Animated success card and notification toast behaviour worked.
- Claim → corrective action → resolved → approval/rating → close lifecycle worked.
- Technician assignment and Excel export worked.
- PDF export was found failing, then fixed and re-verified.
- `HDMotion.canAnimate()` returned `false` under reduced motion; CSS animation and transition counts were `0`, and `scrollBehavior` was `auto`.
- No unexpected console errors or failed application requests; the only browser warning observed was tracking prevention blocking storage for a jsDelivr CDN resource.

### QA data

- `HD-2026-005` was moved through claim → action → resolved → approved/rated → closed.
- `HD-2026-006` was created, verified, and deleted through the UI.
- The temporary action used to verify the `AddAction.*` binding fix was removed and `HD-2026-002` was restored to its prior state.
- Uploaded QA screenshots remain ignored except `.gitkeep`.

---

## Migration reminder

The database schema includes five migrations:

1. `20261121140001_InitialIdentity`
2. `20261121140721_InitialCreate`
3. `20261124212751_AddNotifications`
4. `20261125180025_AddAverageRatingToUser`
5. `20261129224802_AddRequestEvidence`

On a fresh checkout, run:

```bash
dotnet ef database update
```
