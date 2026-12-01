# LIFE OS — Full-System QA and Development Plan

## Scope and acceptance boundary

This plan adapts the supplied QA protocol to **LIFE OS** rather than the unrelated property-management flows in the source brief. The product includes a public SaaS website, Manus OAuth account access, a personal workspace, fourteen life modules, tasks and filters, team invitations and roles, demo subscriptions, a platform administrator dashboard, and audit logging.

The current product deliberately excludes local email/password registration, password recovery, real Stripe Checkout, reservation/property workflows, and native push notifications. These are tracked as product follow-ups, not failed QA criteria.

## Route inventory

| Surface | Routes | Primary QA focus |
|---|---|---|
| Public | `/`, `/account`, `/invite/:token` | Conversion content, secure OAuth entry, invalid invitation handling |
| Workspace | `/app`, `/analytics`, `/tasks`, `/profile`, `/team`, `/billing` | Loading, authenticated actions, responsive controls, safe empty states |
| Life modules | `/plan`, `/religion`, `/health`, `/learning`, `/culture`, `/relationships`, `/projects`, `/finance`, `/volunteer`, `/journal`, `/ideas`, `/articles`, `/achievements`, `/will` | Module loading, CRUD affordances, filters, sorting, RTL layout |
| Administration | `/admin` | Guest/user denial, administrator metrics, activity tabs, audit log isolation |
| Error handling | `/404`, any unknown route | Clear recovery path and no broken shell |

## Role and data-boundary matrix

| Actor | Allowed scope | Must be denied |
|---|---|---|
| Visitor | Marketing site and account-entry page | Workspace writes, team records, billing state, admin metrics, audit log |
| Authenticated user | Own personal tasks, life records, workspace, demo plan | Platform administration and other users’ personal records |
| Team viewer/editor | Assigned workspace visibility or contribution according to role | Inviting, revoking invitations, changing roles |
| Team manager | Invitations and standard member management | Modifying workspace owner or manager-level access |
| Workspace owner | Workspace membership and plan demo controls | Platform-wide user and audit data unless also platform admin |
| Platform admin | Platform overview and audit log | None within current administration scope |

## Required workflow checks

| Workflow | Expected outcome |
|---|---|
| Account access | OAuth entry works from public and protected surfaces; no local password flow is implied |
| Task completion | Status changes persist for the signed-in user and show accessible success feedback |
| Filtering | Search, category, time period, status, priority, and sort controls operate without hiding valid records unexpectedly |
| Team invite | Only owner/manager can create a tokenized invitation; accepting user email must match invitation email |
| Role change | Viewer/editor cannot manage; manager restrictions are enforced; owner changes are blocked |
| Demo subscription | Paid-plan selection changes only the signed-in workspace’s demo state and clearly states that no charge is made |
| Audit log | Relevant plan and role actions write an event; only platform admins can retrieve platform audit data |

## Test execution strategy

The QA run combines typed server tests, route-load checks, direct-navigation authorization checks, visual checks at 390px, 768px, and 1280px widths, and review of development logs. It does not claim cross-browser, native-install, or real-payment verification that cannot be executed in the current environment.

## Production-readiness backlog

The next production milestones are: enable real Stripe with user-provided keys; add automated authenticated browser tests; add delivery for invitation email; validate the installed PWA on target mobile operating systems; and add rate limiting, notification delivery, and external monitoring.

## Execution notes — initial route sweep

The public landing page, account entry, workspace dashboard, tasks, team, billing, and administration route all rendered in the development preview at 1280px without a visible runtime failure. The workspace, team, billing, and administration views maintained the RTL visual hierarchy and showed their expected authenticated-preview states. The unknown-route fallback loaded successfully but exposed English copy and a left-to-right recovery action; this is logged as a localization defect for correction.

The analytics, profile, planning, spirituality, health, learning, culture, and relationships routes were also visually checked at 1280px. Each route loaded its expected dashboard or module shell, and the shared filters, search input, sorting controls, cards, status badges, and RTL side navigation remained visible without horizontal overflow. The profile page is intentionally lightweight and currently presents identity and sign-out only; richer account preferences are a product enhancement rather than a route failure.

The remaining life modules—projects, finance, volunteering, journal, ideas, articles, achievements, and legacy planning—were visually checked at 1280px and loaded their specialized labels, progress metrics, shared record filters, and sample records. A 390px mobile sweep covered marketing, tasks, team, billing, legacy planning, and administration. Navigation collapses cleanly, the task filters reflow into a readable vertical grid, cards remain within the viewport, the demo billing disclaimer is prominent, and the sensitive-data warning remains legible. No material horizontal overflow was observed in these selected breakpoints.

Recent development-server and request logs show successful current route and API responses during the QA sweep. Older Vite module-resolution messages exist from earlier scaffolding work, but the referenced pages now exist, the current server starts cleanly, and the final type-check and test suite are passing. The only current informational warning is an upstream baseline-browser mapping freshness notice, which does not indicate a product runtime failure.

At 768px, the dashboard, tasks, team, billing, and administration views preserve readable card grids and controls. The corrected unknown-route view now uses Arabic text, RTL direction, and a clear recovery action. The QA visual sweep has not surfaced a material layout defect at the selected desktop, tablet, or mobile breakpoints.

Direct navigation to `/admin` from an unauthenticated browser session was verified. The route showed the Arabic protected-access state and login action without exposing platform metrics, users, or audit records. This corroborates the server-side administrator access tests.

Direct navigation to `/team` from the same unauthenticated session showed the workspace shell in preview mode but no members, invitations, roles, or workspace records. The page instead presented a localized sign-in call to action. This is appropriate for a public preview and confirms that team data is not exposed before authentication.

The dedicated `/404` route was opened directly and showed the corrected Arabic fallback with its home recovery button. An invalid invitation route showed only the safe invitation-access prompt; no workspace identity, members, or invitation details were disclosed before login. On the public task preview, text search, period selection, and reset controls all accepted input and reset cleanly. The visitor preview intentionally contains no private tasks, so authenticated task mutation and result-list changes remain covered by the existing typed workflow tests rather than the unauthenticated browser session.

## QA outcome and prioritized development work

The current QA baseline is **ready for continued product iteration**, not for a claim of fully independent production certification. Route discovery covered the registered application routes. The QA run corrected the user-facing 404 localization defect, confirmed the core route and responsive experience at 390px, 768px, and 1280px, confirmed visitor protection for administration and team data, and completed the automated suite with 30 passing tests.

The highest-value next development work is to configure real Stripe test keys and test actual payment webhooks; add authenticated end-to-end browser coverage for task creation, invitation acceptance, role change, and plan transitions; implement invitation delivery by email; and validate the installed PWA on target mobile operating systems.

## PWA implementation and verification

LIFE OS now declares an Arabic RTL web manifest with standalone launch behavior, branded application metadata, install shortcuts, and an uploaded LIFE OS icon. The service worker uses a deliberately narrow strategy: API requests are never cached; navigation uses network-first with a cached route or Arabic offline fallback; and static scripts, styles, images, and fonts use cache-first behavior. Old cache versions are removed during activation, and a waiting worker is only activated after the user chooses the update action.

The PWA was verified in the browser preview. The manifest returned `start_url: /app`, `display: standalone`, and one application icon. The service worker registered at the application scope, and the offline fallback was present in Cache Storage with a successful response. The landing page also displayed the install card in a browser that offered the installation prompt.

The install card was inspected at 390px mobile and 768px tablet breakpoints on both the public home page and the guest task preview. It remained readable and dismissible without obscuring navigation, task creation, filters, or primary calls to action. The narrow fixed presentation may cover only lower scrollable content momentarily, not an interactive control, and can be dismissed.

The Arabic offline fallback was opened directly and its retry action was available. An in-app offline event displayed the status message and cleared after an online event. A versioned worker update was detected in the browser, exposed a visible “تحديث الآن” action, and activated successfully. Development-only visual previews then confirmed that both the offline and update banners remain within the viewport and clear of task actions at 390px and 768px. Final native-install behavior should still be rechecked from the published HTTPS domain on target operating systems.

## RTL motion, typography, and reconnect synchronization

LIFE OS now applies the Lama Sans family after verification against the supplied reference site, with local project-bound font assets at weights 400 through 900. Visual verification at 1280px and 390px confirmed the updated Arabic hierarchy remains readable across marketing and task views, with no material overflow. Motion uses short transform and opacity transitions for navigation, task rows, cards, primary actions, and completion feedback; all non-essential motion is disabled for users who request reduced motion.

Reconnect synchronization is intentionally constrained to queued **task status changes**. While offline, the latest requested status per task is kept in session-scoped browser storage and shown as an optimistic local update. When the open application regains connectivity, only recoverable network failures are retried; non-network failures are not replayed indefinitely, and sensitive actions such as team membership, invitations, subscriptions, deletions, and record creation are excluded. The PWA offline banner was retested to confirm it communicates this behavior and clears after an online event. Native background synchronization while the app is closed is not claimed.

The refreshed Lama Sans layout and interaction spacing were additionally reviewed at 768px for the public landing page and task workspace; the tablet layout retained clear hierarchy, working RTL alignment, and reachable task controls. The browser session available for this QA run remains a guest preview, so an authenticated end-to-end write/reconnect/resend cycle has not been executed in the browser. The queue coalescing and recoverable-network-error rules are covered by automated tests; a final manual signed-in check remains the production-readiness follow-up.
