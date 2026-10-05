# laurenagent repository assessment

Assessment date: 2026-10-04  
Assessment scope: repository state only; no production code, business behavior, authentication, authorization, schema, dependency, or deployment changes were made.

## Executive finding

This repository is a client-heavy vehicle-booking application built with Next.js App Router and Firebase. The UI, role detection, booking workflow, validation, and most business operations execute in the browser. The browser subscribes directly to Firestore and writes directly to business collections. A separate Firebase Functions package handles push notifications, one privileged settings write, driver UID lookup, and scheduled cancellation.

The application compiles and the standalone TypeScript checks pass. It does not currently have a working root lint command, automated tests, repository CI, enforceable role/branch authorization for its core collections, or server-side enforcement of booking invariants. The present Firestore rules permit public reads of business data and permit any signed-in user to create, update, or delete nearly every business document. Those are release-blocking security/control gaps for an AI-native engineering operating system.

Repository identity is inconsistent: the requested project name is `laurenagent`, the root npm package is `nextn`, and the product documentation calls it `Vehicle Booking`. No name was changed during this assessment.

## A. Repository summary

### Confirmed from the repository

- Single repository with two npm projects:
  - Root Next.js application (`package.json`, `package-lock.json`).
  - Firebase Functions application (`functions/package.json`, `functions/package-lock.json`).
- Product: fleet/vehicle booking, approval, trip execution, fleet administration, reporting, and web push notifications.
- Routing: Next.js App Router under `src/app`; no Pages Router directory exists.
- Application routes: `/welcome`, `/home`, `/activity`, `/trip-management`, `/dashboard`, and `/admin`; `/` is redirected by middleware.
- All product routes built as static pages in the observed production build. Middleware is the only Next.js request-time surface reported by the build.
- No `src/app/api` routes or route handlers were found.
- A server-only Genkit reverse-geocoding flow exists, but no code imports or invokes it outside `src/ai/dev.ts`.
- Firebase project alias in `.firebaserc`: `vehicle-booking-defa7`.
- Existing documentation is limited to `README.md` and `docs/blueprint.md`.
- The only pre-existing worktree change at assessment start was `.env.example`; it was preserved.

### Important shape of the codebase

- `src/context/app-context.tsx` is the central application/service layer. It owns authentication state, role derivation, all real-time subscriptions, branch filtering, derived vehicle/driver state, and nearly all mutations.
- `src/lib/firestore.ts` is a thin client-side data-access module over the Firebase Web SDK.
- `src/app/(app)/admin/page.tsx`, `src/components/booking-form.tsx`, and the dashboard/trip components contain substantial workflow and presentation logic.
- `functions/src/index.ts` contains all deployed backend code in one file.
- There is no domain package, repository interface layer, server-side application layer, or shared schema layer. This is a description of the current implementation, not a proposed architecture.

## B. Technology stack

Versions below are confirmed from manifests and lockfiles.

| Area | Current implementation |
| --- | --- |
| Framework | Next.js `16.1.6`, App Router, Turbopack development/build commands |
| UI runtime | React `19.2.4`, React DOM `19.2.4` |
| Language | TypeScript `5.9.3` root; resolved TypeScript `5.9.2` in Functions |
| Root TS posture | `strict: true`, `noEmit: true`, `moduleResolution: bundler`, `allowJs: true`, `skipLibCheck: true`, `@/*` alias; Functions excluded |
| Functions TS posture | `strict: true`, `noImplicitReturns`, `noUnusedLocals`, NodeNext modules, ES2017 target |
| Package manager | npm; lockfile version 3 in both packages; `.npmrc` enables `legacy-peer-deps=true` |
| Styling/components | Tailwind CSS `3.4.17`, shadcn-style local components, Radix UI, Lucide icons |
| Forms/validation | React Hook Form `7.62.0`, Zod `3.25.76`, `@hookform/resolvers` `4.1.3` |
| Backend/data | Firebase Web SDK `12.19.0`, Firestore, Firebase Authentication, Firebase callable/trigger/scheduled Functions |
| Functions | `firebase-functions` `6.4.0`, `firebase-admin` `12.7.0`; package requires Node 22 |
| Authentication | Firebase Auth Google popup sign-in |
| Notifications | Firebase Cloud Messaging, service worker, Firestore token registrations |
| State | React Context plus component-local React state; Firestore `onSnapshot` subscriptions |
| Dates/calculations | `date-fns` `3.6.0`; local interval overlap and Haversine distance calculations |
| Reporting | Recharts `2.15.4`, XLSX `0.18.5`; jsPDF dependencies are installed but no source usage was found |
| AI code | Genkit/Google AI resolved at `1.17.0`; one unreferenced Gemini 2.0 Flash reverse-geocode flow |
| Hosting config | Firebase App Hosting configuration with `maxInstances: 1`; Firebase Functions deployment configuration |

### Environment variables

Confirmed referenced keys:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_VAPID_KEY`
- `GCLOUD_PROJECT` in Firebase Functions

`.env.example` contains the seven public client keys with empty values. `.env.local` is ignored by Git and was present during verification. Values were not copied into this report. The FCM service worker separately contains a hard-coded Firebase Web configuration and imports Firebase compat scripts from Google CDN version `11.9.1`, while the application package uses Firebase `12.19.0`. Firebase Web configuration values are client identifiers, not server credentials, but the duplication creates configuration-drift risk.

No repository reference to a Google AI API-key variable was found even though the dormant Genkit flow configures the Google AI plugin.

## C. Current architecture map

### Actual dependency flow

```text
Next.js App Router pages (mostly client components)
  -> feature/UI components
  -> AppProvider / React Context
       -> client-side workflow and derived-state logic
       -> src/lib/firestore.ts
       -> Firebase Web SDK
            -> Firestore
            -> Firebase Auth
            -> callable Firebase Functions
            -> Firebase Cloud Messaging

Firestore writes
  -> Firebase Functions triggers
       -> Admin SDK / Firestore
       -> FCM

Cloud Scheduler
  -> scheduled Firebase Function
       -> Firestore batch updates
```

### UI and rendering

- `src/app/layout.tsx` is the root server component and installs the client `RootProvider`.
- `src/app/(app)/layout.tsx` is a client layout with an authentication guard, sidebar/mobile navigation, notification listener, and push setup.
- `/dashboard` is a small server wrapper around a client dashboard; the other substantive pages are client components.
- Navigation visibility is calculated from browser-derived roles. `/admin`, `/dashboard`, and `/trip-management` do not contain route-level role enforcement.

### Application/workflow layer

`AppProvider` performs all of the following:

- Observes Firebase Auth state and creates a browser cookie named `__session` with the literal value `1`.
- Subscribes to complete Firestore collections for vehicles, drivers, bookings, attendees, approvers, and reporters before authentication/role resolution.
- Derives roles by matching the signed-in user's email to Firestore role/master-data documents.
- Chooses one branch using role precedence: approver, attendee, driver, reporter, then `HQ` fallback.
- Filters already-downloaded data by branch for display.
- Derives booking buckets and computed vehicle/driver statuses.
- Executes CRUD, booking transitions, driver assignment, overlap checks, mileage/location capture, feedback, and settings/announcement writes.

### Data access

- Most reads and writes use the browser Firebase SDK directly.
- `src/lib/firestore.ts` is concrete Firestore access, not an abstract repository boundary.
- Reads deserialize Firestore data with TypeScript assertions; there is no runtime schema validation on reads.
- Writes clean `undefined` values but otherwise accept client-produced shapes.
- No transaction or atomic invariant check protects vehicle/driver scheduling.

### Backend functions

Confirmed Functions:

1. `onbookingcreated`: sends a push notification to drivers in selected statuses.
2. `onbookingupdated`: sends the requester a push notification when status changes to `Approved`.
3. `ondrivercreated`: looks up a Firebase Auth user by driver email and adds its UID when no UID is already present.
4. `updateHomeHeader`: callable function requiring authentication, active approver lookup, and title/subtitle validation.
5. `autoCancelExpiredBookingRequests`: runs daily at 05:00 Asia/Vientiane and cancels stale `Requesting` bookings in batches.

### Architecture inconsistencies

- Product authorization is represented in navigation and client filtering, but not enforced for core collection writes.
- `updateHomeHeader` has a server authorization boundary; announcement and all master-data writes do not.
- Branch isolation is applied after all data is downloaded and is not encoded in Firestore rules.
- UI, application workflow, authorization decisions, and persistence orchestration are concentrated in one React context.
- Some status is persisted (`Vehicle.status`, `Driver.status`, `Booking.status`) and some is derived into the same conceptual fields, creating multiple meanings for “status.”
- The vehicle form schema accepts `Ongoing`, `Approved`, and `Requesting`, while the `Vehicle` type restricts persisted vehicle status to `Available | Maintenance` and booking state is separately derived.
- The FCM worker and application initialize Firebase from separate configuration sources and different SDK versions.
- Genkit dependencies and a server flow exist but are disconnected from the application.

## D. Domain/business concepts

### Confirmed from code

#### Entities and storage

| Concept | Confirmed fields/behavior | Firestore location |
| --- | --- | --- |
| Vehicle | Identity, type, seats, plate, image, base status, maintenance date, last kilometers, branch | `vehicles` |
| Booking | Vehicle/user identity, date/time interval, destinations, purpose, attendees, driver, status, mileage, coordinates, feedback, extension reason, cancellation metadata, branch, transfer history | `bookings` |
| Driver | UID, contact data, image, operational status, branch, optional token fallback | `drivers` |
| Attendee | Contact/department, active state, image, branch | `attendees` |
| Approver | Contact data, active state, branch | `approvers` |
| Reporter | Contact data, active state, branch | `reporters` |
| Announcement | Title, description, image URLs, enabled flag | `announcements/special` |
| Home header | Title/subtitle plus backend audit fields | `settings/homeHeader` |
| Push registration | Legacy token and per-device token/platform/user-agent records | `fcmTokens/{uid}` and `devices` subcollection |

#### Booking workflow and transitions

Confirmed transition writers are:

```text
new request -> Requesting
Requesting -> Approved
Approved -> Ongoing
Ongoing -> Completed
Requesting or Approved -> Cancelled (UI paths)
expired Requesting -> Cancelled (scheduled function)
```

- `Don't Approve` is included in the Booking type and history display logic, but no repository code was found that writes this status.
- Creating a booking overwrites caller identity with the signed-in Firebase user's UID/display name/email and sets status to `Requesting`.
- A booking's branch is copied from the selected vehicle, otherwise the current derived branch, otherwise `HQ`.
- Completing/cancelling/rejecting a booking marks the related vehicle `Available`, carries forward end kilometers when provided, and clears several denormalized vehicle booking fields.
- The scheduled cancellation function cancels `Requesting` bookings whose ISO `startDate` is earlier than the current Asia/Vientiane date.

#### Scheduling rules

- Intervals overlap when `existingStart < newEnd` and `newStart < existingEnd`; touching endpoints do not overlap.
- Booking form validation checks conflicts with `Requesting`, `Approved`, and `Ongoing` bookings for the same vehicle.
- Approval checks `Approved` and `Ongoing` conflicts for both vehicle and assigned driver.
- Driver reassignment is allowed only while a booking is `Requesting` or `Approved` and checks active driver conflicts.
- Auto-assignment excludes drivers whose stored status is `Take leave` or `Ongoing`, then selects the first non-conflicting driver alphabetically.
- Self-drive and auto-assign are represented by Lao-language sentinel strings in the `driver` field rather than separate structured fields.
- A multi-day approved/ongoing booking is displayed as `On trip province`.

#### Input/invariant checks implemented in the client

- Required booking dates, times, purpose, origin, destination, and driver.
- Start cannot be in the past for a new booking.
- Return date cannot precede start date.
- On a same-day booking, comeback time cannot precede going time. Equal start/end time is not explicitly rejected by the form schema, although overlap utility behavior treats zero-length intervals as non-overlapping.
- Extending an ongoing booking beyond its original end requires a reason.
- Vehicle seats are an integer of at least 1; kilometers are non-negative in the vehicle form.
- Names/mobile/branch fields are required in relevant master-data forms; email and image URL formats are checked where present.
- Attendee email duplication is checked against client-loaded attendees.
- Starting and finishing collect odometer readings through UI fields and attempt browser geolocation; location failure does not block transition.
- Reported distances use end minus start odometer values and/or Haversine calculations in dashboard components.

#### Current permission behavior (implementation, not claimed intent)

- Firestore allows unauthenticated reads of vehicles, drivers, bookings, attendees, approvers, reporters, announcements, and settings.
- Any authenticated Firebase user can create, update, and delete vehicles, drivers, bookings, attendees, approvers, reporters, and announcements.
- Settings cannot be written directly from the client. `updateHomeHeader` checks for an authenticated email in an active approver document.
- A signed-in user can manage only their own FCM token document and device subcollection.
- UI role membership is determined by case-insensitive email match; approver, attendee, and reporter also require `Active`, while driver membership does not test a role-active flag.
- Navigation visibility suggests role scopes, but direct route entry and Firestore rules do not enforce those scopes.

### Inferred / needs confirmation

The following are not established as business rules by enforceable code and must be confirmed with a product owner/security owner before being documented as normative:

- Whether all signed-in Google accounts should be admitted or only pre-registered organizational accounts.
- Whether unauthenticated read access to contact, trip, and location-related data is intentional.
- Whether `HQ` users are intended to see/manage every branch and whether non-HQ users must be isolated at the database boundary.
- Whether approvers alone may manage master data and approve/cancel bookings; this is suggested by README/navigation but not enforced.
- Whether drivers may approve requests assigned to them, auto-assigned requests, or any request visible on the trip page.
- Whether attendees may cancel approved bookings, start/finish self-drive trips, or edit ongoing trips.
- The allowed source/target matrix for every status, including whether reopening or administrative correction is permitted.
- Whether `Cancelled` and `Don't Approve` are distinct business outcomes and which actor/reason fields are required.
- Whether a zero-duration booking is valid.
- Required odometer invariants (for example, start not below vehicle last kilometers and end not below start).
- Whether driver/vehicle identity by display name is acceptable or stable IDs are required.
- Whether auto-assignment may cross branches. Current code can do so because it searches unfiltered raw drivers and bookings.
- Whether the generated Functions deployment, App Hosting backend, scheduler, indexes, and Firebase Auth provider/domain configuration currently deployed match this repository.
- Whether the dormant Genkit reverse-geocoding capability is intended product behavior.

### Database constraints

Confirmed repository state: Firestore is schemaless and the checked-in rules contain no field allowlists, type constraints, required-field checks, uniqueness constraints, transition constraints, branch constraints, ownership constraints, or scheduling constraints for business collections. No Firestore indexes file or emulator-backed rules test suite is present. This does not prove that no indexes exist in the deployed Firebase project; deployed state was outside this repository-only assessment.

## E. Current verification capabilities

Commands were run from the current checkout using installed dependencies.

| Capability | Command/result | Assessment |
| --- | --- | --- |
| Root type checking | `npm run typecheck` -> pass | Available and currently clean |
| Root lint script | `npm run lint` -> fail; Next treats `lint` as an invalid project directory because `next lint` is not supported by this Next version | Not reliable |
| Direct root ESLint | `npm exec -- eslint src --ext .ts,.tsx` -> configuration failure (`Converting circular structure to JSON`) | Lint configuration is also incompatible, independent of the script |
| Root production build | `npm run build` -> pass | Buildable, but `next.config.ts` explicitly skips TypeScript validation |
| Functions lint | `npm --prefix functions run lint` -> pass | Available and currently clean |
| Functions type checking | `npm --prefix functions exec -- tsc --noEmit` -> pass | Available through the compiler, but no declared `typecheck` script |
| Functions build | Declared `npm run build` reached emit and failed locally with `EPERM` overwriting pre-existing ignored `functions/lib/index.js(.map)` | Code type-checks; emitted build not proven in this environment |
| Unit tests | No test files, test runner configuration, or root test script found | Absent |
| Integration tests | None found | Absent |
| E2E tests | No Playwright/Cypress configuration or tests found | Absent |
| Firestore rules tests | None found | Absent |
| Architecture checks | None found | Absent |
| Security checks | No dependency audit, secret scan, SAST, or rules test command found | Absent |
| Runtime verification | No scripted health check, smoke test, seeded emulator workflow, or environment doctor found | Absent |

The root build reported that all ten generated pages were static and warned that the `middleware` file convention is deprecated in favor of `proxy`. The build loaded `.env.local`; no environment values are reproduced here.

## F. Current CI/deployment state

### CI

- No `.github` directory or other CI pipeline configuration was found.
- There are no repository-enforced checks, branch protection definitions, coverage thresholds, artifact uploads, or deployment gates in the repository.
- Because root lint is broken and tests are absent, adding CI without first defining valid commands would produce either a false green (by omitting checks) or a permanently failing pipeline.

### Deployment assumptions confirmed from files

- Firebase App Hosting is intended for the Next.js application; `apphosting.yaml` sets `runConfig.maxInstances: 1`.
- `.firebaserc` points the default Firebase project alias at `vehicle-booking-defa7`.
- `firebase.json` configures Firestore rules and a single Functions codebase.
- Functions predeploy runs Functions lint and build.
- Functions runtime declares Node 22.
- No Firebase Hosting block is present in `firebase.json`; App Hosting provisioning/deployment linkage is not represented beyond `apphosting.yaml`.
- No deployment workflow, preview environment workflow, rollback instructions, environment matrix, or production smoke test is checked in.

## G. Engineering risks

Severity model:

- **CRITICAL**: credible unauthorized access/data exposure or corruption of core business state; address before expanding autonomy.
- **HIGH**: likely material correctness/release failure or absence of a required engineering gate.
- **MEDIUM**: significant maintainability, operability, or latent correctness issue.
- **LOW**: localized drift/debt with limited immediate impact.

### CRITICAL

1. **Core authorization is not enforced.** Firestore rules allow any authenticated user to write all core business collections. A user can modify another user's booking, force arbitrary statuses, administer vehicles/drivers/users, delete records, create an active approver record, or alter announcements. Client role checks and hidden navigation are bypassable.
2. **Business and personal data are publicly readable.** Rules allow unauthenticated reads of booking records and role/master-data collections containing names, emails, mobile numbers, destinations, attendees, operational status, and some trip coordinates.
3. **Branch isolation is presentation-only.** Complete collections are loaded before client filtering. A non-HQ user—or an unauthenticated Firebase client under current rules—can read other branches directly. Business writes contain no branch authorization.
4. **Booking invariants and lifecycle are client-enforced only.** The database accepts malformed documents, arbitrary status transitions, identity/ownership changes, overlapping assignments, and invalid odometer values. `updateBooking` explicitly permits `status` and identity/scheduling fields from browser code.

### HIGH

1. **No automated tests or CI.** Security rules, booking transitions, overlap boundaries, branch behavior, role behavior, notification triggers, and production build behavior have no regression protection.
2. **Race conditions can double-book.** Conflict detection reads the current client snapshot and then performs a separate update. There is no transaction, reservation document, unique constraint, or backend conflict recheck.
3. **Admin and privileged routes lack role guards.** The app layout checks authentication only. The admin page renders privileged mutations without checking `isApprover`; other route restrictions rely on navigation visibility/data filtering.
4. **Driver UID assignment is incorrect on normal client creation.** `AppProvider.addDriver` writes the currently signed-in creator's UID into the new driver record. The `ondrivercreated` function skips records that already contain a UID, so push notifications may be associated with the administrator who created the driver rather than the driver's Firebase account.
5. **Auto-assignment can cross branch boundaries.** Approval uses unfiltered `rawDrivers` and `rawBookings`, not the branch-filtered collections, and picks alphabetically. This is confirmed behavior; whether it violates intended policy needs product confirmation.
6. **Verification gates are incomplete/broken.** Root lint cannot execute, builds suppress type errors, and Functions emission was not reproducible in the current environment. A passing production build alone is therefore insufficient evidence.

### MEDIUM

1. **Authentication routing uses an unsigned presence cookie.** Any client can set `__session=1`. It affects only the initial root redirect, while Firebase Auth later controls the client guard, so it is not a valid session or security boundary and can produce misleading routing/flicker.
2. **All collection subscriptions are unbounded and eager.** The application downloads whole collections, including records users do not need. This increases cost, startup time, leakage impact, and client-side coupling as data grows.
3. **Mutable names are relational keys.** Booking driver/attendee relationships and assignment checks frequently use display names. Renames and duplicate names can break ownership, scheduling, reporting, and notifications.
4. **Write paths are non-atomic.** Booking transition and vehicle cleanup are separate writes. Partial failure can leave inconsistent booking/vehicle data.
5. **Runtime validation is uneven.** Some UI forms use Zod, but Firestore reads are asserted, context mutation methods accept partial objects, direct writes bypass form schemas, and only the home-header callable validates server-side.
6. **Error handling can mask outages as empty data.** Several data-access reads log errors and return empty arrays; most real-time listeners do not provide error callbacks. UI state can become empty or remain loading without an actionable operational signal.
7. **Status models drift.** Vehicle/driver stored status, booking status, and derived display status overlap; accepted form values and TypeScript unions are not fully aligned. `Don't Approve` is modeled/displayed but has no writer.
8. **Operational artifacts/configuration drift.** A tracked `functions/firebase-debug.log` exists (a marker scan found no common token/private-key labels), the service worker hard-codes config, and two Firebase SDK versions are used at runtime.
9. **Environment reproducibility is undefined.** Root Node version is not pinned; Functions requires Node 22 while assessment ran on Node 24.11.0. There is no environment doctor or documented Firebase CLI/emulator prerequisite.

### LOW

1. Product/repository/package names disagree (`laurenagent`, `Vehicle Booking`, `nextn`).
2. The Next.js middleware convention is deprecated according to the current build warning.
3. Installed jsPDF packages and the Genkit flow appear unused, increasing conceptual surface area. This assessment does not recommend removing them without confirming intent.
4. README/blueprint role naming is inconsistent (`Employee`, `Admin`, `Attendee`, `Approver`) and does not describe the actual enforcement boundary.

## H. Documentation gaps

No repository document currently defines:

- Contributor/agent operating instructions (`AGENTS.md`).
- The actual client-heavy architecture and trust boundaries.
- A data-flow/collection ownership map.
- Confirmed versus proposed domain rules.
- A normative booking transition and actor-permission matrix.
- Branch semantics and the `HQ` fallback/global behavior.
- Environment prerequisites, safe environment-variable checks, or local emulator setup.
- One authoritative verification command and expected subchecks.
- Risk ownership, severity, acceptance, and remediation tracking.
- Verification policy by change type.
- Autonomy boundaries for AI-assisted work.
- Pull request evidence requirements.
- CI behavior and protected-branch expectations.
- Deployment environments, release ownership, rollback, scheduler/Functions validation, or post-deploy smoke checks.
- Incident response, logging/privacy, data retention, backup, or recovery expectations.
- Firebase rules/index deployment and validation procedure.

The README and blueprint describe product features but overstate security by calling role access secure without reflecting the actual Firestore rules and client-only enforcement.

## I. Recommended Phase 1 implementation

Phase 1 should establish truth, reproducibility, and guardrails before redesign or autonomous implementation. Security remediation should be explicitly authorized and staged with emulator tests because changing rules can lock out production users.

### 1. Establish repository operating instructions

Create root `AGENTS.md` that records:

- Current architecture and key files.
- Commands for install, doctor, typecheck, lint, tests, build, and Functions checks.
- Prohibited autonomous changes: authentication, authorization/rules, schema/data migration, dependency upgrades, deployments, destructive data actions, and secrets.
- Required escalation paths and evidence standards.
- Rule that current architecture/domain docs describe reality and must distinguish confirmed behavior from intended behavior.

### 2. Capture architecture and domain truth

Create focused docs for:

- Current component/data/function dependency map.
- Firestore collections and trust boundaries.
- Confirmed booking transitions and validations.
- A separate “needs confirmation” decision log for roles, branch isolation, denial semantics, odometers, and cross-branch assignment.

Do not label README intentions as enforceable rules until product/security owners confirm them.

### 3. Make verification deterministic

- Define a root aggregate `verify` script.
- Repair lint execution/configuration for the installed Next/ESLint versions without upgrading dependencies as part of that task unless separately approved.
- Add a declared Functions `typecheck` command.
- Keep root typecheck separate from build because the build currently ignores type errors; Phase 1 should either remove that bypass after the code is verified or make CI require typecheck before build.
- Diagnose the local Functions emit `EPERM` condition and ensure clean-checkout emission is reproducible.
- Add unit tests first for pure, high-risk rules: interval overlap, derived statuses, allowed transitions once confirmed, branch selection, mileage/distance boundaries, and auto-assignment.
- Add Firebase Emulator rules tests before changing Firestore authorization.
- Add a minimal E2E smoke path only after test identity/emulator strategy is defined.

### 4. Add a safe environment doctor

Create a read-only doctor command that reports, without printing secret values:

- Node/npm versions and required range.
- Lockfile/install state for both packages.
- Presence (not values) of required environment keys.
- Firebase CLI and Java/emulator availability if those become required.
- Writable generated directories and port availability.
- Clear remediation messages and non-zero exit on missing hard requirements.

Agree on and pin the root Node version; Node 22 is the natural candidate because Functions already requires it, but that decision is not currently documented.

### 5. Define risk, verification, autonomy, and PR policies

- Risk model: severity definitions, owner, status, mitigation, evidence, and explicit risk acceptance.
- Verification policy: required checks by change class (docs, UI, domain logic, Firestore rules, Functions, dependencies, deployment).
- Autonomy policy: AI may inspect, document, run local checks, and make scoped reversible edits; human approval is required for auth/rules/schema/dependencies/deployment/destructive operations and production data.
- PR evidence: purpose/scope, affected architecture/domain rules, risk level, commands with results, tests added/changed, screenshots for UI, emulator evidence for rules, migration/rollback when applicable, and explicit known gaps.

### 6. Add CI in stages

Initial pull-request CI should use pinned Node and `npm ci` in both packages, then require:

1. Environment/config static checks that need no secrets.
2. Root typecheck.
3. Repaired root lint.
4. Root tests.
5. Functions lint/typecheck/tests.
6. Firestore rules emulator tests.
7. Root production build and Functions build.
8. Dependency/secret scanning with findings triaged rather than silently ignored.

Do not add automatic production deployment in Phase 1. CI must not require real production Firebase credentials for pull requests.

### 7. Prepare a separately approved security remediation plan

Before increasing agent autonomy, obtain product/security decisions and then implement/test:

- Default-deny data reads and writes.
- Enforceable role and branch authorization.
- Ownership and allowed-field/transition checks for bookings.
- Trusted backend or transaction boundaries for approval, assignment, start/finish, and conflict prevention.
- Safe bootstrapping of approvers that cannot be self-granted.
- Minimal data exposure and query scoping.
- Correction of driver UID association.

These are recommendations only; this assessment did not change authentication, authorization, rules, schema, or behavior.

## J. Files recommended for Phase 1

### Create

- `AGENTS.md` — repository operating contract.
- `docs/architecture.md` — current architecture, data flow, trust boundaries, and known inconsistencies.
- `docs/domain.md` — confirmed entities/workflows/invariants plus clearly separated open questions.
- `docs/risk-model.md` — risk definitions and tracked initial register.
- `docs/verification-policy.md` — checks required by change type.
- `docs/autonomy-policy.md` — allowed autonomous actions and human approval boundaries.
- `docs/pr-evidence-standard.md` — PR evidence checklist.
- `docs/deployment.md` — environments, Firebase/App Hosting/Functions process, rollback, and smoke checks.
- `scripts/doctor.mjs` (or a platform-neutral equivalent) — read-only environment validation.
- `.github/workflows/ci.yml` — pull-request verification after commands are made reliable.
- Unit tests beside or under an agreed test directory for extracted/pure business logic.
- Firestore emulator rule tests and their test configuration.
- A minimal E2E smoke suite/configuration after the authentication test strategy is approved.

### Modify, with focused scope

- `package.json` — working `lint`, aggregate `verify`, test, and doctor scripts; no dependency upgrades implied.
- `functions/package.json` — explicit typecheck/test/verify scripts.
- `.eslintrc.json` or a replacement ESLint configuration compatible with the installed toolchain.
- `next.config.ts` — remove `ignoreBuildErrors` only after CI typecheck/build behavior is proven.
- `README.md` — accurate setup, role/security caveat, verification entry point, and links to authoritative docs.
- `.env.example` — document required keys with safe placeholders/descriptions while preserving the user's current change.
- `.gitignore` and tracked-file set — stop committing Firebase debug logs after confirming no operational need; preserve history according to repository policy.
- `firebase.json` — emulator/rules-test configuration when the testing strategy is implemented.
- `firestore.rules` — only in the separately approved, emulator-tested security workstream.
- `src/context/app-context.tsx`, `src/lib/firestore.ts`, and `functions/src/index.ts` — only after domain/authorization decisions, to move enforcement to trusted boundaries without an opportunistic redesign.

## Assessment disposition

The repository can proceed to Phase 1 guardrail/documentation implementation. It is **not** ready for expanded autonomous feature work or production authorization changes without human-approved domain and security decisions.

**READY FOR PHASE 1 IMPLEMENTATION**
