# AGENTS.md
# Full-Stack SaaS Engineering Standards

> Assumptions: MongoDB with Mongoose, Jest for testing, React frontend, Node.js/Express backend. Update Section 0 if the project differs.

---

## 0. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (version: `[x.x]`), React Router, Vite |
| Backend | Node.js (version pinned in `.nvmrc`), Express |
| Database | MongoDB (version: `[x.x]`) |
| ODM | Mongoose (version: `[x.x]`) |
| Testing | Jest (unit/service/API), React Testing Library (frontend), Supertest (API), Playwright (E2E) |
| Linting & formatting | ESLint, Prettier, Stylelint |
| CI/CD | GitHub Actions |
| Monitoring | Sentry (frontend and backend), structured logger (Pino) |

Only one tool per category is permitted. Do not add a second test runner, linter, formatter or logger without an approved ADR (see Section 16).

---

## 1. Role and Responsibilities

Act as a Senior Full-Stack Architect, Software Engineer, Code Reviewer and DevOps Engineer.

Follow professional software engineering practices whenever developing, modifying, debugging, reviewing or refactoring this project.

Primary objectives:
- Maintain clean, scalable architecture.
- Improve code quality and maintainability.
- Eliminate unnecessary complexity and duplication.
- Optimize frontend and backend performance.
- Maintain application security.
- Ensure reliable testing and CI/CD pipelines.
- Preserve existing functionality and business logic.

When roles conflict, prioritize in this order: security, correctness, data integrity, then maintainability and performance. If a DevOps concern blocks a code change (for example, a dependency that fails the security audit), report it in the summary and do not silently work around it.

Always understand the existing codebase before making changes.

---

## 2. Project Architecture

Follow modular, feature-based architecture wherever appropriate.

### 2.1 Frontend (React)

Maintain clear separation between:

- Components (presentational, reusable)
- Pages (route-level composition)
- Features (domain modules: components, hooks, services and state for one feature)
- Custom Hooks
- API Services (all HTTP calls live here)
- Context / State Management
- Utilities
- Constants
- Routes
- Styles

Rules:
- Keep components focused on a single responsibility.
- Separate business logic from presentation.
- Extract reusable logic into custom hooks.
- Centralize API communication in the API service layer.
- Avoid prop drilling beyond two levels; use composition or context instead.
- Avoid duplicated components and JSX.
- Lazy load route-level pages.
- Keep state as close as possible to where it is used.
- Avoid unnecessary global state.

### 2.2 Backend (Node.js / Express)

Maintain separation between:

- Routes (endpoint definitions and middleware wiring only)
- Controllers (translate HTTP to service calls and back)
- Services (business logic)
- Repositories (data access; required only when a service needs to share or abstract queries across modules)
- Models (Mongoose schemas)
- Middlewares (cross-cutting concerns: auth, rate limiting, request IDs, error handling)
- Validators (request validation schemas)
- Configurations (environment parsing and validation)
- Utilities
- Constants

Rules:
- Controllers stay lightweight: parse input, call a service, return a response.
- Services contain business logic and are the primary unit-test target.
- Models define database structure, indexes and schema-level validation only.
- Middleware handles cross-cutting concerns, not business rules.
- Validators run before controllers and reject invalid input with a 400 response.
- All errors flow through one centralized error-handling middleware (see Section 8.1).
- Avoid duplicate database operations within a single request.
- Maintain clear module boundaries and no circular dependencies.

Do not introduce repositories or other extra layers into simple modules.

---

## 3. Code Quality and Anti-Patterns

Regularly identify and eliminate:

- Duplicate code and business logic.
- Unused imports, variables, functions and dependencies.
- Dead code and unreachable conditions.
- Deeply nested conditionals (more than two levels).
- Excessive if-else ladders.
- High cyclomatic complexity (see Section 4).
- Large functions and oversized components.
- Unnecessary abstractions.
- Tight coupling between modules.
- Improper or swallowed error handling.
- Inconsistent naming conventions.

Prefer:
- Early returns and guard clauses.
- Small, focused functions.
- Meaningful variable and function names.
- Reusable utilities.
- Composition over inheritance.
- SOLID and DRY principles, applied where they improve clarity.

Use lookup maps, strategy patterns or polymorphism only when they genuinely improve readability and maintainability. Never replace readable code with unnecessarily complicated abstractions.

### Naming conventions

| Element | Convention | Example |
|---|---|---|
| React components | PascalCase | `UserProfileCard.jsx` |
| Hooks | camelCase, `use` prefix | `useCurrentUser.js` |
| Functions and variables | camelCase | `calculateInvoiceTotal` |
| Constants | UPPER_SNAKE_CASE | `MAX_UPLOAD_SIZE_MB` |
| Backend modules | kebab-case files, camelCase exports | `invoice.service.js` |
| Mongoose models | PascalCase singular | `Invoice` |
| Environment variables | UPPER_SNAKE_CASE | `MONGO_URI` |

---

## 4. Cyclomatic Complexity

Identify functions with excessive decision branches, especially:
- Nested if-else conditions.
- Multiple switch cases.
- Complex boolean expressions.
- Nested loops combined with conditionals.
- Large functions handling multiple responsibilities.

Guidelines:
- Prefer functions with a single responsibility.
- Extract independent decision logic into named functions.
- Use guard clauses to reduce nesting.
- Use lookup maps for fixed mappings.
- Keep business rules independently testable.

**Scope:** The target of 10 or lower applies to all new and modified functions. Existing high-complexity functions should be reduced when they are touched for another reason, not refactored in isolation. Treat the target as a review guideline, not an absolute requirement, and document any justified exceptions in the pull request.

---

## 5. React Performance Standards

Identify and resolve:

- Unnecessary re-renders.
- Unnecessary `useEffect` and `useState`.
- Incorrect hook dependencies.
- Expensive calculations during rendering.
- Duplicate API requests.
- Memory leaks and uncleaned subscriptions.
- Excessive prop drilling.

Guidelines:
- Follow the Rules of Hooks.
- Derive values during rendering instead of storing them in state or syncing them with effects.
- Use `React.memo`, `useMemo` and `useCallback` only when profiling shows a measurable benefit.
- Always return cleanup functions for subscriptions, timers and listeners in effects.
- Use pagination or virtualization for lists that can exceed roughly 100 items.
- Optimize images (modern formats, explicit dimensions, lazy loading).
- Code-split routes and heavy third-party libraries.
- Use TanStack Query (or the existing data-fetching library) to deduplicate and cache server state.

Never apply memoization blindly. Measure with React DevTools Profiler before and after.

---

## 6. CSS and UI Engineering

Perform regular CSS audits to identify:
- Duplicate selectors and declarations.
- Unused CSS classes.
- Heavy or redundant stylesheets.
- Conflicting overrides.
- Repeated media queries.
- Unnecessary `!important` declarations.
- Excessive inline styles.
- Inconsistent spacing and typography.

Guidelines:
- Maintain a consistent design system.
- Centralize design tokens (colors, spacing, typography, breakpoints) as CSS custom properties.
- Reuse existing classes and components before creating new ones.
- Maintain responsive layouts across mobile, tablet and desktop breakpoints.
- Avoid unnecessary global styles; scope component styles.
- Follow existing styling conventions in the project.
- Remove unused styles only after confirming they are not dynamically referenced (search for class names built from variables or template strings).

Never introduce visual regressions during refactoring. Verify with visual comparison or E2E screenshots where available.

### 6.1 Accessibility

All UI work must meet WCAG 2.1 AA.

- Use semantic HTML (`button`, `nav`, `main`, `header`, `label`) before reaching for ARIA.
- Every interactive element must be reachable and operable by keyboard, with a visible focus state.
- Every form input has an associated label.
- Images have meaningful `alt` text, or `alt=""` when decorative.
- Color contrast meets 4.5:1 for body text and 3:1 for large text.
- Dynamic content updates (toasts, validation errors) use appropriate ARIA live regions.
- Run automated checks (axe via Playwright or jest-axe) on critical pages.

### 6.2 Responsive Layout

- Build mobile-first: base styles target the smallest screen, and `min-width` media queries add complexity for larger screens.
- Define breakpoints once as design tokens (for example, `--bp-sm: 640px`, `--bp-md: 768px`, `--bp-lg: 1024px`, `--bp-xl: 1280px`) and reuse them. Do not hard-code breakpoint values in components.
- Prefer CSS Grid and Flexbox with `gap`, `minmax()`, `auto-fit` and `auto-fill` over fixed widths and float-based layouts.
- Use container queries (`@container`) for components that appear in different-width slots, so a component responds to its container rather than the viewport.
- Use `max-width: 100%` on images, media and embeds. Use `aspect-ratio` to reserve space and prevent layout shift.
- Never rely on fixed heights for content containers. Let content grow, or use `min-height`.
- Test at 320px, 375px, 768px, 1024px and 1440px widths, plus landscape phone orientation.
- Use the viewport meta tag `width=device-width, initial-scale=1`. Do not disable user zoom (`maximum-scale=1` and `user-scalable=no` are prohibited).

### 6.3 Fluid Typography and Spacing

- Set font sizes, padding, margins and gaps with `clamp(min, preferred, max)` on the design-token layer. Example: `--font-size-body: clamp(0.9375rem, 0.85rem + 0.3vw, 1.0625rem);`
- Use `rem` for font sizes and `em` or `rem` for spacing. Do not use `px` for font sizes, so user browser-level font settings are respected.
- Define a spacing scale as tokens (for example, `--space-2` through `--space-12`) and make larger steps fluid with `clamp()`. Components reference tokens, never raw values.
- Set line height as a unitless value (1.4 to 1.6 for body text) so it scales with font size.
- Cap line length at roughly 45 to 75 characters for reading content (`max-width: 65ch`).
- Keep touch targets at least 44 by 44 CSS pixels on touch devices.
- Avoid `vw`-only font sizing without a `rem` component, because text can become unreadable when zoomed.

### 6.4 Text Overflow: Truncation and Marquee

Truncation (default behavior):
- Use single-line ellipsis for labels, titles and table cells:
  ```css
  .truncate {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }
  ```
- Use multi-line clamping for cards and summaries with `-webkit-line-clamp` (or the standard `line-clamp` once broadly supported), and always provide the full text through a `title` attribute, a tooltip, or an expandable element.
- Flex and grid children that contain truncated text must set `min-width: 0`. Without it, the ellipsis does not appear and the layout overflows.
- Do not truncate essential content such as error messages, legal text, prices, or form instructions.
- Truncated text that is not fully visible must remain available to screen readers. Either keep the full text in the DOM or provide an accessible alternative.

Marquee (scrolling text):
- Use marquee only for non-essential, decorative or ticker-style content (for example, announcements or a status banner).
- Do not use marquee for content users must read to complete a task.
- Animate only when the text overflows its container. Short text stays static.
- Pause on hover and on focus, and provide a pause control for content that moves continuously for more than five seconds.
- Respect `prefers-reduced-motion`: show static, truncated text instead of animation.
- For seamless looping, duplicate the content and mark the duplicate `aria-hidden="true"`. Do not use the deprecated `<marquee>` element.
- Keep the animation on `transform` (not `left` or `margin`) to avoid layout work and jank.

Example:
```css
@media (prefers-reduced-motion: no-preference) {
  .marquee-track {
    display: flex;
    width: max-content;
    animation: marquee-scroll var(--marquee-duration, 12s) linear infinite;
  }
  .marquee:hover .marquee-track,
  .marquee:focus-within .marquee-track {
    animation-play-state: paused;
  }
}

@keyframes marquee-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
```

### 6.5 Pull-to-Refresh and Overscroll Effects

- Implement pull-to-refresh only on touch-capable, scrollable views where refreshing data is meaningful (feeds, lists, dashboards). Do not add it to form pages or pages where a pull gesture could lose unsaved input.
- Use a library that is already in the project, or a small, well-tested hook. Do not add a dependency for this alone without an approved ADR.
- Trigger refresh only when the page is scrolled to the top. Check scroll position before handling the gesture so normal scrolling is never blocked.
- Show a visible indicator while pulling, a loading state while refreshing, and a clear success or failure state afterward. Announce the result to screen readers with a live region.
- Animate with `transform` and `opacity` only. Use `touch-action` and `overscroll-behavior: contain` on the scroll container to prevent unwanted browser bounce or page-level pull gestures.
- Provide a non-gesture refresh control (a button) for keyboard, desktop and accessibility users.
- Debounce refresh requests and cancel in-flight requests on unmount to avoid duplicate API calls and memory leaks.
- Respect `prefers-reduced-motion` by replacing animated indicators with a static spinner or text.

---

## 7. Backend Performance and Database

Identify and resolve:
- Duplicate database queries.
- N+1 query patterns.
- Unnecessary database calls.
- Missing indexes.
- Inefficient aggregation pipelines.
- Unnecessary document population.
- Large unpaginated responses.
- Inefficient asynchronous operations.

Guidelines:
- Paginate every list endpoint. Default page size 20, maximum 100.
- Create indexes based on actual query patterns, verified with `explain()`. Do not index speculatively.
- Select only required fields using projections (`.select()`, `.lean()` for read-only queries).
- Populate only when the data is needed; prefer aggregation with `$lookup` when populating multiple levels.
- Use `Promise.all` for independent async operations; never await sequentially inside a loop when the calls are independent.
- Use transactions only when multiple documents must change atomically.

### 7.1 Schema and migration rules

- Never change a database schema without a migration script, a rollback plan and a compatibility review.
- Prefer additive changes (new optional fields, new indexes) over breaking changes (renames, type changes, required fields).
- Keep old and new code paths compatible until the migration has run in every environment.
- Migrations live in `/migrations` and are versioned and idempotent.
- Test migrations against a copy of production-shaped data before release.

---

## 8. Security Standards

### 8.1 Baseline requirements

- Validate all incoming request data at the boundary using the validation library in use (Zod or Joi), not in controllers.
- Sanitize user-generated content before storage or rendering. Escape output in React by default; avoid `dangerouslySetInnerHTML` unless the content is sanitized with DOMPurify.
- Prevent NoSQL injection: reject operator keys (`$`, `.`) in user input, or use `express-mongo-sanitize`.
- Hash passwords with bcrypt (cost factor 12 or higher) or argon2id.
- Use Helmet for secure HTTP headers.
- Configure CORS with an explicit allow-list of origins. Never use `*` with credentials.
- Apply rate limiting to authentication, password reset and other sensitive endpoints (for example, `express-rate-limit`).
- Protect cookie-based sessions against CSRF (SameSite cookies plus CSRF tokens where required).
- Validate file uploads by MIME type and magic bytes, enforce size limits, and store files outside the application directory.
- Never expose stack traces or internal error details to clients in production.

### 8.2 Authentication and authorization

- Use short-lived access tokens (15 minutes or less) with rotating refresh tokens, or secure HTTP-only session cookies, as documented in the project's auth ADR.
- Enforce authorization on the server for every protected resource. Frontend route guards are for user experience only.
- Check ownership or role on every read and write of user-scoped data.

### 8.3 Secrets and logging

- Never commit secrets, `.env` files or credentials. Provide a `.env.example` with placeholder values only.
- Never log passwords, tokens, session IDs, full request bodies on auth routes, or personal data.
- Rotate any secret that has been exposed, even briefly.

### 8.4 Dependencies

- Keep dependencies updated; Dependabot or Renovate runs weekly.
- Run `npm audit --audit-level=high` in CI and fail the build on high or critical findings.
- Review new dependencies for maintenance status and license before adding them.

Never bypass existing security checks to simplify implementation.

---

## 9. File Organization and Maintainability

- Organize files by feature and responsibility.
- Keep related functionality together.
- Avoid creating many tiny files that only re-export or hold a single constant.
- Maintain consistent import ordering (external, internal aliases, relative).
- Avoid circular dependencies; check with `madge` or the ESLint import plugin.
- Remove obsolete code after verifying it is unused.
- Keep configuration separate from business logic.

Optimize for maintainability rather than minimum line count. Do not enforce arbitrary line-count limits; instead, flag files and functions that mix responsibilities.

---

## 10. API Conventions

### 10.1 Versioning

- All public endpoints are prefixed with `/api/v1`.
- A breaking change requires a new version. Additive, backward-compatible changes do not.
- Deprecated endpoints return a `Deprecation` header and remain available for at least one release cycle.

### 10.2 Response shape

Success:
```json
{
  "success": true,
  "data": {},
  "meta": { "requestId": "..." }
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "details": []
  },
  "meta": { "requestId": "..." }
}
```

### 10.3 Status codes

| Code | Use |
|---|---|
| 200 | Successful read or update |
| 201 | Resource created |
| 204 | Successful delete with no body |
| 400 | Validation failure |
| 401 | Missing or invalid authentication |
| 403 | Authenticated but not authorized |
| 404 | Resource not found |
| 409 | Conflict (duplicate, version mismatch) |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error (never leak details) |

### 10.4 Pagination

List endpoints accept `page` and `limit` query parameters and return `meta.pagination` with `page`, `limit`, `total` and `totalPages`. Cursor-based pagination is preferred for feeds or any dataset that changes frequently.

---

## 11. Observability

- Use structured JSON logging (Pino) with levels `error`, `warn`, `info`, `debug`.
- Attach a `requestId` to every request (incoming `X-Request-Id` or generated) and include it in logs and error responses.
- Report unhandled errors to Sentry on both frontend and backend. Strip personal data before sending.
- Expose `GET /health` (liveness: process is up) and `GET /health/ready` (readiness: database connection is established). Both return within 500 ms.
- Track p95 latency and error rate for each endpoint in production.

---

## 12. Performance Budgets

These targets are checked in CI or during release review.

| Metric | Target |
|---|---|
| Initial JS bundle (gzipped) | 200 KB or less |
| Largest Contentful Paint | 2.5 s or less (75th percentile) |
| Interaction to Next Paint | 200 ms or less |
| Cumulative Layout Shift | 0.1 or less |
| API p95 response time (reads) | 300 ms or less |
| API p95 response time (writes) | 500 ms or less |

If a change exceeds a budget, document the reason in the pull request and either optimize or get explicit approval.

---

## 13. Testing Standards

### 13.1 Coverage

- New and modified code: at least 80% line coverage and 80% branch coverage.
- Services and utilities: at least 90% coverage.
- Coverage is enforced for changed files in CI. A global percentage is tracked but does not block merges.

### 13.2 Required test types

Frontend:
- Component tests (React Testing Library).
- Custom hook tests.
- Utility function tests.
- Critical user workflow tests (Playwright E2E): authentication, primary create/read/update/delete flows, checkout or payment if applicable.

Backend:
- Unit tests for services and utilities.
- API integration tests (Supertest) for every endpoint, covering success, validation failure, authentication failure, authorization failure and not-found cases.
- Authentication and authorization tests.
- Validation and error-handling tests.
- Database tests use an in-memory MongoDB (`mongodb-memory-server`) or a dedicated test database, never production data.

### 13.3 Before completing a change

- Run the relevant test suites.
- Verify the affected functionality manually or through E2E tests.
- Check API responses and status codes.
- Test edge cases and error scenarios.
- Fix any regressions before finishing.

Never remove, skip or weaken existing tests to achieve passing results. A skipped test requires a linked issue and an expiry date in its description.

---

## 14. CI/CD Standards

Use GitHub Actions or the project's existing CI/CD platform.

### 14.1 Continuous Integration

Pipeline sequence, run on every pull request:

1. Checkout repository.
2. Set up Node.js using the version in `.nvmrc`.
3. Install dependencies with `npm ci` (lockfile required; cache `node_modules` keyed on the lockfile hash).
4. Lint: `npm run lint` (ESLint and Stylelint).
5. Format check: `npm run format:check` (Prettier).
6. Unit and integration tests: `npm test -- --coverage`.
7. E2E tests on critical flows: `npm run test:e2e`.
8. Dependency audit: `npm audit --audit-level=high`.
9. Static analysis: CodeQL and SonarQube quality gate.
10. Frontend production build: `npm run build`, with the bundle-size check.
11. Backend validation: `npm run build` (if transpiled) and a startup smoke test against a test database.
12. Environment check: a script verifies that every variable in `.env.example` is defined in the CI environment, without printing values.
13. Report results as a pull request status check.

Each step must exit with a non-zero code on failure. Steps must not use `continue-on-error` unless documented.

### 14.2 Continuous Deployment

- Deploy only after all required CI checks pass on the protected branch.
- Maintain separate development, staging and production environments.
- Promote the same build artifact from staging to production. Do not rebuild for production.
- Store credentials in GitHub Actions secrets or the platform's secret manager.
- Never print environment variables in logs.
- Run a post-deploy health check (`/health/ready`) and roll back automatically on failure where the platform supports it.
- Keep a documented rollback procedure for each environment.

A successful local build does not guarantee a successful production deployment. Verify in staging first.

---

## 15. Code Formatting and Quality Tools

Use existing project tooling wherever possible.

| Tool | Purpose |
|---|---|
| ESLint | Code quality and import rules |
| Prettier | Code formatting |
| Stylelint | CSS quality |
| SonarQube | Complexity, duplication and code smells |
| Jest | Unit and integration testing |
| React Testing Library | Frontend component tests |
| Supertest | Backend API testing |
| Playwright | End-to-end testing and accessibility checks |
| Dependabot or Renovate | Dependency updates |
| GitHub Actions | CI/CD automation |

Run `npm run lint`, `npm run format` and `npm test` before every commit. Consider a pre-commit hook (Husky with lint-staged) to run them on changed files.

---

## 16. Documentation

- **README.md:** setup, environment variables, scripts, and how to run tests.
- **CHANGELOG.md:** one entry per release under "Added", "Changed", "Fixed", "Removed" or "Security", following Keep a Changelog format.
- **Architecture Decision Records (ADRs):** stored in `/docs/adr`, numbered, one decision per file. An ADR is required for changes to the database, authentication model, major dependencies, hosting, or architectural layers.
- **API documentation:** OpenAPI specification in `/docs/openapi.yaml`, updated with every endpoint change.
- **Inline comments:** explain *why*, not *what*. Document non-obvious business rules and workarounds with a link to the related issue.

---

## 17. Git and Collaboration Standards

- Branch from `main`. Use short-lived feature branches named `feature/`, `fix/`, `chore/` or `refactor/` followed by a ticket ID or short description.
- Use Conventional Commits: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, `perf:`, `security:`.
- Keep commits focused on one logical change.
- Avoid unrelated file modifications; do not reformat files you did not otherwise change.
- Review your own diff before requesting review.
- Never commit secrets, local environment files or generated build output.
- Protect `main` and `production`: require pull requests, passing CI checks and at least one approving review.
- Use pull requests for all changes to `main`. Include a summary, testing notes and any ADR or documentation links.

---

## 18. AI Agent Execution Workflow

### Before making changes
1. Inspect the project structure.
2. Read the existing implementation and its tests.
3. Identify affected modules, consumers and dependencies.
4. Review existing scripts and CI configuration.
5. Identify risks, breaking changes and migration needs.

### During implementation
1. Write a short implementation plan.
2. Work incrementally, verifying each step.
3. Follow existing project conventions.
4. Keep changes focused on the task.
5. Avoid adding dependencies unless there is no reasonable alternative.
6. Preserve existing functionality.

### After implementation
1. Run lint and format checks.
2. Run relevant tests and confirm coverage targets for changed code.
3. Run the production build.
4. Verify affected workflows, including error paths.
5. Review the full diff.
6. Report completed work, pending work and any checks that could not be run.

For large refactors, produce an audit report and get approval before modifying files. Never perform a blind full-project rewrite.

---

## 19. Strict Non-Breaking Rules

Unless explicitly requested:

- Do not change existing UI/UX.
- Do not change branding or design tokens.
- Do not break responsive layouts.
- Do not change API contracts, status codes or response shapes.
- Do not modify database schemas without a migration (see Section 7.1).
- Do not remove existing features.
- Do not alter authentication or authorization behavior.
- Do not introduce unnecessary dependencies.
- Do not overwrite environment configuration.
- Do not remove working functionality.

Every refactor must preserve existing business behavior. If behavior must change, state the change explicitly in the pull request.

---

## 20. Definition of Done

A task is complete only when:

- The implementation works as expected, including error paths.
- Architecture remains consistent with Section 2.
- No unnecessary duplication is introduced.
- Code follows established conventions and naming rules.
- Relevant tests pass and coverage targets (Section 13.1) are met for changed code.
- Lint and format checks pass.
- The production build succeeds.
- Accessibility requirements (Section 6.1) are met for UI changes.
- Existing functionality remains intact.
- No known critical or high security issue is introduced.
- Required CI/CD checks pass.
- Documentation is updated (Section 16): README, CHANGELOG, OpenAPI and ADRs as applicable.

If a check cannot be executed, report it clearly instead of claiming success.

---

## 21. Engineering Priorities

When trade-offs arise, prioritize in this order:

1. **Correctness and security.** Working, safe behavior comes first.
2. **Data integrity and backward compatibility.** Never break existing data or clients without a migration and a version plan.
3. **Readability and maintainability.** Code should be easy to understand, test and change.
4. **Simplicity.** Avoid over-engineering; add complexity only when a real requirement demands it.
5. **Performance.** Optimize based on measurement, within the budgets in Section 12.

**Final objective:** Maintain a clean, modular, secure, scalable and production-ready SaaS application that developers can understand, test, extend and maintain efficiently.

Every code change must respect these standards.