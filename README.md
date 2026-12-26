# Prakriva

An Ayurvedic diet/wellness planning app connecting doctors and patients. Doctors
manage patients, build recipes and diet charts, review dosha/consultation
data, and run maternal disease-risk screening for their pregnant patients;
patients complete an Ayurvedic health questionnaire, list the foods in their
kitchen, get a personalized diet plan, get exercise suggestions matched to the
risks their health check flagged, compare prices on the kit their stage of care
calls for, and join peer-support community circles.

Patients pick their **care tracks** at signup — pregnancy, PCOD/PCOS, both, or
neither — which decides which tabs they see and which nutritional targets their
plan starts from. See "Care tracks" below.

The whole app is **multilingual**: a language picker in the header of every
screen translates the entire site — not just menus — into any of the languages
listed under "Language and translation" below.

## Tech stack

- **Frontend**: React + TypeScript + Vite, shadcn/ui + Radix + Tailwind CSS,
  React Router.
- **Backend**: Python/Flask API providing dosha estimation, calorie
  calculation, meal planning, plan storage, and the maternal disease detection
  pipeline (XGBoost anaemia + pregnancy-risk, GDM and preeclampsia logistic
  regressions, and a thyroid neural network — all run in numpy).
- **Supabase**: Postgres database + auth, using row-level security. Profile
  photos use the optional `avatars` storage bucket, and fall back to a local
  copy when it does not exist.
- **Translation**: a curated dictionary for the app chrome plus a runtime page
  translator that machine-translates everything else, in the browser. No key
  and no service to run; the Flask backend exposes `/translate` only as a
  fallback for networks that block the public endpoint.
- **Tests**: Vitest + React Testing Library (frontend, jsdom), pytest
  (backend).
- **Deployment**: the frontend deploys to **Vercel** (Root Directory = repo
  root, Vite framework preset) and the Flask backend deploys to **Render** from
  the committed `render.yaml` blueprint. The frontend reaches the backend via
  `VITE_API_URL`. See "Deployment" below.

## Project structure

- `src/` — frontend. Routes are split into `patient/` and `doctor/` areas
  (`src/pages/patient`, `src/pages/doctor`) behind `PatientLayout` /
  `DoctorLayout`. App-wide state lives in `src/context` (`AppContext`,
  `FoodContext`). Data access to Supabase and other APIs lives in
  `src/services` and `src/lib`. Shared TypeScript types live in `src/types/`.
- `src/components/chat/Assistant.tsx` — the app's assistant, **Ask Prakriva**,
  on both the patient and the doctor side. It opens from "Ask Prakriva" in the
  side navigation and from the centre button of the phone tab bar. There is no
  mascot: the panel is a plain reading column with the brand mark. Its
  unprompted nudges and suggested questions come from `src/lib/assistantCues.ts`.
- `src/components/ui/logo.tsx` — the `Logo` component. See "Brand marks".
- `src/lib/motion.ts` — the entrance shared by every floating surface (menus,
  popovers, selects, tooltips, hover cards): which `origin-*` a surface grows
  from, and when its keyframes are allowed to start. See "Motion and
  illustration".
- `src/components/landing/` — the sections of the landing page: `HeroKolam.tsx`
  (the full-screen hero), `WordKolam.tsx` (its kolam, with what Prakriva does
  in the end loops), `OneRecipe.tsx`,
  `InsideApp.tsx`, `HowItWorks.tsx`, `ForPractitioners.tsx` (a sample health
  check), `SiteFooter.tsx` (also the one-line footer on the auth screens) and
  all the copy in `landingContent.ts`. See "Landing page".
- `src/lib/kolam.ts` and `src/components/ui/kolam-line.tsx` — kolams: the
  tracing that finds a pattern of one unbroken line, and the drawing of it to
  a share. `kolam-ribbon.tsx` is the large woven one and `living-kolam.tsx`
  the thin line, moving. See "The kolam".
- `src/pages/auth/` — the combined sign-in / sign-up screen mounted at
  `/auth/:role`, split by layer:
  - `Login.tsx` — form state and orchestration for both roles.
  - `AuthShell.tsx` — the page round every signed-out form, beside a kolam
    that draws itself as the form is filled in.
  - `ResetPassword.tsx` — `/auth/reset`, where the emailed reset link lands.
  - `PasswordInput.tsx` — a password field with a show/hide button.
  - `AccountFields.tsx` — the name/email/password fields, shared by step 1 of
    both wizards and the sign-in form.
  - `DoctorSignupSteps.tsx` — the four-step doctor wizard (account, license,
    expertise, practice), with its option lists in `doctorProfileOptions.ts`.
  - `PatientSignupSteps.tsx` — the two-step patient wizard (account, then care
    tracks and their track-specific questions), with its constants in
    `patientTrackOptions.ts`.
  - Auth calls live in `src/services/authService.ts`; license formats,
    the registry lookup and profile scoring in `src/lib/licenseVerification.ts`.
- `src/i18n/` — language support. `translations.ts` holds the language
  catalogue and the hand-written dictionary for the app chrome;
  `pageTranslator.ts` is the runtime DOM translator that covers everything
  else. `src/context/I18nContext.tsx` owns the current language and starts and
  stops the translator; `src/services/translationService.ts` does the
  batching, caching and provider fallback. See "Language and translation".
- `src/components/settings/AccountSettings.tsx` — the settings screen both
  roles share (`src/pages/patient/Settings.tsx`, `src/pages/doctor/Settings.tsx`
  pass in their own toggles). Signing out lives here, not in the sidebar.
- `src/components/ProfilePhoto.tsx` + `src/services/avatarService.ts` — the
  profile picture and its upload/replace/remove flow.
- `src/services/dataExportService.ts` — "Export my data" in Settings; collects
  the signed-in patient's own rows and downloads them as JSON.
- `src/lib/theme.ts` — light/dark/system theme, applied as a class on `<html>`
  before the first render (`src/main.tsx`).
- `src/lib/doctorChatAnswers.ts` — answers the doctor's data questions
  (patient summary, counts, risk, adherence, allergies) from the chatbot's
  loaded records, labelled as such; see "Written analysis and the chatbot".
- `src/lib/recipeMacros.ts` — a FoodOScope recipe's calories, protein, carbs
  and fat under whichever field names its endpoint uses. Food Explorer adds
  recipes through it, fetching the full recipe first when the list left the
  macros out, so the selection summary never adds up 0g. See "FoodOScope API key
  rotation".
- `src/lib/backendAuth.ts` — `backendAuthHeaders()`, the signed-in user's
  `Authorization: Bearer <token>` header for calls to the Flask backend. See
  "Backend authentication".
- `src/test/` — Vitest setup (`setup.ts`), the Supabase client mock
  (`supabaseMock.ts`) and `renderPage.tsx` (renders a page with the router and
  a fresh react-query client, which pages need since they load through
  `useCachedPageData`). Tests themselves sit in `__tests__/` folders next to
  the code they cover.
- `backend/` — Flask API (`app.py`) providing dosha estimation
  (`dosha_estimator.py`, `dosha_model.pkl`), calorie calculation
  (`calorie_calculator.py`), meal planning (`planner.py`), and dataset/DB
  access (`dataset_loader.py`, `db.py`). Config comes from `config.py` and
  `backend/.env` (see `backend/.env.example`). `auth.py` holds the bearer-token
  checks (`require_auth`, `require_self`, `require_admin`) and the
  doctor-patient access rule (`can_access_patient`); see "Backend
  authentication".
- `backend/disease_detection/` — the maternal disease detection pipeline:
  input/output models (`schemas.py`), the rule-based baseline detectors
  (`rules.py`), clinical next steps (`recommendations.py`) and the detector
  registry (`pipeline.py`). The `ml/` subpackage holds the XGBoost anaemia +
  pregnancy-risk models, their shared feature transform (`featurize.py`),
  inference (`inference.py`), detectors (`detectors.py`) and the training script
  (`train_maternal_models.py`), plus the GDM logistic regression
  (`gdm_featurize.py`, `train_gdm_model.py`, `gdm_model.json`) and the thyroid
  network (`thyroid_featurize.py`, `convert_thyroid_model.py`,
  `thyroid_model.npz`) and the preeclampsia logistic regression
  (`preeclampsia_featurize.py`, `convert_preeclampsia_model.py`,
  `preeclampsia_model.json`). See "Disease detection" below.
- `render.yaml` — Render blueprint for deploying the Flask backend.
- `supabase/` — SQL migrations for the Supabase project, plus the demo seeds
  `demo_doctors.sql` and `demo_patients_and_requests.sql` (see "Demo doctor
  accounts"), including
  `disease_screenings.sql` for the screening history table,
  `lifestyle_logs.sql` for the Lifestyle Tracker's daily sleep/activity/
  hydration log, `patient_pantry_items.sql` for the patient kitchen list and
  `community.sql` for the community circles, their memberships and their chat,
  `pcos_tracking.sql` for the care-tracks column, the PCOD/PCOS trackers
  (`menstrual_cycle_logs`, `missed_cycle_months`, `weight_logs`, `acne_logs`)
  and the private `acne-photos` storage bucket, and `profile_avatars.sql` for
  the public `avatars` bucket profile photos live in.
- `src/components/wellness/ExercisePlan.tsx` — the one rendering of an exercise
  suggestion, shared by the Lifestyle Tracker (where minutes are logged against
  each exercise), the patient's health-check results and the doctor's Patient
  Analysis, so the three cannot drift apart. The picks themselves come from
  `src/lib/exerciseRecommendations.ts`. See "Exercise suggestions" below.
- `src/lib/healthTrack.ts` + `src/services/healthTrackService.ts` — which care
  tracks a patient is on (a set — pregnancy and PCOS can both apply), and the
  two places they are stored. See "Care tracks".
- `src/lib/cycleTracking.ts`, `src/lib/weightLog.ts`, `src/lib/acneGuidance.ts`
  and `src/lib/pcosInsights.ts` — the PCOD/PCOS domain model: cycle analysis,
  weight trends, acne guidance, and the combined insight that tunes the diet
  plan. All pure and unit-tested, with the Supabase side in the matching
  `src/services/*LogService.ts` files.
- `src/components/patients/` — shared patient-selection UI:
  `PatientPicker.tsx` (searchable dropdown over the signed-in doctor's own
  patients, by name or patient code) and `PatientPantryPanel.tsx` (the doctor's
  read-only view of a patient's kitchen). Both are backed by
  `src/hooks/useDoctorPatients.ts`.
- `src/pages/doctor/PlanBuilder.tsx` (`/doctor/recipes`, "Plan builder" in the
  menu) — one screen that combines dosha-based generation with hand editing.
  `ChoosePatient` picks the patient; `usePlanBrief` loads their dosha profile,
  targets and restrictions (via `dietChartService.ts`) and `BriefTiles` shows
  them. `WeekWindow` is the plan's hero (meals planned, and the week as seven
  stacks of four blocks), `DayMenu` the chosen day's
  meals, `FoodPicker` the search to add a food, and `PlanBoard` the
  drag-and-drop board (`src/lib/mealBoard.ts` holds its pure rules). Generate
  composes a plan with Gemini and drops the days onto the same board, so the
  doctor can rearrange it before saving. `PlanTable` is the printable sheet
  behind "Print or save". All of these live in `src/components/doctor/plan/`.
  See "Diet chart generation" below for what feeds the generator. Loading an
  existing saved plan for editing (from the Diet Chart viewer's Edit button,
  `?editPlanId=&patientId=`) fills the same board.
- `src/lib/doctorPatient.ts` — the small helpers the doctor screens share for
  a patient (display name, which care tracks they are on).
- `src/lib/localCache.ts` + `src/hooks/usePersistentState.ts` — the
  localStorage cache that keeps in-progress work (meal-plan drafts, the food
  palette, a generated diet chart, the selected patient) across a page refresh.
  See "Caching" below.
- `src/index.css` — the design system: shadcn/Tailwind CSS variables for a
  light page (`--background`, a pale lilac mist), white cards, berry
  `--primary` and a night plum `--accent`, plus the four tile fills
  (`--tile-rose`, `--tile-marigold`, `--tile-lilac`, `--tile-leaf`) and the
  `--mark-*` colours drawn on top of them. Type is Rethink Sans (with Anek
  Devanagari for Devanagari scripts). See "Color" below.
- `src/lib/chartColors.ts` — the palette for Recharts, which takes raw color
  strings and so can't use Tailwind classes. Tuned to the berry family, with
  adjacent series separated by lightness as well as hue.
- `src/components/ui/page-hero.tsx` + `hero-figure.tsx` — the top of every
  app page: the number cut from a photograph and the photo window beside it.
  See "The number and the window" below. `src/lib/dayCopy.ts` holds the
  greeting, short times and the next-meal sentence used on Today and My plan.
- `src/components/illustrations/LineArt.tsx` — the app's line-art marks
  (`Bloom`, `Expecting`, `Cradle`, `Cycle`, `Plate`), which draw their own
  strokes on mount. `lifeStageArt.tsx` maps a life stage to one of them. See
  "Motion and illustration" below.
- `src/lib/lifeStage.ts` — what life stage a patient is in (pregnancy,
  postpartum, menopause, general wellness) and what the app shows for it:
  label, illustration, badge styling and nutrition tips. Pure and testable;
  distinct from `healthTrack.ts`, which is the set of *care pathways* she opted
  into and can hold several of at once.
- `src/components/ui/reveal.tsx` and `src/hooks/useCountUp.ts` — the two motion
  primitives: staggered entrance, and figures that count up.
- `src/lib/shop/` + `src/data/shopCatalogue.ts` — the patient shop: search,
  stage-aware recommendations, and the outbound-link host allow-list. See
  "Shop (price comparison and referral)" below.
- `public/` — static assets served as-is: `logo.png` (the badge brand mark,
  also used as the browser-tab favicon and the social preview image),
  `logo-wordmark.webp` and `logo-butterfly.webp` (the cream-on-transparent
  wordmark and butterfly), `photos/` (the garden photographs behind hero
  panels), `landing/` (pictures of real screens and tiles used on the landing
  page),
  `shop/` (one WebP photograph per shop product, ~450 KB for all 32), and the
  standalone `mealCompatibility.html` "Food Compatibility" tool (Ayurvedic
  viruddha ahara / incompatible-combination checker). It is served directly at
  `/mealCompatibility.html`, and the patient **Food Compatibility** page
  (`/patient/food-compatibility`, `src/pages/patient/FoodCompatibility.tsx`)
  embeds it in an iframe so it is reachable from the patient sidebar.
- `vercel.json` — frontend-only: Vite framework preset builds to `dist/`,
  with a catch-all rewrite to `index.html` for client-side routing.

## Getting started

Frontend (run from repo root):

- `npm install`
- `npm run dev` — start the Vite dev server
- `npm run build` — production build
- `npm run build:dev` — development-mode build
- `npm run lint` — ESLint
- `npm run preview` — preview a production build
- `npm run test` — run the Vitest suite once
- `npm run test:watch` — re-run tests on change
- `npm run test:coverage` — run with a V8 coverage report into `coverage/`

npm is the supported package manager; `package-lock.json` is the lockfile of
record.

Backend (run from `/backend`):

- `pip install -r requirements.txt` (add `-r requirements-dev.txt` for pytest)
- `python run.py` or `python app.py` — start the Flask API
- `python -m pytest tests/` — run the backend suite. `backend/tests/conftest.py`
  supplies placeholder Supabase credentials, so this needs no `.env` and makes
  no network calls.

### Cross-role sign-in protection

Signing in with doctor credentials on the patient page (or vice versa) is
rejected: the session is ended immediately and a toast directs the user to the
correct sign-in page. This prevents a doctor from silently landing on the
patient dashboard (or a patient on the doctor's).

### Backend authentication

The Flask backend holds the Supabase **service-role** key, which bypasses row
level security, and it pays for every Gemini/Groq/OpenAI call. So it cannot
rely on RLS to know who is asking: the routes that read or write patient data
or spend model quota require the signed-in user's Supabase access token as
`Authorization: Bearer <token>`, verified with Supabase on every request
(`backend/auth.py`). The frontend attaches it through `backendAuthHeaders()`
(`src/lib/backendAuth.ts`) in `analysisService.ts` and `dietChartService.ts`.

| Needs a signed-in user | Public |
| --- | --- |
| `/assistant/chat`, `/assistant/doctor-chat`, `/assistant/ask` | `/`, `/health` |
| `/analysis/screening`, `/analysis/extract-report`, `/analysis/acne-photo` | `/analysis/status` |
| `/diet-chart/generate`, `/generate` | `/translate` (the logged-out landing page uses it) |
| `/plan/<id>`, `/plan/<id>/edits`, `/plan/<id>/edit`, `/plan/<id>/feedback` | `/dosha/predict`, `/calories/calculate` |
| `/user/<id>/plans` (own id only), `/analytics` (admins only) | `/disease/conditions`, `/disease/screen`, `/datasets/info`, `/test/validate` |

The public ones are free, stateless calculations that read no stored data.
Without a token the protected ones answer **401**; with one that is not allowed
the record, **403**.

**Who may touch a plan.** A plan belongs to its `user_id`. The patient herself
and any doctor *treating* her may read it and its edits — "treating" meaning a
`consultation_requests` row between them in `pending`, `accepted` or
`completed`, the same `TREATED_STATUSES` the doctor's patient list uses
(`src/hooks/useDoctorPatients.ts`). Only a treating doctor may file an edit,
and edits and feedback are recorded under the verified caller: a `doctor_id` or
`user_id` in the body is optional now, and refused if it names anyone else.
`/generate` saves the plan for `Patient_ID` (or the caller when it is absent),
which must likewise be the caller or a patient she treats.

**Deploying a change to this.** Sending the header is harmless to a backend
that does not check it, so ship the frontend before (or with) the backend.
A browser tab still running the previous frontend will get 401s from the AI
features until it is reloaded.

### Signing up with an email that already has an account

Worth knowing when testing the auth screen, because Supabase makes this case
look like the opposite of what it is. With **Confirm email** on (the default),
Supabase will not confirm or deny that an address is taken: `signUp()` for an
existing account returns *success* — no error, no session, and an obfuscated
user whose `identities` array is empty. A genuinely new signup always comes
back with one identity, and that is the only thing separating the two.

`signUpUser()` (`src/services/authService.ts`) checks for it and raises
`EmailAlreadyRegisteredError`, so the screen sends the person to sign-in with
her email kept and the password she just chose cleared. Without that check the
response is indistinguishable from "confirmation email sent", and the account
she is told was created does not exist — leaving every later sign-in failing
with "Invalid credentials" on a password that was never set.

### Resetting a password

"Forgot password?" on the sign-in form calls `requestPasswordReset()`, which
has Supabase email a link to `<site>/auth/reset`. **Add that address to
Authentication > URL Configuration > Redirect URLs in Supabase** for each site
(production, previews, `http://localhost:8080`), or the link opens the site's
home page instead. The screen never says whether an address has an account.
`/auth/:role` also takes `?mode=signup` and `?mode=forgot` to open on that form.

## Testing

Frontend tests run under Vitest in a jsdom environment, configured in
`vitest.config.ts` (kept separate from `vite.config.ts` so the dev/build
config stays free of test concerns). `src/test/setup.ts` loads the
jest-dom matchers and shims the browser APIs the UI primitives rely on but
jsdom does not implement: `ResizeObserver`, `matchMedia`, pointer capture, and
`HTMLDialogElement`'s `showModal`/`show`/`close` (jsdom renders `<dialog>` but
gives it no methods, and Dialog/AlertDialog/Sheet/Drawer are all built on it).

Coverage is focused on authentication, since that is the gate on both roles:

- `src/lib/__tests__/licenseVerification.test.ts` — license number formats per
  medical council, the registry lookup, profile scoring and badge tiers.
- `src/services/__tests__/authService.test.ts` — signup metadata for each role,
  role lookup with retries, post-auth routing, and Supabase error mapping.
- `src/pages/auth/__tests__/Login.test.tsx` — the rendered screen for both
  roles: patient sign-in and sign-up, doctor sign-in, cross-role sign-in being
  turned away, and the full four-step doctor sign-up wizard including license
  verification.
- `src/pages/auth/__tests__/passwordReset.test.tsx` — asking for a reset link,
  a link that has run out, and saving a new password.
- `src/lib/__tests__/backendAuth.test.ts` and the "authentication" block of
  `src/services/__tests__/analysisService.test.ts` — the bearer header sent to
  the backend, its absence when signed out, and a session that cannot be read
  not stopping the request.
- `src/services/__tests__/diseaseDetectionService.test.ts` — the questionnaire →
  screening-form mapping, the screening API client, and the Supabase read/write
  of stored screenings (including the missing-table fallback).
- `src/services/__tests__/pantryService.test.ts` — the pantry row ↔ item
  mapping, insert defaults, error propagation and ingredient deduplication.
- `src/services/__tests__/foodoscopeApi.test.ts` — the ingredient recipe search,
  including a 404 (no recipe matches every ingredient) reading as an empty
  result rather than a failure.
- `src/services/__tests__/foodoscopeKeyRotation.test.ts` — key rotation against
  FoodOScope's real failure shapes: moving past a key that answers
  `400 Not enough tokens`, staying on the working key afterwards, a genuine
  `400` still failing fast, and a readable error when every key is exhausted.
- `src/services/__tests__/foodoscopeLimit.test.ts` — the 10-result cap on every
  request, leaving every other query parameter byte-for-byte as it was.
- `src/lib/__tests__/recipeMacros.test.ts` — macros read under each endpoint's
  field names, missing values left undefined rather than counted as 0, and
  whole-dish macros scaled to the serving its calories describe.
- `src/services/__tests__/dietChartServing.test.ts` — the fallback chart's
  meals: per-serving macros, no 0 g fat or carbs where calories are known, and
  a saved board repaired (filled, scaled, local foods untouched).
- `src/context/__tests__/FoodContext.test.tsx` — the saved selection corrected
  once: scaled in place, filled from the full record, local foods untouched.
- `src/lib/__tests__/doctorChatAnswers.test.ts` and the doctor cases in
  `Assistant.test.tsx` — data questions answered from the records
  (without calling the AI), judgement questions still sent to it.
- `src/services/__tests__/foodoscopeLiveReplies.test.ts` — every FoodOScope
  reader run on a reply recorded from the live API
  (`__tests__/fixtures/foodoscope/`): lists, page counts taken from `meta`, the
  recipe and ingredients nested in `/search-recipe`, the steps nested in
  `/instructions`, and the cuisine endpoint asked for `limit`.
- `src/services/__tests__/foodoscopeReplyShape.test.ts` — the older reply shapes
  (payload-wrapped, counts under `pagination` or at the top level) still read,
  a reply with no counts standing in as one page, and the readable error for a
  reply with no list.
- `src/data/__tests__/ingredients.test.ts` — bundled catalogue invariants:
  unique labels, known categories, normalized search terms and alias lookup.
- `src/services/__tests__/ingredientCatalogService.test.ts` — building the
  vocabulary from the API: frequency ordering, de-duplication across
  categories, alias carry-over, the merged staples, the offline fallback and
  the week-long cache.
- `src/components/ui/__tests__/dialog.test.tsx` — that the native-`<dialog>`
  overlays (Dialog, AlertDialog, Sheet, Drawer) actually appear when opened and
  unmount again when closed. They share one lifecycle, and a regression in it
  silently killed every "View profile"-style button in the app.
- `src/lib/__tests__/localCache.test.ts` — the localStorage cache: namespacing,
  expiry, corrupted-entry handling and prefix clearing.
- `src/hooks/__tests__/useCachedPageData.test.tsx` — that a revisited page
  renders from cache without a spinner and without re-fetching. See
  "Page loads" under Caching.
- `src/lib/__tests__/exerciseRecommendations.test.ts` — condition → exercise
  matching, the screening findings that feed it, the pregnancy substitutions,
  and a working video link for every recommended exercise.
- `src/lib/__tests__/community.test.ts` — which circles suit a patient, the
  browse ordering, display-name defaulting and message validation.
- `src/services/__tests__/communityService.test.ts` — the community row
  mapping, that a join request never sends its own status, and the
  missing-table fallbacks.
- `src/services/__tests__/translationService.test.ts` — batching and caching,
  the curated dictionary winning over machine translation, the phrase-by-phrase
  retry when a batch comes back misaligned, the backend fallback, the backoff
  after a failure, and text staying English when every provider fails.
- `src/components/__tests__/ProfilePhoto.test.tsx` — the photo control: the
  picker opening from a plain click (the bug that made "upload a photo" do
  nothing), saving, the device-only message, a rejected file, replacing,
  removing, and re-picking the same file after a failure.
- `src/lib/__tests__/theme.test.ts` — that the app stays light on a machine set
  to dark mode until someone chooses otherwise, and that a stored choice is
  applied before the first render.
- `src/i18n/__tests__/pageTranslator.test.ts` — the DOM translator: text nodes
  and attributes, opted-out content left alone, content rendered *after* it
  started, re-translating what a re-render puts back in English, preserved
  whitespace, and an exact restore on stop.

On the backend, `backend/tests/test_route_auth.py` covers "Backend
authentication": every protected route refusing an anonymous caller, the free
routes staying public, plan access for the patient, her doctor and nobody else,
and the doctor-patient lookup failing closed. `backend/tests/conftest.py`
provides the fixtures for it — `signed_in` / `sign_in(user_id)` stand in for a
verified token, and `treating((doctor, patient))` for consultation rows — so
tests of protected routes sign in rather than skip the check.
`backend/tests/test_disease_detection.py` covers input
validation, each rule-based detector, the detector registry (including swapping
a detector out) and the `/disease/*` endpoints.
`backend/tests/test_dataset_loader.py` covers `load_all_datasets` directly —
the API tests patch `app.get_datasets`, so without it nothing exercises the
real loader or its critical-dataset guard.
`backend/tests/test_translation_service.py` covers the translation fallback:
batching, the in-process cache, the misaligned-batch retry, degrading to the
source text when the upstream call fails, and the `/translate` route's
validation.

Supabase is mocked at the client boundary (`src/test/supabaseMock.ts`), so the
real auth and license logic runs in tests; no test touches a live project.

## Patient profile

The profile is filled in once, at `/patient/questionnaire`
(`src/pages/patient/Questionnaire.tsx`), and read back at `/patient/profile`
(`src/pages/patient/PatientProfile.tsx`). Both use the same `assessment_data`
JSON column on `patients`.

**It asks only for things that do not change over time.** Anything that varies
week to week belongs in the trackers, not in a one-off form, so it is
deliberately not collected here. What the profile stores:

| Group | Fields |
|---|---|
| Personal | `name`, `dob` (age is derived, never stored), `gender`, `location`, `heightCm` |
| Care tracks (set at signup) | `healthTracks` (any of `pregnancy`, `pcos`; empty = general), mirrored to `patients.health_tracks` |
| Maternal (once) | `lifeStage` (`pregnancy`/`pcos`/`not_applicable`, or `none` from the questionnaire's own "No"), `dueDate` (estimated due date) |
| PCOD/PCOS (set at signup) | `pcosDiagnosisStatus`, `pcosDiagnosisYear`, `typicalCycleLength`, `lastPeriodStart`, `pcosConcerns` |
| Allergies & avoidances | `allergies`, `allergiesOther`, `foodAvoidances` |
| Dietary pattern | `dietaryPreferences` |
| Family history | `familyHistory`, `familyHistoryOther` |
| Prakriti (fixed at birth) | `bodyFrame`, `skinType`, `hairType`, `appetitePattern`, `personalityTraits`, `weatherPreference` |
| Notes | `additionalNotes` |

Fields the profile no longer collects, because they change over time:
`stressLevels`, `energyLevels`, `waterIntake`, `sleepDuration`,
`physicalActivity`, `dailyRoutine`, `cravings`, `digestionIssues`,
`currentConditions`, `medications`, `labReports`, `healthGoals`,
`mealPrepTime`, `budgetPreference`, `pregnancyTrimester`, `isBreastfeeding` and
`menopauseStage`. (`lifeStage` and `dueDate` *are* collected — they are one-off
maternal facts; the current gestational week is derived from `dueDate` at
screening time rather than stored.)

**The questionnaire merges into `assessment_data`, it does not replace it.**
Signup writes the care tracks and their answers there before the patient ever
reaches this form, and an empty answer never wins over a stored one — saving
the form state straight over the column would silently wipe her tracks and drop
her back onto general-adult nutrition targets. For the same reason the "Are you
currently pregnant?" question is hidden for anyone who ticked a track at
signup, since she has already answered it.

Readers of `assessment_data` treat it as free-form `jsonb` and read every field
defensively, so profiles saved before this change keep working and any absent
keys simply read as absent. Worth knowing:

- Features gated on `lifeStage === "pregnancy"` — the patient Health Check page
  and the doctor's pregnant-patient list — read it from the onboarding
  questionnaire. If a profile predates life-stage capture, the Health Check page
  shows an inline setup card (confirm pregnancy + optional due date/height) that
  writes the value straight into `assessment_data`, so patients don't have to
  re-do the whole questionnaire. See "Disease detection" below.
- `buildScreeningInputFromAssessment` prefills age, gestational week (from
  `dueDate`), trimester and history; labs and today's measurements stay blank
  for the patient or doctor to enter.

## Patient navigation

The patient sidebar (and the phone tab bar) is grouped rather than flat:

| Group | Items |
|---|---|
| Main menu | Today, My Plan, **Lifestyle Tracker**, **Health Check** (pregnancy track), **Cycle & Skin** (PCOD/PCOS track), Community, Shop |
| More | Consult Doctor, Food Compatibility, Reminders |
| Account | Profile, **Settings & Logout** |

Today (`/patient/today`) is the daily screen and absorbed meal logging; My Plan
(`/patient/plans`) is the weekly one, with plans, plan creation, progress and
the kitchen list as tabs inside it. `/patient/dashboard`,
`/patient/meal-logging`, `/patient/pantry` and `/patient/progress` redirect
there.

Two things about that list are deliberate:

- **The Lifestyle Tracker and the Health Check are separate entries.** They
  used to share one "Track" tab (`/patient/tracker`), so a patient logging her
  water intake and a patient running a maternal screening both had to pick a
  sub-tab before they could do anything. Only the cycle and skin trackers still
  share a tab — a PCOS patient logs both in the same sitting, and each
  analysis reads the other's data. `/patient/tracker` now holds just those two,
  and redirects to the Lifestyle Tracker for a patient who is not on the cycle
  track.
- **Signing out is inside Settings**, not a row in the navigation. It was one
  slip away from "open my meal log", and — worse — it only cleared React state,
  so a refresh brought the "logged out" session straight back. It now ends the
  Supabase session for real (`signOutUser` in `src/services/authService.ts`),
  behind a confirmation.

Every route still exists on its own: `/patient/lifestyle-tracker`,
`/patient/health-check`, `/patient/period-tracker` and `/patient/skin-tracker`
all work as direct links, and the track-gated ones redirect a patient who is
not on that track to her dashboard.

The phone tab bar is Today · Plan · AI · Lifestyle · More, with everything else
under "More" (which opens the same sidebar).

## Profile photo

`/patient/profile` and `/doctor/profile` carry an editable profile picture
(`src/components/ProfilePhoto.tsx`). Clicking the picture — or the camera badge
on it — opens the file picker straight away; a small bin badge removes the
photo once there is one. The picture then appears next to the name in the
sidebar immediately, because it is stored on `user.avatar` in `AppContext`.

Both badges sit above the image (`z-20` against `AvatarImage`'s `z-10`), and
the picker is opened from a plain `onClick` rather than from a dropdown item:
this project's `DropdownMenuItem` is a bare `div` that only wires `onClick`, so
an `onSelect` handler on it never runs — and opening a file dialog from a menu
that is closing in the same tick is unreliable even where it does.

Storage degrades rather than failing (`src/services/avatarService.ts`):

1. The image is cropped square, resized to 512px and re-encoded as JPEG in the
   browser — a 6 MB phone photo has no business being a 40px avatar, and an
   un-resized one would not fit in localStorage either.
2. It is uploaded to the Supabase **`avatars` storage bucket** and its public
   URL is written to the auth user's metadata, so the photo follows the account
   to another device with no schema change.
3. If that bucket does not exist (the state of a fresh Supabase project) or RLS
   refuses, the photo is kept as a data URL on the device instead and the app
   says so in the toast rather than reporting a failure.

To enable the synced path, apply **`supabase/profile_avatars.sql`** once
(Dashboard → SQL Editor). It creates the public `avatars` bucket and its
policies: read is public — these faces are shown to people who are not the
owner, on the patient list and the Consult cards — while writing is restricted
to the account's own `{user_id}/…` prefix. It includes an UPDATE policy as well
as INSERT, because replacing a photo is an upsert over the same path and
without one the *second* upload fails where the first worked. Until it is
applied, step 3 above is what every user gets: a photo that works on one device
and never reaches the account.

## Language and translation

The language picker sits in the header of every screen (and in Settings), and
it changes **the whole site**, on whatever page you are looking at — this is
the "Google Translate the page" behaviour, running inside the app so it
survives navigation, dialogs and data arriving late.

How it works, in two layers:

1. **Curated dictionary** (`src/i18n/translations.ts`) — hand-written
   translations for the app chrome: navigation, settings, profile labels,
   shared actions. Exact, instant, and works offline. English and Hindi are
   complete; other languages fall through to layer 2 for everything.
2. **Runtime page translator** (`src/i18n/pageTranslator.ts`) — walks the
   rendered DOM, collects the visible text and the prose in `placeholder`,
   `title`, `alt` and `aria-label`, translates it and writes it back. A
   `MutationObserver` re-translates whatever React renders next, and every node
   remembers the English it came from, so switching back to English is a
   restore rather than a second round of translation.

Translations are fetched by `src/services/translationService.ts`:

- **Cached** in memory and in localStorage per language, so a page you have
  already seen re-translates instantly, offline, with no request.
- **Batched** — phrases are packed into ~1.2 KB newline-separated requests, at
  most four in flight. The response echoes each source segment, so a batch whose
  line count does not match the request is retried phrase by phrase rather than
  applied misaligned.
- **Fetched from Google's public `translate_a/single` endpoint**, the one the
  Chrome translate bar uses. It is CORS-enabled and needs no key, which is what
  makes whole-site translation possible with no infrastructure. If it is
  blocked (some campus and corporate networks filter it), the service falls
  back to the Flask backend's `POST /translate`, which makes the same call
  server-side. Whichever provider answers is remembered, so a blocked endpoint
  is not retried on every batch.
- **Bounded on failure** — requests time out after 6s, a total failure pauses
  calls for a minute, and text simply stays English in the meantime. The
  translator retries a few times so a blip does not leave a page half in two
  languages.

Languages offered (`LANGUAGES` in `src/i18n/translations.ts`): English, Hindi,
Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, Odia,
Assamese, Urdu, Sanskrit, Nepali, plus Spanish, French, German, Portuguese,
Russian, Arabic, Chinese (Simplified), Japanese, Korean, Indonesian and
Swahili. Urdu and Arabic set `<html dir="rtl">`.

**Opting text out.** Anything inside `[translate="no"]`, `.notranslate`,
`<code>`, `<pre>` or an SVG is left alone — brand names, code samples and chart
axis labels should not be machine-translated. The language picker itself is
marked this way so language names always render in their own script.

The choice is stored per device and mirrored to the account (`user_settings`),
so a new device inherits the account's language while a choice made on *this*
device is never overwritten by it.

## Settings and signing out

`/patient/settings` and `/doctor/settings` render the same screen
(`src/components/settings/AccountSettings.tsx`) with role-specific toggles; the
doctor route used to say "Coming Soon". Sections:

| Section | What it does |
|---|---|
| Preferred language | The picker described above, plus the timezone. |
| Notifications | Per-role reminder switches. |
| Appearance | Light / dark / system theme, applied immediately and re-applied before the first render on the next load (`src/lib/theme.ts`). **The default is light** — Prakriva is a light app, and following the operating system would turn it dark for anyone whose device is in dark mode without them asking. "System" is a choice, not the starting point. |
| Privacy | Data sharing, analytics, online status (doctors: directory listing). |
| Account | Export my data, **Log out**, delete account. |

Every toggle **persists**: it is written to this device first and mirrored to
the `user_settings` table (`src/services/userSettingsService.ts`), with a line
under the page title saying which of the two happened. Settings used to be
component state that reset the moment you navigated away.

"Export my data" is a real export (`src/services/dataExportService.ts`): it
reads the signed-in patient's own rows — profile, lifestyle logs, cycle and
weight logs, acne logs, screenings, pantry, meal tracking and feedback, diet
plans, settings — and downloads them as JSON. Row level security is the access
control, so it can only ever return that user's data; tables a deployment does
not have are listed under `unavailable` rather than failing the export. It is
patient-only: a doctor's records are their patients' data.

## Care tracks

Prakriva began as a maternal app: every patient was assumed pregnant, so the
maternal screening and the pregnancy nutrition targets applied to everyone. A
patient now picks her **care tracks** on step 2 of signup, and that choice
decides what the app is for her.

**They are a set, not a choice.** Pregnancy and PCOS routinely coexist — PCOS is
one of the more common reasons a pregnancy is higher-risk, and a patient does
not stop having it the month she conceives. A form that forced a choice would
make a pregnant PCOS patient pick which half of her care to give up, so the
signup step is checkboxes and ticking both shows both sets of questions.

| Tracks | Tabs she gets | Analysis her plan is built from | Calorie band | Questionnaire |
|---|---|---|---|---|
| `pregnancy` | Health Check (maternal screening) | `disease_screenings` — the trained models | ACOG, per trimester | Required |
| `pcos` | Period & Weight Tracker, Skin & Acne | Her cycle, weight, exercise and skin logs | PCOS band, tuned per patient | Optional |
| both | All three | Both — screening *and* logs | ACOG (pregnancy wins) | Optional |
| neither (general) | Neither | — | General adult | Required |

**Only pregnancy gets disease detection.** The screening models are trained on
pregnancy conditions (gestational diabetes, preeclampsia, maternal anaemia);
running them for a patient who is not pregnant would produce confident-looking
risk scores for conditions her answers were never about, which is worse than
showing nothing. That applies to PCOS-only *and* general-wellness patients.
`showsDiseaseDetection()` in `src/lib/healthTrack.ts` is the single place the
decision lives — the sidebar hides the tab, `TrackRoute` in `App.tsx` redirects
a hand-typed URL, and the doctor's Patient Analysis page never lists her.

### The questionnaire is offered on the PCOS track, not demanded

Every other patient completes the onboarding questionnaire before the rest of
the app opens up. A PCOD/PCOS patient does not: `requiresQuestionnaire()` in
`src/lib/healthTrack.ts` returns false for her, so sign-in lands her on her
dashboard and `PatientProtectedRoute` lets her through.

She has just answered a form of her own at signup — diagnosis, cycle, height
and weight, what she wants tracked — and a five-section Ayurvedic assessment
straight afterwards reads as being asked the same thing twice. It also stands
between her and the trackers she came for, which are the one part of the app
that is useless unless she starts logging early: a cycle history only becomes
an analysis after a few entries.

It is **not removed**, only un-gated. The Prakriti answers (body frame, skin,
appetite, temperament) are what `dietChartService.ts` builds her dosha from,
and without them it falls back to a default constitution — so her profile
carries a "Finish your Ayurvedic profile" card explaining what is still missing
and what it buys her. The exemption follows the PCOS half of the set: a patient
who is both pregnant and PCOS is exempt too, having answered those questions
either way.

As with the other track rules, one function decides it — `resolveDashboardPath()`
picks the landing route from it, `PatientProtectedRoute` and `AuthRedirect` in
`App.tsx` enforce it, and tracks that cannot be read fall back to asking, so an
unknown patient is never let past a gate that does apply to her.

### Pregnancy takes precedence, and that is a safety rule

`lifeStageForTracks()` puts pregnancy ahead of PCOS whenever both apply, and
that ordering is not a preference. The PCOS targets run a calorie deficit and
exclude foods; neither belongs anywhere near a pregnancy. Three places enforce
it, and each is unit-tested:

- **Nutrition targets** come from the pregnancy guidelines, not the PCOS ones.
- **`buildPcosInsight({ isPregnant: true })`** suppresses everything
  restrictive: no deficit, no "lose 5%", no dairy exclusion for acne. What
  survives is the part that helps *because* she is pregnant — the low-glycaemic
  emphasis (PCOS is the largest single risk factor for gestational diabetes)
  and the iron focus. The training-calorie allowance stays, since it adds.
  Weight is not read at all, and the panel says so rather than silently
  ignoring it: gestational weight gain belongs with her obstetrician, not a
  diet generator reading a home scale.
- **`analyseCycles({ isPregnant: true })`** suppresses every gap-derived flag.
  Periods stop in pregnancy, so her log shows a months-long gap and an
  ever-growing "days since last period"; reported as-is that reads as
  amenorrhoea and an overdue period — a false clinical finding generated by an
  entirely normal event, shown to the patient least able to shrug it off. The
  history itself still stands, because her pre-pregnancy pattern is what makes
  PCOS relevant to a pregnancy in the first place.

### Where the tracks are stored

Two places, on purpose:

1. `auth.users.raw_user_meta_data.healthTracks` — written by `signUp()`, so it
   exists even when email confirmation means there is no session yet and the
   browser cannot write to `patients`.
2. `patients.health_tracks text[]` — the column everything reads, set by the
   `on_auth_user_created_track` trigger (`supabase/pcos_tracking.sql`).

An empty array is an answer (general wellness); null means she was never asked.

Unlike a doctor's verification claim this is **not** a trust signal — it
decides which of her own trackers a patient sees, not what she may reach — so
it is safe for the client to state and for the trigger to copy straight
through. `signUp()` also merges the answers into `assessment_data` (including
`lifeStage`, which the diet generator keys off), so a project that has not
applied `pcos_tracking.sql` still resolves them via `resolveHealthTracks()`.
That fallback also covers accounts created before the tracks existed — and
combines rather than competing, so an old profile whose questionnaire says
pregnancy *and* which lists PCOD in its conditions resolves to both. An unknown
patient falls back to the empty set, never `pregnancy`: assuming pregnancy is
exactly how the app ended up showing a maternal screening to everybody.

### Period & weight tracker (PCOD/PCOS)

`/patient/period-tracker` (`src/pages/patient/PeriodTracker.tsx`), backed by
`src/lib/cycleTracking.ts` and `src/lib/weightLog.ts`. Local-first like the
Lifestyle Tracker: every entry hits localStorage synchronously and is then
mirrored to Supabase, so the history survives a refresh, an offline week and a
project missing the tables.

It counts the four ways a PCOS cycle goes wrong separately, because they pull
nutrition in different directions:

- **Infrequent cycles** (>35 days) and **missed periods** (90+ day gaps) point
  at anovulation, so the plan leans on low-glycaemic carbohydrate.
- **Frequent periods** and **heavy or prolonged bleeding** cost iron, so the
  plan leans on iron plus vitamin C.

Two details worth knowing:

- **"Two periods in one month" is not just two starts in a calendar month.** On
  a textbook 28-day cycle that happens roughly every other month — a period on
  the 1st and the 29th of January is one ordinary cycle, not a finding. Only
  two bleeds less than 21 days apart inside one month count.
- **Missed months are recorded explicitly**, not inferred from gaps. A patient
  who joins mid-way has gaps that are missing *data*, not missing periods, and
  treating those as amenorrhoea would put a false clinical finding in front of
  her doctor.

Weight is asked for weekly or whenever she likes. No direction is reported from
a single reading, or from two less than a fortnight apart — weight swings by a
kilo on water alone. `needsWeightReduction()` fires on either being above the
healthy BMI band or gaining faster than 1.5 kg/month. None of it applies during
pregnancy; see "Pregnancy takes precedence" above.

### Skin & acne tracker (PCOD/PCOS)

`/patient/skin-tracker` (`src/pages/patient/SkinTracker.tsx`), backed by
`src/lib/acneGuidance.ts`. She rates her skin, tags the regions, and can
attach a photo; the guidance escalates with severity, adds the dairy trial and
an active from moderate upwards, and points at a doctor for severe or
worsening-moderate acne rather than pretending food will fix it.

Unlike the other trackers this one is **not** local-first: a few phone photos
would blow the localStorage quota and evict the cycle history stored beside it,
so entries go straight to Supabase and a missing table is reported honestly.
Photos live in the private `acne-photos` bucket under `<patient-id>/`, which is
the prefix the storage policies key off, and are rendered through short-lived
signed URLs — never public.

If `GEMINI_API_KEY` is set, the photo is also sent to the backend's
`POST /analysis/acne-photo`, which returns a severity band, the visible regions
and at most two descriptive sentences. **The patient's own rating stays
authoritative** — she can see her face in daylight, the model is looking at a
phone photo — so the read is stored beside hers, never over it, and the
recommendations only ever branch on her band. The endpoint returns no treatment
advice at all, and a photo Gemini cannot judge comes back with a null severity
rather than a guess. Without a key the tracker works exactly as before, minus
that one line.

### How a PCOS diet plan is generated

For a patient who is only pregnant, the doctor opens Patient Analysis, the
pipeline scores her conditions, and the Plan builder generates from the result. A
PCOS patient has no pipeline to run — she already has the diagnosis — so
`src/lib/pcosInsights.ts` stands in its place, reading her cycle, weight,
exercise and skin logs and producing the same shape of answer the generator
wants: a `PlanAdjustment` of calorie delta, ingredient emphasis and notes.

- `getNutritionalTargets("pcos")` in `dietChartService.ts` is the population
  baseline: 1600–1900 kcal, 30 g+ fibre, iron at the menstruating-adult level,
  and a low-glycaemic ingredient focus.
- `buildPcosInsight()` tunes it per patient. Drivers add up rather than one
  winning, so a patient who is both gaining weight *and* training hard lands in
  between: −300 kcal for weight reduction, +150 back for a consistent training
  week. Lean PCOS gets calories *added*, not cut.
- `generateDietChart(profile, days, adjustment)` applies it, with a 1200 kcal
  floor no tracker-derived adjustment can push through — below that a plan
  cannot carry the protein, iron and calcium the guidelines call for.
- With nothing logged there is no adjustment. `insight.gaps` says what is
  missing, and the doctor sees "Not enough logged yet" rather than a number
  invented from an empty history.

The doctor sees all of this in the **PCOD/PCOS Analysis** panel on Recipe
Builder, which sits exactly where the screening result would for a patient who
is only pregnant — and *alongside* the screening for one who is both.

## Disease detection

Screens a pregnant patient for eight maternal risks — anaemia, an overall
**pregnancy risk**, gestational diabetes, preeclampsia, UTI, thyroid disorder,
miscarriage risk and perinatal mental health. Each comes back with a 0-100 risk
score, a low/moderate/high level, the factors that drove it, and next steps.

Five conditions are scored by trained models (see "Trained models" below) —
anaemia and pregnancy risk by **XGBoost**, gestational diabetes and preeclampsia
by **logistic regressions**, thyroid disorder by a **neural network** — and the
remaining three by the rule-based scorers.
Because every detector shares the same `(ScreeningInput) -> ConditionRisk`
contract, the two kinds mix transparently and `ConditionRisk.detector` records
which one answered.

The form is split across the two roles, because the two halves come from
different places:

- **Patient → Health Check** (`/patient/health-check`) — asks only for the three
  trained models' inputs, in three cards: **measurements** (weeks pregnant,
  weight → BMI using the height captured at onboarding, haemoglobin, blood
  pressure, iron supplements), **blood test results** (HbA1c, HDL,
  triglycerides — all optional), **blood pressure & scan** (fetal weight,
  amniotic fluid, urine protein, hypertension and diabetes history),
  **thyroid** (TSH, T3, total T4, T4 uptake, FTI
  plus the thyroid history flags), and **diabetes risk factors** (prior GDM,
  prediabetes, family history, PCOS, previous large baby, unexplained loss,
  inactivity). She sees anaemia, pregnancy risk, gestational diabetes, thyroid
  disorder and preeclampsia immediately, and — on the same tab — an **exercise
  plan built from those results**, grouped by the condition that asked for it
  (see "Exercise suggestions" below).
  The rule-only conditions are not run here, since they need
  clinical findings and lab panels this form deliberately does not ask for.
  The page is only offered to patients whose stored `assessment_data` has a life
  stage of `pregnancy` — captured, along with the estimated due date and height,
  by the onboarding questionnaire (`src/pages/patient/Questionnaire.tsx`).
- **Doctor → Patient Analysis** (`/doctor/patient-analysis`, legacy
  `/doctor/disease-detection` still resolves) — `ChoosePatient` lists the
  doctor's patients who are on a pregnancy or PCOD/PCOS track; the picker in the
  page header switches between them. For pregnancy
  (`src/components/doctor/analysis/ScreeningAnalysis.tsx`) the page opens on a
  verdict for the latest check ("Anaemia needs a follow-up", or "Nothing over
  the threshold"), the chosen condition's score of 100 as the hero figure, and
  `RiskBars`, every condition as a bar across the low, moderate and high bands
  (30 and 60, the backend's cut-offs). Pressing a condition changes the figure
  and opens its tile: the score over time,
  the change since the previous check, why it scored that way and the next
  steps. Under it, each measurement (haemoglobin, blood pressure, BMI, HbA1c,
  glucose, thyroid, urine, PHQ-9, Edinburgh) is a tile with its trend drawn
  against its normal band, and turns marigold when the latest reading is out
  of range. A "Checks" list picks which past check to read, and the exercise
  plan those conditions imply is shown as the patient sees it. For PCOS
  (`LogAnalysis.tsx`) the page reads the patient's own logs: cycles, weight,
  movement, skin, and what those change in their plan. The pure rules (normal
  ranges, verdicts, change since a date, weeks pregnant) live in
  `src/lib/screeningTrends.ts`. The doctor no longer fills in or re-runs the
  screening form here: the analysis is built from the patient's own Health
  Check submissions.

The patient sees her full history in a **Past Checks** tab: date-range presets
(today, 7/30/90 days, all) plus a custom start/end range via a calendar picker,
scoping both a per-condition risk-score trend chart and the list beneath it
together. The trend chart (`RiskScoreTrend.tsx`, the same component the
doctor's Patient Analysis page uses) only appears once at least two checks fall
in the selected range — a single point has nothing to trend. Charts only render
for values that were actually recorded; laboratory fields left blank mean "not
performed" — they never score as a normal result.

**Measurement bounds.** `src/lib/screeningValidation.ts` mirrors the
`Field(ge=..., le=...)` constraints in `backend/disease_detection/schemas.py` so
an impossible reading (entering `119` instead of `11.9` for haemoglobin) is
flagged in the form instead of returning a raw pydantic error. The backend
remains the authority; **if you change a bound in `schemas.py`, update that file
too** — its unit tests pin the expected ranges and will fail if the two drift.

**Backend.** The pipeline lives in `backend/disease_detection/` and is exposed
by two endpoints:

| Endpoint | Method | Purpose |
|---|---|---|
| `/disease/conditions` | GET | Conditions the pipeline covers, the active detector for each, and the accepted symptom vocabulary. |
| `/disease/screen` | POST | Runs a screening. Body is a `ScreeningInput` payload, optionally with `conditions: [...]` to restrict the run to a subset. |

Three conditions are scored by the rule-based analytics ported from the Neuviaa
prototype (`rules.py`), registered per condition through
`pipeline.register_detector`. Anaemia, pregnancy risk, gestational diabetes,
thyroid disorder and preeclampsia are scored by the trained models in `disease_detection/ml/`
(see below), which register over their rule-based baselines at import. A detector is any callable of
`(ScreeningInput) -> ConditionRisk`, so swapping model for rules — or the
reverse — touches neither the API nor the frontend; `ConditionRisk.detector`
records which one produced each result, which keeps a mixed run auditable.

### Trained models

**Maternal risk (XGBoost).** Two classifiers trained on a synthetic
maternal-anaemia cohort (`backend/data/maternal_anemia_dataset.csv`):

- **Anaemia status** — Normal / Mild / Moderate / Severe (essentially the WHO
  haemoglobin grading).
- **Pregnancy risk** — Low / Medium / High, combining haemoglobin, blood
  pressure, maternal age and BMI.

Both read the same nine features (age, gestational week, haemoglobin, iron
supplement, systolic/diastolic BP, MAP, pulse pressure, BMI) via one shared
transform (`ml/featurize.py`) used for both training and inference, so they
cannot drift. Models are stored in XGBoost's version-tolerant native JSON
format alongside `model_schema.json`. Retrain them with:

```
cd backend && python -m disease_detection.ml.train_maternal_models
```

**Gestational diabetes (logistic regression).** A class-balanced logistic
regression trained on `backend/data/gdm_dataset.csv` (10,500 rows, ~17% GDM
prevalence). It is a *pre-OGTT early screening* model: fasting glucose and the
75g OGTT results are deliberately excluded from training, since those are the
diagnostic test itself and would leak the target.

It uses 15 features (`ml/gdm_featurize.py`), **12 of which the app already
collects** and maps straight off `ScreeningInput` — age, BMI, blood pressure,
pregnancies, prior GDM, family history, prior loss, prior macrosomia, PCOS,
sedentary lifestyle, HbA1c. Only three fields were added for it:
`known_prediabetes`, `hdl` and `triglycerides`. Three of the source notebook's
18 features were dropped after checking the cost on held-out data
(ROC-AUC 0.826 → 0.823):

| Dropped | Why |
|---|---|
| `snp_genetic_risk_score` | A genetic score no patient can be expected to know; correlates only +0.067 with the outcome. |
| `height_cm`, `weight_kg` | Fully redundant with `bmi`, which is derived from them — dropping both moved AUC by <0.0001. |

Held-out performance: **ROC-AUC 0.823, recall 0.733** (recall matters most for
a screening model, which is why the fit is class-balanced). Risk tiers follow
the notebook's stratification table: low <35%, moderate 35–60%, high >60%.

The model is stored as **plain JSON** (`gdm_model.json`: feature order, scaler
mean/scale, coefficients, intercept, per-feature medians) rather than a pickle,
and inference evaluates the sigmoid directly with numpy. This means it carries
no scikit-learn version coupling — the notebook's pickle was written with 1.6.1
while this repo pins 1.7.2, the same drift hazard `CLAUDE.md` flags for
`dosha_model.pkl` — and the scaler cannot go missing, because it travels in the
same file as the coefficients it belongs to. The training script asserts the
hand-rolled sigmoid reproduces `predict_proba` exactly. Retrain with:

```
cd backend && python -m disease_detection.ml.train_gdm_model
```

Missing optional labs (HbA1c, HDL, triglycerides) are imputed with the training
median, and the result says which ones were estimated so a score built partly on
population averages is never mistaken for one built on the patient's own
results.

**Thyroid disorder (neural network).** A Keras feed-forward network
(256-128-64, batch norm + dropout) trained externally on the UCI thyroid
dataset. The source artifacts live in `backend/data/thyroid_source/`.

It reads 31 features: 6 continuous labs (age, TSH, T3, TT4, T4U, FTI,
median-imputed then standardised), 13 clinical history flags, and 12 values that
are never asked for — the 6 "<lab> measured" flags are **derived** from whether
each value was supplied (asking twice would only create a way for the two to
disagree), `sex` and `pregnant` are known from the app's population, and the 4
referral-source one-hots take the training defaults.

> **TT4 is not the `t4` field.** The rule-based scorer's `t4` is *free* T4
> (roughly 0.8-2.5 ng/dL); the model's TT4 is *total* T4 (median 103 µg/dL).
> They are separate fields on purpose — feeding one in as the other would read
> every patient as severely hypothyroid.

**Converted, not shipped as-is.** `convert_thyroid_model.py` folds the Keras
weights and the scikit-learn preprocessor into `thyroid_model.npz` +
`thyroid_schema.json`, and inference runs the forward pass in numpy. This
matters twice over:

* Shipping the original would drag in **TensorFlow** — roughly 600 MB installed
  against a 512 MB free-tier Render instance. It would not merely be wasteful;
  it would likely take down the whole API, including the models that already
  work. None of that weight buys anything at inference, where dropout is a no-op
  and batch norm collapses to a fixed affine transform.
* The preprocessor pickle was written with scikit-learn 1.6.1 and, under the
  1.7.2 this repo pins, does not merely warn — it **fails to unpickle**
  (`_RemainderColsList` no longer exists). Its statistics are extracted to plain
  numbers instead.

The conversion asserts the numpy forward pass reproduces Keras (max drift
1.1e-06, i.e. float32 rounding). Re-run it only if the model is retrained:

```
cd backend && python -m disease_detection.ml.convert_thyroid_model
```

**Preeclampsia (logistic regression).** A class-balanced logistic regression over
13 antenatal features, converted from its pickled scikit-learn Pipeline the same
way (`convert_preeclampsia_model.py` → `preeclampsia_model.json`, verified to
reproduce the pipeline exactly, drift 0).

Nine of the thirteen already existed on the screening form. The four added for
it are **diabetes**, **history of hypertension**, and the two ultrasound values
**estimated fetal weight** and **amniotic fluid index**.

Proteinuria is deliberately three-way here: "not tested" falls back to the
training-set default rather than being scored as a negative result the patient
never had.

That pickle is the sharpest illustration of why none of these models are shipped
as pickles. Under a newer scikit-learn it fails twice — `_RemainderColsList` no
longer exists (so it will not unpickle), and `SimpleImputer._fit_dtype` was
renamed (so it loads but raises the moment it transforms). The conversion script
shims both to read the parameters out once; the deployed backend never unpickles
anything.

**Fallbacks.** When a model needs an input it does not have — haemoglobin for
anaemia, haemoglobin and blood pressure for pregnancy risk, BMI for GDM, TSH for
thyroid, blood pressure for preeclampsia — the
detector falls back to the rule-based baseline rather than scoring on imputed
values. If XGBoost or the model files are absent, the whole pipeline runs on the
rule-based baseline.

**Frontend layout.** The form sections
(`src/components/health/ScreeningFields.tsx`), the results rendering
(`ScreeningResults.tsx`) and the per-condition risk-score trend
(`RiskScoreTrend.tsx`) are shared by both pages; only the sections each role
gets and the wording differ. Risk-level styling lives in `src/lib/riskLevels.ts`.

**Storage.** Screening runs are recorded in the `disease_screenings` Supabase
table, tagged `submitted_by` = `patient` or `doctor`, so each side can reopen
past results. The table is applied in the hosted project as the
`disease_screenings` migration; `supabase/disease_screenings.sql` is its source,
kept for recreating it in a fresh project. Its RLS lets a patient file and read
only her own checks, and a doctor read and file for patients they treat. If the
table is missing the feature still works — results render normally and simply
are not persisted.

### Written analysis and the chatbot (Gemini)

Several features read patient data through Google's Gemini, all proxied by
Flask (`backend/gemini_service.py`):

- **Patient → Ask Prakriva** (`/assistant/chat`,
  `src/components/chat/Assistant.tsx` with `mode="patient"`) —
  a free-form assistant, not a scripted decision tree: she can ask literally
  anything ("insights for the last 7 days", "am I improving?", "I'm craving
  something sweet, what can I make?"). `src/services/chatAssistantService.ts`
  assembles her own data — dosha, active diet plan, pantry, meal
  adherence/feedback, sleep/water/activity logs, and her disease-screening
  trend — and hands it to Gemini as context, so answers are grounded in what
  she's actually tracked rather than generic advice. A recipe question is
  additionally grounded in real FoodOScope dishes matched against her pantry
  (flavour-word lookup, e.g. "sweet", intersected with what's marked
  "at home") rather than an invented dish. Conversation history is kept
  client-side and replayed on each turn, so a follow-up like "yes I have
  that" is understood in context. Only real turns are replayed: the canned
  welcome message and any failure notice are left out,
  because Gemini requires a conversation to open with a *user* turn and
  replaying a failure notice as a model turn teaches the conversation that it
  is broken. When a turn does fail, the reply says so and carries the reason
  underneath it in small print (see the troubleshooting note below) plus a
  "Try again" button that re-sends the same question. The interface it does
  all this behind is described under "Ask Prakriva: nudges and suggested
  questions" below.
- **Doctor → Ask Prakriva in clinical mode** (`/assistant/doctor-chat`,
  `Assistant` with `mode="doctor"`) — "Ask Prakriva" at the foot of the doctor's
  side navigation opens the same assistant in clinical mode. The name is the
  same on both sides; only the subtitle and the system prompt change. Context is
  the doctor's patient roster (profiles, dosha, life stage, allergies,
  adherence, screenings) assembled by `fetchDoctorChatContext` in
  `chatAssistantService.ts`. The system prompt (`DOCTOR_CHAT_RULES`) uses
  clinical language, integrates Ayurvedic reasoning substantively, and keeps
  replies structured (bullets, summaries). Suggestion chips on first open:
  "Summarise my patients", "Plan meals for the second trimester", "What to
  look for in a screening", "Nutrition for PCOS". Unprompted nudges are
  patient-only. The context carries each patient's assessment conditions and her
  latest `disease_screenings` row (overall risk and flagged conditions).

  **Data questions are answered from the records, not the AI.** "Summarise my
  patients", "how many patients", "who is high risk", "today's adherence",
  "allergies" and "tell me about <patient>" are lookups, so
  `src/lib/doctorChatAnswers.ts` answers them from that context in the
  browser: instant, exact, and unaffected by AI quota or a sleeping backend.
  Those replies carry the note *"From your patient records, not the AI."*, so they are never passed off as AI output.
  Anything needing judgement ("suggest a diet modification for Asha") returns
  `null` there and goes to `/assistant/doctor-chat` as before. The roster is
  stored as soon as it loads, independently of the backend status check — that
  check waits out a sleeping backend's cold start, and the records-based answers
  must not — and a question asked before the roster arrives waits up to 10 s
  for it rather than going to the backend.
- **Doctor → Patient Analysis** (`/analysis/screening`) — a "Write analysis"
  panel that turns the selected patient's screening history into prose: how
  the risk picture has moved, which measurements drive it, what to check
  next.
- **Patient → Health Check** — "Fill from your report" reads a photographed or
  uploaded lab report (`/analysis/extract-report`) and offers the values it
  found. They are shown for confirmation and only written into the form when
  she accepts them: OCR's characteristic failure is a lost decimal point
  (haemoglobin 11.9 read as 119), and a wrong number reaching a risk model
  silently is worse than typing it by hand. The backend additionally discards
  anything outside the field's clinically plausible range before it is ever
  offered.
- **Patient → Skin & Acne** (`/analysis/acne-photo`) — a second opinion on an
  uploaded skin photo: a severity band, the visible regions, and at most two
  descriptive sentences. It is asked for a *band*, never a lesion count or a
  diagnosis, and it returns no treatment advice — that lives in
  `src/lib/acneGuidance.ts` where it can be reviewed. The patient's own rating
  stays authoritative and is the only thing the recommendations branch on; the
  model's read is recorded beside it. A photo it cannot judge comes back with a
  null severity rather than a guess. The photo is forwarded and discarded — the
  copy she keeps lives in her own Supabase storage folder, which this endpoint
  never touches.
- `/assistant/ask` — the chatbot's original, narrower endpoint (screening
  results only). No longer called by the UI now that the chatbot has full
  context, but left in place as a lighter-weight "ask about just my
  screenings" endpoint.

Four things are deliberate here:

1. **The key is backend-only.** `VITE_`-prefixed variables are compiled into the
   browser bundle, so a frontend Gemini key could be lifted from devtools and
   spent by anyone. Only the Flask process ever sees it.
2. **Gemini explains, it does not score.** Risk levels stay with the trained
   models and rules. The prompt shows Gemini those results and forbids
   recalculating or contradicting them — a screening tool whose risk level
   changed between identical runs would be neither auditable nor safe.
3. **No identifiers leave the app.** The prompt builders take clinical,
   dietary and tracking values only; name, email and patient ID are never
   included, even in the chatbot's much richer context.
4. **The backend never looks a patient up.** Every Gemini-backed endpoint is
   handed already-fetched data by the caller (itself scoped by Supabase RLS to
   the signed-in patient's own rows) rather than querying Supabase itself, so
   none of them can leak another patient's data. They still require a
   signed-in caller's bearer token, so the model quota cannot be spent by
   anyone who finds the URL — see "Backend authentication".

All Gemini features hide themselves when no key is set (the frontend asks
`/analysis/status` first), and a Gemini outage degrades to the existing
behaviour rather than an error state. A busy model is handled apart from a
broken one: Gemini answers a capacity spike with `503 UNAVAILABLE — This model
is currently experiencing high demand`, which is a property of the *model*, not
of any key. That used to fall into the generic 5xx branch, which blames the
key — so all three keys were spent against the same busy model with no pause
between them and left cooling down afterwards, turning a few seconds of load
shedding into minutes of failures. It now retries briefly, then moves to the
next model in the chain (a separate serving pool), leaves the keys alone, and
if every model is saturated says *"Gemini is busy right now"* rather than
reporting itself as unavailable. A used-up **per-model quota** is handled the
same way: the free tier counts each model separately (`429 RESOURCE_EXHAUSTED
— Quota exceeded for metric: …free_tier_requests, limit: 20, model: X`), so
once every key has hit that model's quota the request moves to the next model
instead of failing, the keys are not cooled down (they still work for other
models), and the spent model is skipped until Google's *"Please retry in
22m39s"* has passed (an hour if it gives no hint). The chatbot is the exception to the
"ask `/analysis/status` first" rule for *sending*: it always attempts the
call, because that check is still in flight for the first second or so after
the widget opens and refusing to send during it answered the opening question
with "The assistant isn't available" on a perfectly healthy deployment. The
banner at the top of the chat still uses the status check.

#### Ask Prakriva: nudges and suggested questions

The assistant used to be a cartoon mascot ("Kuchu Puchu") with three poses.
It was replaced because it made a health tool look like a toy. There is no
character now: the panel carries the brand mark, the launcher is the plain
"Ask Prakriva" item in the navigation, and the assistant's replies sit in a
reading column. What made the old companion useful is kept:

- **Unprompted nudges** (`src/lib/assistantCues.ts`) — a pure function of
  (their context, the clock) that decides what is worth raising now: a health
  check that landed in the last week, meals ticked off today with nothing said
  about them, water behind its goal after 3pm, a short night's sleep raised the
  following morning, a kitchen list left unbought. The top one waits on the
  opening screen; nothing pops up over the page. Raised nudges are remembered
  in `localStorage` (`prakriva_assistant_seen_v1`), so nothing repeats; ids are
  date-stamped, so tomorrow's version of the same nudge is a new one.
- **Follow-ups instead of fixed chips** — the suggested questions under the
  newest answer come from what was just asked (`buildFollowUps`), so an answer
  about sleep is followed by sleep questions; the opening ones (`buildLeadUps`)
  come from the patient's own plan, pantry and last check.

The panel itself is the familiar chat-app shape: a centred reading column, the
assistant's replies as prose, the patient's own as
bubbles, an auto-growing composer, "new chat", and an expand button that turns
the docked panel into a full-height reading pane for long answers. Replies are
rendered through `src/lib/chatMarkdown.ts` + `src/components/chat/RichText.tsx`,
a deliberately tiny Markdown subset (headings, lists, bold/italic/code) — the
model writes Markdown whether or not it is asked to, and the previous plain-text
rendering showed literal `**asterisks**` to the patient. Nothing there produces
HTML, so markup in a reply is inert.

#### When the assistant can't answer

Failure notices in the chat carry the underlying reason in small grey text
beneath them, so the cause is visible without opening devtools:

| Detail line | What it means |
| --- | --- |
| `Could not reach the backend at <url>` | Flask is down, `VITE_API_URL` points somewhere wrong, or the origin is not in the backend's `ALLOWED_ORIGINS`. |
| `Gemini returned HTTP 400 (INVALID_ARGUMENT — …)` | The request itself was rejected — a malformed conversation, not a key problem. |
| `Gemini returned HTTP 429 (RESOURCE_EXHAUSTED …)` | Every configured Gemini key is out of quota. If `GROQ_API_KEY` is set, the chatbot falls back to Groq automatically. Otherwise add a spare (`GEMINI_API_KEY2`) or wait. |
| `Gemini's free daily quota is used up for every model tried (…)` | Every model in the chain has used its free-tier daily allowance (e.g. 20 requests a day per model; a 7-day AI diet chart is 7 requests). Charts fall back to the FoodOScope builder until it resets. Keys from *other* Google Cloud projects, or billing on the key, raise the limit. |
| `All LLM providers unavailable (Gemini: …; Groq: …)` | Both Gemini and Groq are exhausted or misconfigured. Wait for rate limits to reset or add more keys. |
| `Gemini returned no usable model (…)` | Every model in the chain answered 404 *and* the live model list could not be fetched — see "Gemini model retirement" below. |
| `Gemini used its whole output budget …` | The model spent `maxOutputTokens` reasoning without writing an answer, twice. Raise `GEMINI_MAX_TOKENS`. |
| `No GEMINI_API_KEY is set` | The backend has no Gemini key. Set it in the Render dashboard, or set `GROQ_API_KEY` as a standalone alternative. |

Keys are redacted out of anything shown or logged.

#### Gemini model retirement

Google shuts model IDs down on a published schedule, and a retired ID answers
404 to every request made against it. This app has already been bitten once:
`gemini-2.0-flash`, the original hard-coded default, was shut down on
**1 June 2026**, and the two Gemini callers failed very differently —

- the **chatbot** has no fallback, so every message came back "I couldn't
  reach your assistant";
- **diet chart generation** falls back to the FoodOScope recipe path on any
  failure, so it kept producing charts and looked healthy, which made the
  outage read as "the chatbot is broken" rather than "the model name is dead".

So the model is resolved rather than declared. On its first call each process
asks Gemini which models the key can actually serve (`ListModels`) and takes
the best flash model on offer — stable over preview, full over lite, highest
version. A hard-coded name is only correct until the next retirement, and
those have arrived *ahead* of their published dates (`gemini-2.5-flash` began
answering 404 more than three months before its announced shutdown), so one
extra request per process buys a model that certainly exists. `_MODEL_CHAIN`
in `backend/gemini_service.py` is only the backstop for when that listing call
itself fails.

On top of that, a 404 or `NOT_FOUND` from any call retires that ID for the
life of the process and the next candidate is tried on the same request — so a
model that dies mid-deployment costs one extra call, not an outage. Set
`GEMINI_MODEL` only to pin a specific model; a pinned model that 404s is
logged and routed around too.

`GET /analysis/status` reports the model in use alongside `enabled`, and both
generation endpoints return it in their response — that field is the quickest
way to tell "the key is broken" apart from "the model name is gone".

#### Gemini key rotation

Several keys — `GEMINI_API_KEY` plus `GEMINI_API_KEY1` … `GEMINI_API_KEY10`,
or one comma-separated `GEMINI_API_KEY` — can be set (blanks and duplicates are
dropped). The extras exist so the chatbot (used far
more than the occasional screening write-up) and diet chart generation (one
large request per plan) can roll over to the next key instead of hard-failing
when one hits its rate limit or quota. The pool lives in
`backend/gemini_service.py`: the last-successful key is tried first, a failed
key is parked for 60 seconds (rate limited) to 15 minutes
(invalid/revoked/suspended) before being retried, and state is in-memory only
— unlike the FoodOScope rotation below, these are real secrets, so they stay
in server environment variables rather than a browser-readable Supabase table.
A key still cooling down is sorted to the back rather than dropped, so a call
can still get through when every key is cooling.

A failure is only charged to the key when it is actually the key's fault.
This matters most for 400, which Gemini returns both for an invalid or
disabled key *and* for a request it could not parse: counting every 400
against the key meant one malformed request rotated through the whole pool and
parked each key for fifteen minutes, turning a single bad reply into an
app-wide Gemini outage. The decision now reads Gemini's own error status
(`RESOURCE_EXHAUSTED`, `UNAUTHENTICATED`, `PERMISSION_DENIED`, or a message
naming the API key) and raises anything else immediately, untried on the other
keys.

Error messages are reported with any configured key string replaced by `***`,
so the reason for a failure can be logged and shown in the UI without the
risk that made this "status codes only" before — Google's messages can echo
the request, and the key travels in the query string. When every Gemini key
fails, the chatbot and text generation endpoints fall back to **Groq** (see
below) before giving up. If Groq is also unavailable, the endpoint answers
503 and each caller degrades on its own terms: diet chart generation falls
back to the FoodOScope recipe path, and the analysis panels hide themselves.

#### Groq first for chat

Text-generation calls (both chatbots, the screening analysis and the patient
Q&A) go to **Groq** first (Llama 3.3 70B via the OpenAI-compatible API at
`api.groq.com`) and to Gemini only if Groq fails; `LLM_TEXT_PRIMARY=gemini`
reverses that. Two reasons:

- **Speed and a hard time limit.** The whole reply, across both providers,
  has `CHAT_DEADLINE_SECONDS` (40 s). Chat used to try Gemini first with 45 s
  per request plus key and model retries, so a struggling Gemini ran past the
  frontend's 50 s wait before Groq was ever tried, and the assistant answered
  "Could not reach the backend … (no response within 50s)".
- **Separate quotas.** Diet chart days also go to Groq first, with Gemini as
  the backup (see "Groq writes each day" below), so Gemini's small free quota
  is kept for when Groq cannot answer. (A spare Gemini key only adds
  quota if it comes from a different Google Cloud project — keys in one
  project share its limit.)

Groq's free tier allows 30 req/min and 14.4K req/day.

Two more things keep chat fast. Gemini chat replies run with thinking switched
off (`thinkingBudget: 0`, retried with it on for a model that refuses), since a
chat reply does not need long reasoning and with it Gemini often ran past the
time budget. And Groq retires models on a schedule: when the configured
`GROQ_MODEL` answers that it is decommissioned or unknown, the backend lists
the models the key can call (`/openai/v1/models`), switches to the best
available one (`_GROQ_PREFERRED_MODELS`), retries, and remembers the choice —
otherwise every chat would silently fall through to the slower Gemini.

Set `GROQ_API_KEY` in Render (or `backend/.env` locally). Multiple keys
follow the same pattern as Gemini: `GROQ_API_KEY2` … `GROQ_API_KEY10`, or a
comma-separated list. Vision tasks (report extraction, acne photo assessment)
stay Gemini-only — Groq is a text fallback.

The model defaults to `llama-3.3-70b-versatile` and can be overridden with
`GROQ_MODEL`. `/analysis/status` reports `groq_available: true` when at
least one key is set.

*These scores are decision aids for a clinician, not a diagnosis.*

## Exercise suggestions

A risk score on its own tells a patient nothing she can act on. Every place a
risk is shown, the exercise that answers it is shown with it — thyroid risk
gets brisk walking, resistance work and pranayama; anaemia gets the gentle,
oxygen-conservative opposite — and each exercise links to a how-to video.

**Where they appear.**

- `/patient/health-check` → **My results** — under the screening results,
  grouped **per flagged condition** ("Exercise for Thyroid Disorder", with its
  risk badge, why it is prescribed that way, its videos, and what to avoid).
  The question on that tab is "my thyroid came back moderate — now what?", and
  one merged list of ten exercises does not answer it.
- `/doctor/patient-analysis` — the same plan for the selected patient's latest
  screening, in clinician wording, so the doctor can talk it through or correct
  it in the consultation.
- `/patient/lifestyle-tracker` — merged into one list instead, because the
  question there is *what to do today*: an exercise two conditions both ask for
  should appear once, with minute logging attached.

**How the picks are made.** `src/lib/exerciseRecommendations.ts` holds the
exercise catalog and a plan per condition — the exercises, the reason they suit
that condition, and what to avoid.

- Conditions come from two sources: **moderate/high findings** on the latest
  maternal screening (`disease_screenings`, via `conditionsFromScreening()`) and
  the conditions in her profile (`patients.assessment_data`). A low-risk finding
  is reassurance, not something to train around, so it is dropped — otherwise
  the one risk that needs tailoring is buried under four that don't.
- Free text is matched through an alias table, so "Anemia", "PCOD" and "high BP"
  all land correctly; anything unrecognised is dropped rather than guessed at,
  and a patient with no known conditions gets a general balanced plan.
- Plans are ordered by risk, so the most pressing condition leads.
- Pregnancy swaps unsafe movements for pregnancy-safe stand-ins (`Surya
  Namaskar` → prenatal yoga, strength training → light resistance) and adds its
  own "avoid" notes on top of the condition's. Every patient on the doctor's
  Patient Analysis page is pregnant, so that view always applies them.
- `videoUrl()` builds a YouTube **search** URL from the exercise's `videoQuery`
  rather than embedding a video id: a specific id can be taken down, go private,
  or be re-uploaded as something else, and a dead or wrong-content link on a page
  giving health guidance is worse than no link. Swap in
  `https://www.youtube.com/watch?v=<id>` per exercise to curate specific videos.

The module is pure and Supabase-free, and unit tested in
`src/lib/__tests__/exerciseRecommendations.test.ts` — including that every
recommended exercise across every condition (pregnant and not) has a working
video link. Rendering is shared through
`src/components/wellness/ExercisePlan.tsx`.

*These are general wellness suggestions, not a prescription — every surface says
so, and says to check with a doctor first.*

## Lifestyle Tracker

`/patient/lifestyle-tracker` (`src/pages/patient/LifestyleTracker.tsx`). One
page, one daily check-in — movement, hydration, sleep and diet-plan adherence
are sections of a single view rather than separate tabs, because they are all
answered in the same sitting. Everything logged here is real and persisted.

**Movement & exercise.** The exercises offered are chosen from the patient's
conditions, not a fixed list — see "Exercise suggestions" below for how they are
picked. Minutes are logged against the recommended exercises themselves, so the
log always matches the recommendation.

**Streaks.** The activity streak counts consecutive days with *any* movement
logged; the hydration section counts days the daily water target was met. Streak
math lives in `src/lib/lifestyleLog.ts` (pure, Supabase-free, unit tested in
`src/lib/__tests__/lifestyleLog.test.ts`): an unachieved *today* doesn't break a
run — the day isn't over — but any earlier missed day does.

**Storage is local-first.** A streak that vanishes on refresh defeats the point,
so `src/services/lifestyleLogService.ts` writes every entry to `localStorage`
through the shared `src/lib/localCache.ts` wrapper — with no TTL, unlike the
in-progress drafts it usually holds — and then mirrors it to the
`lifestyle_logs` Supabase table (one row
per patient per day, RLS-scoped to the patient herself —
`supabase/lifestyle_logs.sql`). Reads merge the two, preferring the server where
both have a day so a second device wins over a stale cache. A missing table or an
unreachable server degrades gracefully: the tracker keeps working from the cache
and shows a banner saying it isn't backed up.

**Daily nutrition & diet plan.** Replaces the old "No Junk Food" streak. Rather
than a habit game, this reports two facts per day, read from the meal statuses
she ticks off in Meal Logging (`meal_tracking`, via
`src/services/mealAdherenceService.ts`): whether she completed her daily
nutrition (calories against the targets for her life stage, from
`getNutritionalTargets`) and whether she followed the diet plan she was given
(share of planned meals eaten). Deliberately *not* a streak — a missed day here
is dietary information for her doctor, not something to reset. Logic and
thresholds are in `src/lib/dietAdherence.ts`.

> The old `junk_food_streak_logs` table and its `supabase/junk_food_streak.sql`
> migration were removed with the feature. If the table exists in an already
> provisioned project it is now unused and safe to drop.

**Demo data (testing only).** A month of real logs takes a month to accumulate,
so the tracker can fill itself with 30 days of fabricated data to exercise the
streaks, calendars, charts and adherence roll-up. Two guards keep it away from
patients: the controls only appear when `isDemoModeAvailable()` says so
(`src/lib/demoMode.ts` — local dev, or any build with `?demo=1` in the URL), and
demo data is **never mirrored to Supabase**, only cached locally, so nothing
fabricated reaches the database. A banner marks the page while it is loaded, and
"Clear" wipes the cache and re-reads the real server data.

`src/lib/demoLifestyleData.ts` generates it deterministically (seeded PRNG,
dates relative to today), so the same day always produces the same month and a
failure is reproducible. The shape is deliberately uneven — rest days, missed
water targets, unlogged nights, skipped meals — because data where everything
succeeds would not prove the streak logic works. The rest days are placed to
give a current activity streak of 4 with an earlier best of 6;
`src/lib/__tests__/demoLifestyleData.test.ts` asserts those numbers by running
the production streak functions over the generated month, and
`src/pages/patient/__tests__/LifestyleTracker.test.tsx` renders the page and
checks they reach the UI.

## Diet chart generation

Generate on the doctor's Plan builder (`/doctor/recipes`) composes the
plan with **Gemini**, from four inputs:

1. **The dosha and the clinical targets** — computed in the browser by
   `src/services/dietChartService.ts`, exactly as before: the dosha scoring
   table, the life-stage calorie/micronutrient tables (ACOG for pregnancy, WHO
   for postpartum, NAMS for menopause), the allergy→ingredient exclusions and
   the five-slot meal structure.
2. **The patient's kitchen** — her `patient_pantry_items` rows, split into what
   she has at home and what is already on her shopping list. Meals are built
   around what she has; a plan that needs a shop she hasn't done is a plan that
   doesn't get cooked.
3. **Her disease screening results** — the flagged conditions from her recent
   `disease_screenings` rows, so an anaemia flag pushes iron and vitamin C
   pairings and a gestational diabetes flag pushes low-glycaemic carbohydrates.
   Low-risk conditions are left out; a diet does not need to react to something
   the models did not flag.
4. **Her assessment** — life stage, dietary preference, digestion issues, goals.

The split of responsibilities matters: **the app decides the constraints, Gemini
composes within them.** The prompt (`backend/diet_planner.py`) states the dosha,
the calorie band and the exclusion list as fixed, and forbids re-grading any of
them. Nothing identifying is sent — no name, email or patient ID — and the
frontend re-attaches the patient's name to the plan that comes back.

The reply is validated server-side before it reaches the board. Every meal is
checked against the exclusion list, where a term must end where a word ends
(plural allowed): "egg" doesn't reject an eggplant dish and "liver" doesn't
reject "slivered almonds" or "almond slivers" (which used to empty two of
five meals from most days of a pregnancy chart; "sliver(s)", "slivered" and
"butternut" are set aside before matching), while "egg" still catches "eggs"
and "milk" catches "buttermilk". Any meal naming an excluded
ingredient is **dropped rather than corrected** — the doctor sees a gap they can
fill, which beats a plausible-looking meal nobody checked. The count of dropped
meals is surfaced as a toast. Meal slots are matched loosely ("Mid-Morning
Snack", "LUNCH", "evening snack" all land in the right slot), and a day the
model offered fewer than half its meals for is treated as incomplete and filled
from a complete day, rather than reaching the board with one meal (meals
rejected for an excluded ingredient still count as offered, so those gaps stay
visible).

Generated meals arrive in the same shape FoodOScope recipes do, so the
drag-and-drop board, the save path and the saved-plan schema needed no changes.

**Fallback.** If the backend is unreachable, has no Gemini key, or every key is
exhausted (`POST /diet-chart/generate` → 503), generation falls back to the
original FoodOScope path: recipes filtered by dosha, life stage and calorie
range, dealt into meal slots. That chart is tagged `source: "foodoscope"` and
the toast says so — it knows nothing about the kitchen or the screening, and the
doctor should be told which one they got. The toast also carries **why** the AI
planner was not used (the chart's `fallbackReason`, e.g. a Gemini error or an
expired sign-in), so a broken AI path is visible on the screen instead of being
quietly replaced by the recipe chart.

**The fallback chart's nutrients are real and per serving.** FoodOScope's
`Calories` is per serving, but its protein, carbs and fat are for the whole
dish (they add up to `Energy (kcal)`), and its diet lists carry protein alone
— so the board once read "533 cal · 51 g protein · 0 g fat · 0 g carbs" and a
week totalled ~150 g protein a day beside 0 g fat. Now each distinct recipe the
chart uses is fetched once in full (`/search-recipe`, three at a time, cached
for the session) and its macros are scaled to one serving
(`perServingMacros` in `src/lib/recipeMacros.ts`: × Calories ÷ (4·protein +
4·carbs + 9·fat)), so they add up to its calories. Only a recipe with no
usable values at all is estimated from calories (20/50/30). The search asks
for a random page for variety; FoodOScope's `400 Page N does not exist` is
treated as an empty page and retried at page 1 — that error used to leave
breakfast empty every day.

**Saved boards repair themselves.** The Plan builder keeps the board in the
browser across refreshes, so a plan generated before this fix kept its
whole-dish figures and "0 g fat · 0 g carbs". On load, `findBoardNutrientFixes`
(`dietChartService.ts`) scales complete FoodOScope items to a serving locally
and fills incomplete ones from the recipe's full record (one request per
distinct recipe, cached); the fixes are applied to the latest board, so a drag
made meanwhile is kept. Slots that were left empty are not refilled — generate
again for those. The palette also picks up the selection's corrections.

**A week is composed one day per request, in parallel.** Measured on the live
backend, `gemini-3.8-flash` takes ~34 s for one day of five meals, so a whole
week in one request always ran past the 60 s deadline (`Gemini wall-clock
deadline exceeded`) and every Generate silently became the recipe-database
fallback. `diet_planner.generate_diet_chart` now asks for each day separately
(`CHUNK_DAYS = 1`), all at once, and stitches them into one numbered week, so a
week takes about as long as a day. Each day gets a different cooking emphasis
(`CHUNK_EMPHASIS`, cycling) so a week composed in parallel does not repeat
itself. Seven requests at once can meet Gemini's per-minute limit: a refused
day is filled by repeating the days that came back, and the summary says which
("Wednesday, Saturday repeat earlier days…"); only if every day fails does the
fallback take over. The website waits at most 70 s for the AI chart (the
backend's 60 s plus margin), and the Generate button says which generator is
working: "Composing with AI…" or "Building from recipe database…".

**Groq writes each day; Gemini backs it up.** Gemini's free tier allows 20
requests a day *per model* (a week is 7), and when busy it took 35–60 s or more
for a single day (`network error (ReadTimeout)`), so charts either fell back or
took most of a minute. Measured live, Groq wrote the same day in about 5 s. If
`GROQ_API_KEY` is set, each day now goes to Groq first in JSON mode with up to
22 s, and to Gemini with the rest of the 60 s if Groq cannot answer (rate
limited, refused, too slow); `LLM_JSON_PRIMARY=gemini` reverses the order, and
then Gemini gets 38 s and Groq the remaining ~22 s
(`generate_json(groq_fallback=True)`, `_JSON_RESERVE_SECONDS`). Groq's free
tier counts tokens per minute, so its `max_tokens` is kept to what one day
needs. Seven days go out at once and the limit can turn a couple away with
"Please try again in Ns": a chart day waits that out once (up to 15 s,
`_GROQ_MAX_RETRY_WAIT`) rather than falling to Gemini, which took ~55 s or
timed out for those days live; chat never waits, since it has its own deadline.
A day neither can write is filled as above. **A week does not wait for its
stragglers:** once at least half the days are written, the rest get until 25 s
after the start (`STRAGGLER_SECONDS`) and are then filled from the written
days, so a week comes back in ~25 s at worst instead of 60 s spent waiting on
a day Gemini times out on anyway. With fewer than half written it keeps
waiting, up to the full 60 s. Rejection notes name the
real day ("(day 4)"), not each request's own "day 1". The chart's `model` field names
whoever wrote the days, e.g. `gemini-3.6-flash + groq/openai/gpt-oss-120b`;
`gpt-oss` models are asked for `reasoning_effort: "low"`, since at their
default effort one day ran past Groq's share of the time. Each day's summary
is written for one day, so a week's summary has "1-day" corrected to "7-day".
A Gemini key is still needed for the backend to offer AI charts at all. When a
model refuses `thinkingBudget: 0` (Gemini 3 models think by *level*), the
retry asks for `thinkingLevel: "low"` before falling back to the model's
default, since default-level thinking is what made one day take a minute.

**The fallback is fast.** Its meal pools used to load one after another with a
2 s cooldown, 3.5 s between slots and 5 s between a slot's fallbacks — about a
minute of deliberate waiting. They now load in parallel with no fixed pauses (a
`429` is still retried with backoff), and full records are fetched five at a
time: a complete 7-day plan, 35 meals with real per-serving nutrients, took
13.7 s against the live API.

**Thinking is switched off for speed.** The chart request sets
`generationConfig.thinkingConfig.thinkingBudget = 0` (`gemini_service.generate_json`)
so the whole output budget goes to the plan. It must sit *inside*
`generationConfig`: placed at the top level of the request, Gemini rejects the
call with `400 Unknown name "thinkingConfig"`, and for a while every chart
silently became the FoodOScope fallback. A model that cannot switch thinking
off answers a zero budget with a 400; the request is then retried once with the
model's own thinking, within the same 60-second deadline.

## Community

`/patient/community` (`src/pages/patient/Community.tsx`) — peer support
circles. **This replaces the old Social Support tab**, whose feed and doctor
chat were hardcoded mock data; the route `/patient/social-support` now redirects
here.

Circles are condition-shaped, because that is what women actually want to
compare notes about: **Pregnancy**, **PCOS & PCOD**, **Thyroid**, **Iron &
Anaemia**, **Blood Sugar** (gestational and type 2), **New Mothers**, **Mind &
Mood**, and an open **Women's Wellness** circle. They are seeded by
`supabase/community.sql`; edit the copy freely, but keep the slugs — the
matching keys off them.

**Three tabs.**

- **Discover** — every circle, with the ones matching her own profile badged
  *"Suits your profile"* and sorted to the top. The match runs off her reported
  conditions, her latest screening findings and her life stage, through the same
  alias table the exercise plans use (`src/lib/community.ts` →
  `profileMatchKeys`), so "PCOD" in a questionnaire reaches the PCOS circle.
  The open circle is deliberately never badged: it suits everyone, so saying so
  carries no information.
- **My circles** — the chat. Messages are live where Supabase realtime is
  enabled on `community_messages`, and still work without it (new messages
  appear on the next send or reload).
- **Requests** — who is waiting to be let into her circles.

**Joining is always a request.** She picks a display name (defaulted to a first
name plus an initial — these are circles about miscarriage, mental health and
PCOS, so the default should not be her full name) and can add a line about
herself. The status is the **database's** decision, never the browser's: the
`community_admit()` trigger forces every insert to `pending`, except into a
circle with no approved members yet, which would otherwise be un-joinable — that
founding member is admitted immediately. After that, **existing members approve
the next person**, which keeps moderation inside the circle rather than needing
an admin the app does not have.

**Privacy is enforced in Postgres, not in the page.** `public.community_member()`
(SECURITY DEFINER, so the membership policies don't recurse on their own table)
gates reads and writes on `community_messages`: a signed-in stranger cannot read
a circle she has not been approved into. The same guard trigger that admits the
founding member also restores every column except `status` on an update, so an
approving member cannot rewrite a peer's display name or move her request to
another circle, and a pending patient cannot wave herself through. Messages
cannot be edited after they are read; an author can delete her own.

**Storage** — `community_groups`, `community_memberships` and
`community_messages` (`supabase/community.sql`), read and written through
`src/services/communityService.ts`. A missing table degrades gracefully, as
elsewhere: the page shows "No circles yet" rather than erroring, so a deploy
that has not applied the SQL does not take the page down. Matching and message
validation are pure functions in `src/lib/community.ts`, unit tested in
`src/lib/__tests__/community.test.ts`; the service's row mapping and its
missing-table fallbacks in `src/services/__tests__/communityService.test.ts`.

## Patient kitchen (pantry)

Patients list the food they actually have, so plans are built around what they
can cook rather than what a generator picked.

- **Patient side** — "My Kitchen" at `/patient/pantry`
  (`src/pages/patient/Pantry.tsx`). Search the ingredient catalogue, add the
  food with an optional quantity and note onto either the **At home** or the
  **Shopping list** tab, and move items between the two. The old
  `/patient/shopping` placeholder now redirects here.
- **Ingredient catalogue** — `src/services/ingredientCatalogService.ts`. Foods
  are picked from a list rather than typed free-hand, because what a patient
  types ("Dals", "ALL Kinds Of Fruits") is not what the recipe database
  indexes, and the doctor's ingredient search then matched nothing. The list is
  **FoodOScope's own ingredient index**: the service sweeps the FlavorDB
  categories (`/ingredients/flavor/{category}`), keeps each entry's indexed
  name as the `searchTerm`, its readable `generic_name` as the label, and its
  `frequency` — how many recipes actually use it — to sort the common foods to
  the top. The sweep runs at most once a week (localStorage, 4 categories at a
  time) behind `src/hooks/useIngredientCatalog.ts`.
  `src/data/ingredients.ts` remains as the bundled fallback shown while the
  sweep runs or when the API is unreachable, and as the source of local-name
  aliases ("methi", "bhindi", "jeera", "gur") the API does not carry; curated
  staples the API omits are merged in.
  `public/foodDatabase.json` is deliberately not the source here — it lists
  prepared dishes, not ingredients.
- **Doctor side** — the **Patient Pantry** panel at the top of the Food Explorer
  (`src/components/patients/PatientPantryPanel.tsx`). Search one of your own
  patients and their kitchen list appears as tappable chips; picking one or two
  pushes their catalogue search terms into the FoodOScope include-ingredients
  filter. The filter is an AND across everything selected — a recipe must
  contain every ingredient picked — so the panel selects nothing by default
  rather than searching a whole pantry, which matches nothing.
- **Storage** — `patient_pantry_items` (`supabase/patient_pantry_items.sql`,
  one row per food with both the chosen label and its `search_term`),
  read and written through `src/services/pantryService.ts`. RLS makes the list
  the patient's own: they insert/update/delete only their rows, and a treating
  doctor can read but never write them.

## Shop (price comparison and referral)

`/patient/shop` and `/patient/shop/:productId` — a curated catalogue of the
things patients at each life stage commonly need, with every seller's price
side by side and a link out to whichever she picks.

**It is a comparison surface, not a store.** Prakriva takes no payment, holds
no stock and fulfils nothing; there is no cart, no order and no address. That
constraint shapes the whole feature, and the UI states it on both pages.

- `src/data/shopCatalogue.ts` — the catalogue (~32 products across 9
  categories). **Seeded data, not a live feed**: prices are indicative and
  dated by `PRICE_CHECKED_ON`, which the UI always shows next to them, and the
  seller's own page is always presented as the authority. Adding a price API
  later means replacing this file; nothing around it changes.
- `src/lib/shop/search.ts` — relevance scoring, filters and sorting, all pure.
  Ranking is title phrase → title word → keyword → category → brand, and every
  typed word must hit something, so "pregnancy pillow" can't match everything
  merely tagged pregnancy. Ties break deterministically (relevance → stage's
  shelf order → id) so the grid never reshuffles between renders.
- `src/lib/shop/recommendations.ts` — what to suggest, from her life stage,
  trimester and care tracks. At most one product per category, so a pregnant
  patient gets a pillow, a cream and compression socks rather than four
  pillows. Every suggestion carries a `reason` phrased as context ("Often
  wanted in the second trimester"), never as a directive.
- `src/lib/shop/retailers.ts` — the storefront registry and the security
  boundary. Seven sellers: **Amazon**, **Flipkart**, **Blinkit**, **Swiggy
  Instamart**, **FirstCry**, **Nykaa**, and a brand's own site. A direct
  product URL is only used if it is https **and** on that retailer's own host,
  matched on a dot boundary so `amazon.in.evil.example` fails; anything else
  degrades to a retailer search rather than a wrong destination. Instamart is
  a surface inside Swiggy, so its allow-list is `swiggy.com` and its search
  URL keeps the patient inside `/instamart`. Outbound links carry
  `noopener noreferrer nofollow sponsored` and open in a new tab.
- `src/hooks/usePatientStage.ts` — the small slice of the patient record
  (life stage, trimester, tracks) that pages other than the dashboard need in
  order to tailor themselves. Shares react-query's cache with the dashboard.
- `src/components/shop/ProductImage.tsx` — the shelf photograph, with the
  category glyph as its fallback when a file is missing or an `<img>` fails
  after render. Grid images are lazy; the product page's hero is eager.
- `src/components/shop/RetailerChip.tsx` — the two-letter seller monogram and
  the "In minutes" badge. Shaded by *kind* of storefront rather than by brand
  colour, since the app holds a single hue (see
  `src/lib/__tests__/brandPalette.test.ts`) and what actually matters to a
  patient is whether the thing arrives tonight or on Thursday.
- **On the dashboard** — `ShopSuggestions` renders a short "Things you might
  need" list in the sidebar, below the nutrition tips. Deliberately compact:
  the dashboard is for her plan, and shopping is a side door off it.

**Comparing on speed as well as price.** Blinkit and Swiggy Instamart are
quick-commerce, not marketplaces: usually dearer than Amazon and usually right
anyway, because the thing arrives in minutes rather than days. So the
comparison has two answers, not one — every row states its own delivery, the
cheapest in-stock listing is badged **Lowest price**, the cheapest in-stock
ten-minute listing is badged **Fastest**, and a summary strip above the table
gives both. A **Delivers in minutes** filter narrows the grid to what an app
can bring tonight; it is its own switch rather than picking Blinkit or
Instamart from the seller list, because that is the actual question. The
catalogue lists the ten-minute apps only on everyday consumables — a test
fails the build if a birthing ball or a breast pump claims ten-minute
delivery.

**Editorial rules**, enforced by `src/data/__tests__/shopCatalogue.test.ts` so
a later edit can't quietly break them:

- A `blurb` says what the product *is*, never what it does to a body. The test
  fails on "prevents", "treats", "clinically proven" and friends.
- Anything ingested carries `clinicianAdvised`, and the product page shows a
  full-width notice rather than fine print. A nutrition app should not be the
  reason someone starts iron on her own.
- **No home fetal dopplers, at any price.** They would rank well here, and
  obstetric bodies advise against home use precisely because a reassuring
  heartbeat found by an untrained user delays presentation when something is
  wrong. Selling reassurance is the one thing this catalogue must not do.

**Photography.** Every product carries an `image` pointing at a WebP file in
`public/shop/`, and tiles, the product page hero and the dashboard suggestion
rows are all led by it. The photos are stock shots of the *kind* of thing, not
a retailer's own product shot: theirs is theirs, and a hot-linked one would
break the day they re-key their CDN, leaving a grid of empty frames in front of
a patient. They are served from our own origin, so the shop renders with no
network. Alt text describes the photo rather than repeating the title, and the
catalogue test fails if a product has no image or names a file that isn't
actually in `public/`.

## Patient selection (doctors)

Every doctor-side patient search goes through `PatientPicker`
(`src/components/patients/PatientPicker.tsx`): a searchable dropdown listing
**only the signed-in doctor's own patients**, filterable by name or by patient
code (P001…). It is used by the Plan builder, the Diet Chart viewer and the
Food Explorer's pantry panel, replacing the free-text "enter a patient ID"
inputs those pages used to have.

The list comes from `src/hooks/useDoctorPatients.ts`, which reads the doctor's
`consultation_requests` (statuses `pending`/`accepted`/`completed` — the same
set `public.doctor_treats()` accepts, so anything offered in the picker is
something the doctor may actually write a plan for) and caches the result in
React Query.

The picker hands callers the patient's **`patients.id` UUID**, and shows the
P001-style code as display text only. That distinction matters: `diet_plans`
(and every other table) keys on the UUID, so saving a plan against the code
fails on both the column type and the RLS check.

## Appointments (doctors)

`/doctor/appointments` (`src/pages/doctor/AppointmentScheduler.tsx`) books
consultations. Two things about how it is reached:

- **Its patient dropdown comes from `useDoctorPatients`** (accepted requests
  only). It used to read `AppContext.patients`, which nothing ever populates —
  so the list was always empty and no appointment could be booked at all. When a
  doctor has no accepted patients the field says so instead of sitting there
  blank.
- **`?patientId=<patients.id UUID>` preselects that patient** and opens the
  booking form straight away. The "Schedule" button on each card of the Patients
  page, and "Schedule Appointment" on an accepted consultation request in
  Consultation Requests, both link here that way. As everywhere else on the
  doctor side, the link carries the `patients.id` UUID, never the P001-style
  code.

Appointments themselves are still component state — nothing is persisted to
Supabase yet, so they do not survive a reload.

## Doctor verification

A doctor's "verified" badge is a claim patients act on, so nothing the browser
says decides it. The rules live in `supabase/doctor_verification.sql`.

**Signup records claims, never status.** The doctor wizard's license lookup
(`src/lib/licenseVerification.ts`) is browser-side and mocked, so it is form
validation and a completeness hint — not evidence. `buildSignupMetadata` sends
the claimed credentials (license number, council, degree, clinic) and
deliberately omits `licenseVerified`, `verificationScore` and
`verificationBadge`; the `handle_new_user` trigger ignores them regardless.
Every new doctor starts `verification_status = 'pending'`,
`can_accept_patients = false`.

**Doctors cannot promote themselves.** `authenticated` holds column-level
UPDATE grants covering profile fields only, so writing `verification_status`,
`license_verified`, `trust_score`, `badges`, `rating` or the consultation
counters fails at the SQL layer before RLS is consulted. The
`doctors_enforce_verification` trigger is the second layer: on any
non-privileged write it forces those columns back to their stored values, and
recomputes `verification_score` / `verification_badge` from the row via
`public.doctor_profile_score()` and `public.doctor_badge()` — SQL mirrors of
the TypeScript helpers. Change the weights in one and you must change the
other. Changing the claimed license or council resets the doctor to pending.

**Only the service role can verify.** `public.verify_doctor(id, verified,
details)` is the sole route to verified status; EXECUTE is revoked from `anon`
and `authenticated`, so it is reachable only from the Python backend or the
Supabase dashboard, both of which hold the service-role key. Pass
`p_verified => false` to revoke.

**The gate is enforced, not cosmetic.** The `doctors_select_directory` policy
hides unverified doctors from patients (a doctor still reads their own row so
their dashboard works while pending), `fetchDoctors` filters to verified, and
`consultation_requests_require_verified_doctor` rejects a booking against an
unverified doctor in the database — so bypassing the UI does not help. The
doctor's `pending_requests` counter is maintained by
`consultation_requests_bump_pending`; it used to be written by the patient's
client, which RLS silently refused, so the count never moved.

### Demo doctor accounts

`supabase/demo_doctors.sql` seeds three demonstration practitioners
(`*.demo@prakriva.app`). They are **fictional composites** — the institutions,
councils and `AYU/<state>/<6 digits>` registration format are real, the people
and numbers are not. Each is flagged `doctors.is_demo = true` and carries a
`license_verification_details.note` saying so, and they are verified through
`verify_doctor()` rather than by writing the trust columns directly.

They share a demo password and are fine for a prototype, but purge them before
the app sees real patients:

```sql
delete from auth.users where id in (select id from public.doctors where is_demo);
```

`supabase/demo_patients_and_requests.sql` adds four more demonstration doctors
(Dr. Ananya Deshpande — pregnancy nutrition, Dr. Sameer Joshi — diabetes and
metabolic care, Dr. Harpreet Kaur — PCOS and lifestyle, Dr. Farah Siddiqui —
digestive, skin and hair; verified the same way) and six demonstration patients
(`*.patient.demo@prakriva.app`, patient codes assigned on creation) with
completed questionnaires: three pregnant (Kavya Reddy, Pooja Iyer — also PCOS,
Sana Sheikh), two on the PCOS track (Aisha Khan, Ritu Malhotra) and one general
(Neha Bansal). Each sends Dr. Rajesh Kumar (`rajesh.kumar.demo@prakriva.app`) a
consultation request: four **pending**, to accept on his dashboard, and two
**accepted** (Kavya, Pooja), already in his patient list and the Plan builder
picker with a recent screening and a stocked kitchen, so Generate Diet Chart has
everything. Accounts are created as a real signup creates them — through
`auth.users` and the `handle_new_user()` trigger — and sign in with one shared
demo password, which is set on the line marked `>>> SET THIS <<<` when the
script is run (never committed). It is safe to re-run. The bottom of the file
holds the one `delete` that removes all of it.

Note that Ayurvedic practitioners (BAMS/MD) register under the Ministry of
AYUSH / NCISM and their state Board of Indian Medicine — not the MCI or NMC,
which register allopathic doctors. The `ayush` council option is the correct
one for this app; `mci`/`nmc` exist for an applicant who also holds an
allopathic registration.

## Brand marks

**The butterfly is the logo** — wings drawn as loops around an expecting
figure. It is what `<Logo />` draws by default, and what a browser tab, a home
screen and a shared link show. The wordmark is the name set in the brand serif;
reach for it where the name itself has to be read, not as a substitute for the
mark. Where both appear together the butterfly goes above the name.

| File | What it is |
|---|---|
| `public/logo-butterfly.webp` | the mark, cream on transparent, small enough for a phone (the full-size artwork is the `.png` beside it) |
| `public/logo-wordmark.webp` | "Prakriva" in the brand serif, cream on transparent, likewise |
| `public/logo.png` | the older circular badge — its cream tile with the wordmark baked in |
| `public/favicon.png`, `public/apple-touch-icon.png`, `public/social-card.png` | the butterfly in rose on a pale tile |

Both supplied artworks are **a pale cream mark on a fully transparent ground**.
That is right on a photograph and useless on a light surface, which is most
of the app — so `Logo` takes a `tone`:

| `tone` | What it does | Where |
|---|---|---|
| `ink` (default) | draws the mark in `currentColor` | app chrome on light surfaces: sidebars, mobile headers, the auth card, the landing page |
| `artwork` | the artwork in its own cream | over a photograph, such as the questionnaire's side panel |

`ink` works by using the file as a CSS **mask** rather than an `<img>`: the file
is one opaque shape on a transparent ground, so its alpha channel *is* the
silhouette, and masking recolours it exactly at any size with no second copy of
the artwork to keep in sync. Set the colour with an ordinary text class on the
element — `text-primary` in the sidebars and auth card, the tertiary foreground
in the footer. Two consequences worth knowing:

- **A masked element has no intrinsic size.** Unlike an `<img>`, nothing tells
  the box how wide to be, so each variant's aspect ratio is declared in
  `logo.tsx`. If an artwork is ever redrawn at different proportions, that
  table has to move with it.
- **It is not an image element**, so the role and label are stated explicitly.
  `alt=""` means decorative and drops it from the accessibility tree rather
  than announcing an unlabelled image.

If either file is ever redrawn with **more than one colour in it**, `ink` stops
being a valid treatment and those call sites need `artwork` plus artwork that
suits a light surface.

The favicon, touch icon and social card are the butterfly painted in the brand
rose on a pale tile — the supplied cream-on-transparent mark would disappear
against a light tab strip. They are generated from `logo-butterfly.png` rather
than drawn separately, so they stay in step with it.

Use `Logo` instead of hand-rolled brand markup, and don't pair the wordmark
with "Prakriva" in text — pass `alt=""` where nearby copy already names the
brand.

## Landing page

`src/pages/Landing.tsx` is the only public page besides the auth screen. It is
built from the app's own tiles, photographs and cut-out numbers, so a visitor
sees the product rather than pictures of it. Every section answers one
question a visitor has, in this order:

| Section | Component | What it answers |
|---|---|---|
| Hero | `HeroKolam.tsx` | What is this? Two short sentences and a paragraph beside one woven kolam. What Prakriva does (meals, checks, doctor, movement) sits in its four end loops; pointing at or pressing one lights that arm in its pastel and explains it in the paragraph's place. On wide screens the page slides up over the hero. |
| How it works | `HowItWorks.tsx` | What does it do for me? The four steps as a small working copy of the app: three sample questions rewrite a sample day, meals are ticked off, and a doctor changes dinner. Appetite maps to constitution as `dietChartService.ts` scores it. On wide screens the steps stay beside their panels as they scroll. Arriving at steps three and four shows what each does once, unless the visitor has already pressed something there. A meal containing milk or nuts must name its stand-in in `DEMO_PLANS`; a test checks. |
| Health risks | `RiskCheck.tsx` | What does it catch, and what then? One sample risk at a time, from reading to score, food, movement and when to call. Normal ranges come from `screeningTrends.ts` and exercises from `exerciseRecommendations.ts`; food and calls follow `recommendations.py`. It says "spots early", never "prevents" or "diagnoses". The PCOS tile follows `pcosInsights.ts`. |
| Your stage | `OneRecipe.tsx` | What does "made for you" mean? One recipe, rewritten for pregnancy, after birth, PCOS or menopause, with the reason and the app's own tips (`LIFE_STAGES`). |
| In the app | `InsideApp.tsx` | A bento of the app's tiles: a sample week, water, food pairing, languages and the other features. Also the one number from outside the app, 57 of every 100 women in India aged 15 to 49 are anaemic (NFHS-5), with its source under it. |
| Practitioners | `ForPractitioners.tsx` | The doctor's side, with a sample health check: choosing a condition in `RiskBars` changes the figure, as on Patient analysis. |
| Where the advice comes from | `Landing.tsx` | The sources behind every number: the constitution model, Mifflin-St Jeor with ACOG, WHO and NAMS guidance, the meal rules and the health-check models. |
| Privacy | `Landing.tsx` | Who can see what. |
| Questions | `Landing.tsx` | Six FAQs as native `<details>`. |
| Footer | `SiteFooter.tsx` | The last way in, one long plait of the line, every section and both sign-ins. |

### The kolam

A kolam is drawn at the door each morning in rice flour: one line round every
dot. It stands for a day of five meals, on the public pages only. `KolamLine`
draws one to a `share`, the way `HeroFigure` fills a number: white over a
photograph (`tone="photo"`), berry on a card. A seed always gives the same
pattern, and `kolam.test.ts` checks each is a single closed line. On the auth
screens the share follows which fields are filled, never a password's length.

`KolamRibbon` (`src/components/ui/kolam-ribbon.tsx`) is the large one in the hero
and on the auth screens: a broad ribbon that passes over and under itself
(`overCrossings` picks which), on a canvas because every frame re-cuts the
weave. `share` fills it, `lit` gives one arm its colour, `pluck` sets it
swinging. Leave `cells` above 5 so it can swing without touching the edge.
`LivingKolam` is the thin line as thread, used in the footer. Both rest off
screen and hold still under reduced motion.

`SiteNav.tsx` is only words on the photograph over the hero, then turns solid and
marks the section on screen.

All copy lives in `src/components/landing/landingContent.ts`, so the page
itself is layout. Headings are Rethink Sans, like the app. There are no
screenshots to keep in step: the sample sections render the real components.
A number from outside the app must name its source (`ANAEMIA.source`), and
`Landing.test.tsx` checks the copy keeps to the house style.

**The page root uses `overflow-x-clip`, not `overflow-x-hidden`.** `hidden`
makes the root a scroll container, which breaks anything sticky inside it.

## Color

**The app is light unless you ask for dark.** There is a real theme control
(`src/lib/theme.ts`, wired into Settings), and it defaults to **light** rather
than to "system": every screen was designed and reviewed against the light
palette. Alongside the class, `applyTheme` sets
`document.documentElement.style.colorScheme`, and `index.html` carries
`<meta name="color-scheme" content="light">` for the moment before any
JavaScript runs, so native controls and Android's auto-darkening leave the page
alone. If the app ever looks dark unexpectedly, check the stored choice first
(`localStorage` key `prakriva:theme`).

**The number and the window.** Every page that has one reading that matters
opens on `PageHero` (`src/components/ui/page-hero.tsx`): one white card in two
halves. The left half holds a short context line, the title, the number (meals
eaten, risk score, parts filled in, visits today) cut out of a flower
photograph and filled to its share by `HeroFigure`
(`src/components/ui/hero-figure.tsx`, maths in `src/lib/heroFigure.ts`), one
plain sentence, and a breakdown along the bottom (`HeroStats`, `HeroTrack`, or
the day's meals in `DayMeals`). The right half is a window onto the same
photograph, holding the one thing to do next and its buttons. On a phone the
window comes first, under the title, and a breakdown the page repeats just below
is left out (`breakdownFromTablet`). The figure rises once when it appears and
again only when its share changes; with reduced motion it stays put. Padding is
the same everywhere: 20px on a phone, 28px from `sm`, 36px from `lg`.

Below the hero, structure is a bento of tiles in mixed sizes
(`src/components/ui/tile.tsx`). **Most are white.** One or two a page take a wash,
a tile colour let down with white (`.bg-wash-*`), and at most one is night. The
full pastels are kept for what is drawn on a tile: bars, marks and people. Let a
tile's shape come from what it holds: `DayDial` puts the day's meals on a
24-hour face, `WeekBoard` lays visits across seven days, `DayPath` winds the
day's reminders along one line, coloured as far as the clock has got, and
`Statement` says a reading as a sentence with the framing words quiet. A tile never
scrolls inside itself with a visible bar. Pages whose photo card is itself the tool (Food
pairing's plate, Community's chat, Consult's doctor) keep a full-bleed photo
panel (`PagePhoto`).

| Name | Hex | Token | Role |
|---|---|---|---|
| Mist | `#F4EFF5` | `--background` | the page |
| Night | `#2B1020` | `--foreground`, `--accent`, `--night` | text, the one dark tile, the active menu item |
| Berry | `#A52C5A` | `--primary` | what you can press |
| Rose | `#F7BFD2` | `--tile-rose` | meals and the plan |
| Marigold | `#FFCF73` | `--tile-marigold` | energy, or "needs a look" |
| Lilac | `#D3C4EF` | `--tile-lilac` | body and cycle |
| Leaf | `#C4D6A0` | `--tile-leaf` | care, people and good news |

A tile's colour says what kind of thing it holds, the same way everywhere.
Tile fills always carry night text (over 9:1 on every one, and more on a wash). Cards and popovers
are white.

**Marks on tiles.** Bars, rings and trend lines drawn on a coloured tile use the
`--mark-*` variables (`--mark-rose`, `--mark-marigold`, `--mark-lilac`,
`--mark-leaf`, `--mark-night`, `--mark-white`), a deeper shade of the tile they
sit on, plus `--mark-good` and `--mark-clash` for a reading in or out of range.
Use them as `hsl(var(--mark-leaf))` rather than writing a hex.

**Icons** are solid and all come from `src/components/ui/icons.tsx`; import them
from there. Things are from Solar Bold by 480 Design (CC BY 4.0) and small marks
such as arrows and ticks from Phosphor Bold (MIT). Keep the credit in that file.

**Dosha and status colours** stay distinct: vata is lilac, pitta marigold,
kapha leaf. Clinical red (`--destructive`) sits well away from berry, so a
high-risk badge can never be mistaken for decoration, and risk escalates in
intensity as well as hue, so the order survives greyscale. Every level also
says its label in words.

**Typography.** Rethink Sans for all app text, with Anek Devanagari for Hindi,
Marathi, Sanskrit and Nepali and system faces for the other scripts. The type
scale is named (`caption2` up to `title1` and the display sizes) in
`tailwind.config.ts`. The landing page uses the same face.

**Corners.** `rounded-3xl` (30px) for tiles and cards, `2xl` (24px) for
panels inside them, `full` for buttons, chips and avatars.

Native form controls (`input[type=range|checkbox|radio]`) paint a browser-default
blue that no class can reach; `src/index.css` sets `accent-color` globally.

`src/lib/__tests__/brandPalette.test.ts` fails the build if an off-brand
Tailwind colour family (blue, green, purple, amber and so on) or a hardcoded
chart hex reappears, if a chart colour leaves the brand family, or if adjacent
chart series or the risk scale stop being distinguishable. Chart colours come
from `src/lib/chartColors.ts`, since Recharts takes raw colour strings.

## Motion and illustration

The target is iOS: motion you notice as smoothness rather than as animation.
Nothing here is decoration you are meant to watch — it exists to make a change
of state legible, and then get out of the way.

### The motion scale

Every curve and every duration is a named token in `tailwind.config.ts`. There
are no inline `duration-[320ms]`-style values in the app, for two reasons: the
same handful of numbers were otherwise retyped across a dozen files, and
`tailwindcss-animate` teaches `duration-*` to set `animation-duration` as well
as `transition-duration`, which makes an *arbitrary* value ambiguous — Tailwind
resolves that ambiguity by emitting **no CSS at all**, so `duration-[320ms]`
silently does nothing. Named values are unambiguous and emit both.

**Curves.** One family, all decelerating, because a thing arriving under its own
momentum is what separates a native feel from a timer running down:

| Token | Curve | For |
| --- | --- | --- |
| `ease-ios` *(also the default)* | `cubic-bezier(0.22, 1, 0.36, 1)` | Almost everything: hovers, presses, colour, small moves. |
| `ease-ios-smooth` | `cubic-bezier(0.16, 1, 0.3, 1)` | Longer travel — sheets, drawers, page transitions, a bar filling. |
| `ease-ios-spring` | `cubic-bezier(0.32, 1.06, 0.36, 1)` | ~3% overshoot. Dialogs and the switch knob, nothing anchored to a screen edge. |
| `ease-ios-in` | `cubic-bezier(0.4, 0, 1, 1)` | Anything leaving — it should accelerate away, not decelerate into nothing. |
| `ease-ios-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | State that toggles symmetrically both ways. |

`ease-ios` is also `transitionTimingFunction.DEFAULT`, so the ~110 places that
write a bare `transition-colors` with no `ease-*` beside it pick up the app's
curve instead of Tailwind's stock one. That single line is most of why the app
now moves consistently.

**Durations.** Travel and size pick the duration — a 2px hover lift at 300ms is
syrup, a full-height sheet at 150ms is a jump cut:

| Token | Time | For |
| --- | --- | --- |
| `duration-press` | 110ms | Press feedback. Must land inside the tap's own frame budget. |
| `duration-quick` | 180ms | Hover tints, icon nudges, small state flips. |
| *(default)* | 200ms | A bare `transition-colors`. |
| `duration-base` | 260ms | Cards, dropdowns, popovers, chips. |
| `duration-exit` | 220ms | Something closing — always shorter than its entrance. |
| `duration-collapse` | 240ms | An accordion or collapsible folding away. |
| `duration-fold` | 280ms | The sidebar's width. |
| `duration-settle` | 320ms | A dialog or toast settling into place. |
| `duration-panel` | 380ms | Sheets, drawers, the chat panel, route changes. |
| `duration-sweep` | 420ms | A bar filling, a photo zooming — motion that *is* the content. |

**Two asymmetries are deliberate**, and they are what make the interface feel
physical rather than animated:

- a press goes *down* in 110ms and comes *back* over 180–260ms, which reads as
  weight;
- everything **enters slower than it leaves** — nobody waits on something they
  have already dismissed.

### Shared motion utilities

Three classes in `src/index.css`, for the cases a Tailwind variant handles
badly:

- `.press` / `.press-sm` — press feedback on anything tappable (2.5% and 8%
  respectively; the smaller class is for icon-sized targets, where 2.5% is
  invisible). They carry the transition too, so an element using them should
  not also set a `transition-*` utility.
- `.interactive` — a 1px lift on hover and a settle on press, for tiles and
  rows that behave like buttons without looking like them.
- `.card-hover` — the 3px card lift, with a press that goes *below* resting
  rather than to a shallower hover: an element that only ever rises under a
  click never feels pushed.

Where hover and press both change **scale**, use the plain `hover:` variant
rather than an arbitrary `[@media(hover:hover)]:hover:` one. Both write the
same Tailwind transform variable, so the winner is decided by stylesheet order
— Tailwind emits `active:` after `hover:`, but arbitrary variants land after
both. `hover:` and `active:` changing *different* transform properties (a
translate and a scale, as on `Button`) compose safely in any order.

### Floating surfaces

Menus, popovers, selects, tooltips, hover cards, context menus and menubars are
all positioned by the same duplicated `useFloatingPosition` hook, which mounts
the surface hidden, asks floating-ui where it goes, and only then reveals it.
`src/lib/motion.ts` is the shared half of the entrance that follows:

- `floatingSurfaceMotion(placement, styles)` returns the entrance classes, and
  returns nothing while the surface is still hidden — so the keyframes play
  from their first frame rather than partly behind `visibility: hidden`;
- `surfaceOrigin(placement)` picks the `origin-*` class, so a surface grows out
  of the edge nearest its trigger instead of out of its own middle. Direction
  is carried entirely by the transform origin, which is why one `surface-in`
  keyframe serves all four sides.

### Page transitions

`PatientLayout` and `DoctorLayout` key `<main>` on `useLocation().pathname` and
give it `animate-page-in` — a 6px rise and a fade over 380ms. `<main>` itself
is keyed rather than a wrapper around `<Outlet />`, because a wrapper would sit
between `<main>` and the pages that size themselves against it.

### Primitives

Animation is defined once, in `tailwind.config.ts` (`rise-in`, `fade-in`,
`surface-in`, `page-in`, `draw-stroke`, `breathe`), and reached through these
rather than hand-rolled per component:

- `<Reveal index={n}>` (`src/components/ui/reveal.tsx`) fades content up on
  mount, 70ms apart. Long lists should cap `index` — a 40-row table where row
  39 waits three seconds is worse than no animation.
- `useReducedMotion()` (`src/hooks/useReducedMotion.ts`) reports the OS
  setting and re-renders when it changes. The CSS guard below covers anything a
  stylesheet drives; reach for the hook when motion comes from JS instead — a
  scroll-linked transform keeps moving because the scroll position keeps
  changing, not because a transition is running, so it needs a still version of
  the component rather than a shorter duration.
- `useCountUp(value)` (`src/hooks/useCountUp.ts`) counts a figure up when it
  changes. It **always lands on the exact value**, only animates *upward*, and
  never renders `NaN`/`Infinity` — these are calories and adherence scores, and
  an animated number is an easy place to show a patient something untrue.
  Pair it with `tabular-nums` or the layout jitters as it settles.

**Illustrations** (`src/components/illustrations/LineArt.tsx`) are inline SVG
line art on a shared 64×64 viewBox, one stroke weight, `currentColor`, no
fills — so they stay lighter than the solid icons and
follow whatever `text-*` colour the surface sets. Every stroke carries
`pathLength={1}`, which normalises path length so a single keyframe
(dashoffset 1 → 0) draws any path and strokes can be staggered by index
without measuring anything in JS.

They are deliberately abstract — a contour, no faces, no skin tone. A patient
looking at a pregnancy illustration should see a pictogram of her situation,
not a character who doesn't look like her.

**All of it is switched off under `prefers-reduced-motion`**, by a blanket
guard in `src/index.css` that collapses every animation and transition — plus
their delays, and smooth scrolling, and the dialog backdrop's fade — to
0.01ms. Motion in this app is always decoration — nothing is communicated by
movement alone — and migraine and pregnancy both raise motion sensitivity, so
honouring the OS setting is a requirement here rather than a nicety. Playwright
can verify both paths with `reducedMotion: 'reduce' | 'no-preference'`.

### Phones first

Prakriva is mostly used on a phone, so check a change at 390px before a laptop,
and at 320px for anything that could be cut off.

- `.swipe` (`src/index.css`) turns a run of cards into one row to swipe below
  640px, with the next card showing at the edge. Inside a tile, set `--edge` to
  the tile's padding.
- `PageHeader` takes `oneAction` when its only action is one short button, which
  then stays beside the title.
- Today puts the day's meals straight after the hero, all shut, because the hero
  already has the next one open. "Avoid for now" is never folded away: it is
  safety advice.
- The auth pages lay the form over the photograph as a sheet. The landing page's
  sections are behind the menu button below 1280px.
- Past 1920px the root font size grows with the screen, so a large monitor gets a
  larger page rather than wide empty sides.

## Caching

Long-running work no longer disappears on a page refresh:

- `src/lib/localCache.ts` is a small namespaced, TTL-aware localStorage wrapper;
  `src/hooks/usePersistentState.ts` is `useState` mirrored into it.
- What is cached: the Plan builder's meal-plan board (generated, hand-built,
  or both), its form fields and selected patient, the food palette
  (`FoodContext.selectedFoods`), the food database JSON, the patient selected
  in the Diet Chart viewer and the Food Explorer pantry panel, and each
  patient's pantry list.
- The Lifestyle Tracker uses the same wrapper but with no TTL
  (`CACHE_KEYS.lifestyleLogs` + the patient id): its logs are the patient's own
  history rather than in-progress work, so a streak must not expire on its own.
  See "Lifestyle Tracker" above. The PCOD/PCOS cycle and weight logs
  (`CACHE_KEYS.cycleLogs`, `missedCycleMonths`, `weightLogs`) follow the same
  rule for the same reason.
- The skin tracker is the one exception: photos cannot go in localStorage
  without blowing the ~5 MB quota and evicting the cycle history stored beside
  them, so it reads and writes Supabase directly. See "Care tracks" above.
- Server reads go through React Query, whose app-wide defaults live in
  `src/App.tsx` (`staleTime` 5 min, `gcTime` 30 min, no refetch on window
  focus), so switching pages serves from cache instead of refetching.

### What gets downloaded

- Every page is its own file (`pages` in `src/App.tsx`), fetched when it is first
  opened. The menus stay in place while a page arrives. Three seconds into a
  portal the rest of its pages are fetched, unless the phone is saving data. Add
  a new page to `pages`, not as an ordinary import.
- `FoodProvider` wraps the doctor portal only. It fetches the 2.9 MB
  `foodDatabase.json`, which nobody else needs.
- A tab left open across a release reloads once if a page file has gone
  (`vite:preloadError` in `src/main.tsx`).
- `vercel.json` lets browsers keep photos and logos for a week. Give a replaced
  photo a new file name if it must show at once. Vercel refuses the whole
  deployment if a header rule has the wrong shape, so a test checks the file.

### Page loads (why tabs no longer flash a spinner)

Pages used to load themselves in a `useEffect` with their own `isLoading`
starting at `true`. React Router unmounts the page you leave, so the fresh
mount knew nothing about what the previous one had fetched: **every** tab
switch — not just the first visit — put a full-page spinner over data that had
been on screen a second earlier, and refetched all of it.

Two hooks fix that for good, and both are the pattern to follow for any new
page:

- `src/hooks/useCachedPageData.ts` wraps `useQuery` for a page's whole
  snapshot. The query cache lives at the app root and outlives the unmount, so
  a return visit renders the previous answer in its first frame and
  revalidates underneath. It hands back `isFirstLoad` — true only when there is
  genuinely nothing to show — which is the *only* state a page should block
  on. A query still waiting on `enabled` counts as loading, because rendering
  the page empty for that beat is the same flicker. `refreshMs` keeps the
  polling that the doctor's request queue and patient list rely on.
  Unit tested in `src/hooks/__tests__/useCachedPageData.test.tsx`, including
  that a second mount neither spins nor re-fetches.
- `src/hooks/useAuthUserId.ts` is one cached answer for "who is signed in".
  Eleven call sites each ran their own `supabase.auth.getUser()` — a round trip
  to the auth server that every page waited on before its first query could
  even start. `useDoctorPatients` owns the same cache key, so they share it.

The cache outlives sign-out, so `AppContext` empties it and sets the new id
whenever the signed-in account changes. Without that, the next account to sign
in on the same tab loads its pages with the previous person's id. Tested in
`src/context/__tests__/accountSwitch.test.tsx`.

Converted so far: the patient's Dashboard, Health Check, Tracker, Community and
Profile, and the doctor's Patients, Consultation Requests and Patient Analysis.
Page tests render through `src/test/renderPage.tsx`, which supplies a **fresh**
query client per test so one test's cache cannot satisfy the next test's query.

Two rules keep the cache honest where a page also owns editable state: seed
local state from the snapshot **once** (a background refresh must never
overwrite half-typed input), and after a write, re-read the snapshot rather
than patching a second copy of it.

## Environment variables

Copy `.env.example` to `.env` (frontend, repo root) and `backend/.env.example`
to `backend/.env` (backend), then fill in real values. Both `.env` files are
gitignored and must stay that way — only the `.env.example` templates are
committed.

| Variable | Where | Required | Notes |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Frontend | Yes | Supabase project URL. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`) | Frontend | Yes | Supabase anon/publishable key. Safe to expose — protected by RLS. |
| `VITE_API_URL` | Frontend | No | Base URL of the Flask backend, used by the recipe builder, disease detection screening, and the translation fallback (`POST /translate`). Defaults to `http://localhost:8000`. |
| `SUPABASE_URL` | Backend | Yes | Falls back to `VITE_SUPABASE_URL` if unset. |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend | Yes | Falls back to `VITE_SUPABASE_ANON_KEY` if unset, but that runs backend Supabase calls as the anon role (subject to RLS) instead of the privileged service role — set this explicitly for full backend access. **Never expose to the browser.** |
| `GEMINI_API_KEY` | Backend | No | Powers diet chart generation, the written analysis on Patient Analysis, the assistant on both sides (Ask Prakriva for patients and in clinical mode for doctors), lab-report extraction and the skin tracker's photo read. **Backend-only — never give it a `VITE_` prefix**, that compiles the key into the browser bundle. Unset disables those features cleanly; diet charts fall back to the FoodOScope recipe path. May also hold a comma-separated list of keys. |
| `GEMINI_API_KEY1` … `GEMINI_API_KEY10` | Backend | No | Extra keys (e.g. from a second/third Google AI Studio project). The backend rotates to the next one whenever the active key is rate-limited, over quota, or rejected — see "Gemini key rotation" under Disease detection. |
| `GEMINI_MODEL` | Backend | No | Pins one model ID. Leave unset: the backend then asks the API which models the key can actually call and uses the best flash model available, so a retired model ID cannot take the AI features down — see "Gemini model retirement". |
| `GEMINI_MAX_TOKENS` | Backend | No | Output budget per call, defaults to `2048`. Current models spend part of it reasoning before they answer, so a small budget can return an empty reply. |
| `GEMINI_TIMEOUT_SECONDS` | Backend | No | Defaults to `45`. Diet chart generation overrides this with its own longer timeout. |
| `GROQ_API_KEY` | Backend | No | Fallback LLM for chatbots and text generation when Gemini is exhausted. Groq's free tier gives 30 req/min and 14.4K req/day on Llama 3.3 70B. **Backend-only — never give it a `VITE_` prefix.** May hold a comma-separated list. |
| `GROQ_API_KEY1` … `GROQ_API_KEY10` | Backend | No | Extra Groq keys, same rotation pattern as Gemini spares. |
| `GROQ_MODEL` | Backend | No | Defaults to `llama-3.3-70b-versatile`. |
| `GROQ_TIMEOUT_SECONDS` | Backend | No | Defaults to `45`. |
| `LLM_TEXT_PRIMARY` | Backend | No | Which provider answers chat-style text first: `groq` (default) or `gemini`; the other is the fallback. See "Groq first for chat". |
| `LLM_JSON_PRIMARY` | Backend | No | Which provider writes each day of an AI diet chart first: `groq` (default, ~5 s a day) or `gemini` (~35–60 s a day on the free tier); the other backs it up within the same 60 s. See "Groq writes each day". |
| `CHAT_DEADLINE_SECONDS` | Backend | No | Defaults to `40`. Total time one chat reply may take across both providers, kept under the frontend's 50 s wait so a reply or a clear error always arrives. |
| `OPENAI_API_KEY` | Backend | No | Only needed for OpenAI-backed features; the app boots fine without it. |
| `FLASK_ENV` | Backend | Recommended | Set to `production` on deployed environments to disable Flask debug/test routes. Defaults to `development`. |
| `RATE_LIMIT_PER_MINUTE` | Backend | No | Per-caller ceiling for the routes that opt into a per-minute limit, defaults to `30`. |
| `RATE_LIMIT_PER_HOUR` | Backend | No | Per-caller default limit applied to every route that does not set its own, defaults to `500`. Counted per client IP — see "Rate limiting behind Render's proxy". `/health` is exempt so the platform's health probe can never be throttled. |
| `RATELIMIT_STORAGE_URI` | Backend | No | Where flask-limiter keeps its request counters. Defaults to `memory://` (in-process), which is correct while the API runs as a single worker — the case on Render's free plan. Point it at a shared Redis instance (`redis://…`) before scaling past one worker, otherwise each process enforces its own separate copy of the limit. `REDIS_URL` is used as a fallback, so an attached Render Key Value instance works with no extra config. |

### Credentials previously committed to this repo

`backend/.env` and `backend/firebase_key.json` were tracked in git and are now
removed (the Firebase key outright — nothing has used Firebase since the move
to Supabase). Removing them from the working tree does **not** scrub them from
git history, so treat every secret they held as public and rotate it:

- the `OPENAI_API_KEY` in `backend/.env`,
- the `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env`,
- the Firebase service-account key in `backend/firebase_key.json` — revoke the
  service account in Google Cloud IAM rather than reissuing it.

## FoodOScope API key rotation

Recipe data comes from the FoodOScope (RecipeDB) API, called directly from the
browser by `src/services/foodoscopeApi.ts`. That service accepts **multiple
keys** and rotates between them so a single exhausted or throttled key doesn't
take the recipe features down.

**Keys go in Supabase — nowhere else.** Insert one row per key into
`public.foodoscope_api_keys`:

| Column | |
|---|---|
| `api_key` | the key itself — the only field you have to fill in |
| `label` | optional note, e.g. "backup 2" |
| `is_active` | defaults to `true`; set `false` to retire a key without deleting it |
| `priority` | defaults to `100`; lower is tried first |

The frontend loads the table on first use and re-checks every 5 minutes, so a
key added there **takes effect without a redeploy**. The table is readable by
signed-in users only, which is all that's needed — every screen that calls
FoodOScope sits behind `ProtectedRoute`. There is no write policy, so keys can
only be added from the Supabase dashboard or the service role, never from the
browser. No environment variable configures these keys.

`src/services/foodoscopeApi.ts` also holds a single `EMERGENCY_KEY` constant.
That is **not** a place to add keys — it is the last resort that keeps recipes
loading if Supabase is unreachable, and real keys from the table replace it as
soon as they load.

How rotation behaves:

- The key that last succeeded is tried first, so healthy traffic stays on one
  key instead of cycling.
- On `401`/`402`/`403` (invalid, exhausted, or suspended key), `429` (rate
  limited), or any `5xx`, the request is retried on the next key.
- **An exhausted key arrives as `400`, not `402`.** FoodOScope answers a key
  that has run out of credits with `400 {"error":"Not enough tokens"}`, and
  checks credits before it reads the request. A `400` with that message is
  therefore treated as the key failure it is (cooled down like a `402`) and
  the next key is tried. Before this was handled, the first exhausted key in
  the table ended every request, so keys added after it were never reached.
- A failed key is put in cooldown — 60s after a `429`, 15 min after an auth
  failure, 30s after a server or network error — and skipped while a healthy
  key is available. If every key is cooling down, they're still tried rather
  than failing outright.
- Any other `4xx` (a genuine bad request, `404`) throws immediately, since
  another key would return the same thing.
- When all keys fail, the last error is thrown as a `FoodoscopeApiError`
  carrying the HTTP `status` and, for a `400`, FoodOScope's own reason (e.g.
  `API error: 400 Not enough tokens`). `getKeyPoolStatus()` from the same
  module returns a redacted snapshot of each key's state for debugging.

**At most 10 results per request.** FoodOScope answers a `limit` above 10
with `400 Limit cannot be greater than 10` instead of a shorter page, so
`apiFetch` caps the `limit` parameter of every request at
`FOODOSCOPE_MAX_LIMIT` (10), touching nothing else in the URL. Call sites may
still ask for more; they get pages of 10, and paging stays consistent because
screens page by the API's own pagination totals. The ingredient catalogue
therefore takes up to 50 ingredients per flavor category (5 pages) rather than
500.

**Reply shapes.** Every endpoint the app uses answers in one shape, recorded
from the live API in November 2026:

```
{ success, message, data, meta: { page, limit, total, totalPages } }
```

`data` is the list, or the single record — `/search-recipe/{id}` nests
`{ recipe, ingredients, instructions }` inside it, and `/instructions/{id}`
nests `{ recipe_id, steps }`. FoodOScope's published spec still shows an older
`{ payload: { data, pagination } }`, and earlier live replies put lists and
page counts at the top level under several names; each reshuffle broke a
different screen. The readers in `foodoscopeApi.ts` therefore go through
`pageOf` / `listOf` / `recordOf`, which accept all of these, and return page
counts as a `PageInfo` that carries every name the screens read
(`total`/`totalCount`/`totalResults`/`totalRecipes`, `totalPages`/`pages`,
`currentPage`/`page`). A reply they cannot read fails with
`Unexpected FoodOScope reply for …: no list in it (found: …)`, naming the
fields it did contain. The cuisine endpoint takes `limit` (it rejects the old
`page_size`), and `/recipes/range` accepts only `total_time`, `prep_time` or
`cook_time` as its `field`.

**Nutrients differ per list.** Browse and `/search-recipe` carry all four values
(`Calories`, `Protein (g)`, `Total lipid (fat) (g)`, `Carbohydrate, by
difference (g)`); `/category` names them `Protein`, `Fat`, `Carbohydrate`; the
diet lists carry protein only; title search, cuisine and the ingredient search
carry calories alone. Food Explorer reads them through `src/lib/recipeMacros.ts`
and, when a card's recipe lacks them, fetches its full record before adding it
to the selection. Cards, the details view and the selection all show values
**per serving**, scaled with `perServingMacros` so they match the calories
(FoodOScope's own macros are for the whole dish); a list that left some out
shows "—" until Details loads the full record. Recipes already saved in a doctor's selection with whole-dish
or missing macros are corrected once by `FoodContext` — scaled in place, or
filled from the full record — wherever the selection is shown, including the
Plan builder's food search.

**If FoodOScope changes shape again**, re-record one reply per endpoint into
`src/services/__tests__/fixtures/foodoscope/` (trimmed to structure; they hold
recipe data only) and run `foodoscopeLiveReplies.test.ts` — it calls every
reader on those replies and shows which ones need to follow.

**Retire exhausted keys.** Rotation gets past them, but every page load still
spends one request on each exhausted key that sorts ahead of a working one
(the browser console shows those as `400`s). Set `is_active = false` on keys
that are out of credits, or give the new ones a lower `priority`.

These keys are **not secrets** — a row readable by signed-in users is readable
by every signed-in user, and the keys reach the browser either way. FoodOScope
keys are per-app quota tokens, which is why this is fine; genuine secrets still
belong in `backend/.env`. If a key must stay private, proxy the calls through
the Flask backend instead.

`public/mealCompatibility.html` is a standalone static page with no bundler and
no Supabase client, so it cannot read the table itself. When it runs embedded in
the patient **Food Compatibility** page it borrows the app's pool over a
`postMessage` bridge instead: the iframe posts
`{ type: "foodoscope-request", id, path }`, `FoodCompatibility.tsx` calls
`fetchFoodoscopePath()` with the rotating keys and posts the JSON back as
`{ type: "foodoscope-response", id, ok, data | status }` — so the page gets the
same rotation, including moving past an exhausted key. The host only answers
its own same-origin iframe, and only for `/recipe-bytitle/…` and
`/search-recipe/…`. Opened directly at `/mealCompatibility.html` — or if the
host doesn't answer — the page falls back to its own hardcoded `API_TOKENS`
array, which is a stale last resort rather than the intended path (food search
there breaks once that key expires).

## Deployment

### Frontend (Vercel)

The frontend deploys as its own Vercel project: Root Directory = repo root,
Framework Preset = Vite. Set the frontend environment variables above in that
project's settings, then redeploy. Point `VITE_API_URL` at the deployed backend
URL (see below) so the disease-detection screening reaches the Flask API.

### Backend (Render)

The Flask backend — including the maternal disease-detection models — deploys to
Render from the committed blueprint at `render.yaml`. In Render, choose **New +
→ Blueprint** and select this repo; it builds `backend/requirements.txt`
(installing XGBoost and the other backend deps) and starts the app with
`python run.py` (Waitress), health-checked at `/health`. Render injects `PORT`
automatically; `config.py` reads it.

Set two secrets in the Render dashboard (they are `sync: false` in the
blueprint, so they are never committed): `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY`, both from your free Supabase project (Project
Settings → API). `OPENAI_API_KEY` is **optional** — the disease-detection models
and the rest of the API boot without it, so the backend deploys for free; only
the LLM meal-planning / dosha-chat features need a key, which you can add later
in the dashboard. Once the service is live, copy its URL into the frontend's
`VITE_API_URL`.

The model artifacts in `backend/disease_detection/ml/*.json` are committed, so no
training step runs on deploy; the service loads them at startup and falls back to
the rule-based baseline if they are missing.

**Reading the deploy log.** `run.py` logs to stdout in every environment, which
is the only stream Render captures — the container's `logs/app.log` is discarded
on each redeploy, and file logging is skipped entirely if the directory is not
writable. Expect `Running 'python run.py'` to be followed by the startup lines
(environment validation, dataset counts, database health) before the port opens.
Render prints `No open ports detected, continuing to scan...` while the service
loads its datasets and models; that is normal on the free plan and resolves once
Waitress binds — the deploy has only failed if the scan never succeeds.

Every log line carries a request ID. When a caller sends `X-Request-ID` that
value is used; otherwise one is generated per request. It used to fall back to
the literal string `unknown`, which made a healthy deployment read as
`Request unknown: GET /health` over and over — alarming to look at, and useless
for telling concurrent requests apart.

#### Free-plan cold starts

Render's free plan stops the instance after about fifteen minutes of inactivity
and boots it again on the next request, which it warns "can delay requests by 50
seconds or more". This backend is at the slow end of that range: it loads the
dosha pickle and the XGBoost screening models at import. The first request after
an idle period is therefore *slow*, not broken — the log shows
`Received signal 15, initiating graceful shutdown` when the instance is put to
sleep, and a fresh startup sequence when it wakes.

The frontend handles this rather than guessing (`src/services/analysisService.ts`):

- Each call still has its own timeout. When one fails, `wakeBackend()` polls
  `/health` (cheap, and exempt from the rate limiter) for up to 90 seconds, and
  the original request is retried once as soon as the instance answers.
- A backend that is genuinely down never answers the poll, so it is still
  reported as unreachable — the wake is what tells the two apart.
- Concurrent callers share one wake, so a page that fires three analysis calls
  at once wakes the instance once rather than three times.
- `isAnalysisEnabled()` waits through a cold start too. It used to read a
  five-second timeout as "not enabled" and hide the AI panels for the rest of
  the session, so a waking backend looked like a missing feature.

Before this, a cold start surfaced as
*"Could not reach the backend … (signal is aborted without reason)"* — the
`AbortError` message, which names neither the cause nor anything a user could
do about it. Covered by `src/services/__tests__/analysisService.test.ts`.

To avoid cold starts entirely, either upgrade off the free plan or keep the
instance warm with an external uptime pinger against `/health`.

#### Rate limiting behind Render's proxy

Two things about flask-limiter only matter once the app is behind a proxy, and
both of them caused Render to report a healthy service as failed:

- **`/health` is exempt from rate limiting.** Render polls the health check
  every few seconds, which is over 700 requests an hour against a
  `RATE_LIMIT_PER_HOUR` default of 500. The probe used to fall under that
  default and start answering 429 partway through each hour; Render reads any
  non-2xx as the instance being unavailable, so it emailed
  *"HTTP health check failed with status code 429"* and restarted an instance
  that was fine. A liveness probe must never be throttled — leave the
  `@app.limiter.exempt` on `health_check()` in place.
- **The app trusts one proxy hop** (`ProxyFix` in `create_app()`). Render
  terminates TLS at its own proxy and forwards the request on, so
  `request.remote_addr` is the proxy's address rather than the caller's.
  flask-limiter keys off that value, so without `ProxyFix` every visitor and
  the health probe share a *single* bucket and one busy user rate-limits
  everybody. Exactly one hop is trusted: the proxy in front sets
  `X-Forwarded-For`, and trusting more hops would let a caller spoof its own
  address and hand itself a fresh quota.

`backend/tests/test_app.py` covers both — one test polls `/health` past the
hourly limit and asserts it is never refused, the other asserts normal routes
are still limited.

### Backend (Vercel, alternative)

The backend is **not** combined into the same Vercel project as the
frontend. This was tried (routing backend paths to a Python function under
`/api` alongside the Vite frontend) and hit a platform-level wall: that build
path ignores both of Vercel's documented ways to pin the Python version
(`.python-version` and `pyproject.toml`'s `requires-python`), and numpy has no
prebuilt wheel at all for the Python version Vercel defaults to there, so the
build fails trying to compile numpy/pandas from source. The backend-only
build path (Root Directory = `backend/`, Flask framework preset) does not
have this problem and is known to work — deploy the backend as a separate
Vercel project using that layout if you prefer Vercel over Render. Either way,
the frontend's disease-detection screening calls the backend in production, so
`VITE_API_URL` must point at whichever backend deployment you use.
