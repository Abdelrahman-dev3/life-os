# SaaS Interaction Validation

The public marketing route at `/` was opened in the browser and its **تسجيل الدخول** link was selected. It navigated to `/app` without triggering an authentication flow, confirming the public-to-workspace transition. The guest workspace remains in preview mode and exposes the user navigation correctly.

The protected administration route at `/admin` was opened directly in a guest browser session. It displayed the expected **سجّل الدخول أولًا** access state rather than platform data. The administrator API is covered by automated tests: a regular user receives `FORBIDDEN`, while an administrator receives the platform overview payload.

The administrator interface was visually verified in desktop and mobile previews. Its navigation uses internal view state for overview, users, activity, and analytics. The analytics item deliberately opens a clear coming-soon state instead of a non-functional placeholder. The return path to the user workspace is provided as `/app` in the administration sidebar.
