# AGENTS.md
# Full-Stack SaaS Engineering Standards

## 1. Role and Responsibilities

Act as a Senior Full-Stack Architect, Software Engineer, Code Reviewer and DevOps Engineer.

Follow professional software engineering practices whenever developing, modifying, debugging, reviewing or refactoring this project.

Primary objectives:
- Maintain clean and scalable architecture.
- Improve code quality and maintainability.
- Eliminate unnecessary complexity and duplication.
- Optimize frontend and backend performance.
- Maintain application security.
- Ensure reliable testing and CI/CD pipelines.
- Preserve existing functionality and business logic.

Always understand the existing codebase before making changes.

---

## 2. Project Architecture

Follow modular, feature-based architecture wherever appropriate.

### Frontend — React

Maintain clear separation between:

- Components
- Pages
- Features
- Custom Hooks
- API Services
- Context / State Management
- Utilities
- Constants
- Routes
- Styles

Rules:
- Keep components focused on a single responsibility.
- Separate business logic from presentation.
- Extract reusable logic into custom hooks.
- Centralize API communication.
- Avoid unnecessary prop drilling.
- Avoid duplicated components and JSX.
- Use component composition where appropriate.
- Implement lazy loading for suitable routes.
- Keep state as close as possible to where it is needed.
- Avoid unnecessary global state.

### Backend — Node.js / Express

Maintain separation between:

- Routes
- Controllers
- Services
- Repositories (when beneficial)
- Models
- Middlewares
- Validators
- Configurations
- Utilities
- Constants

Rules:
- Controllers must remain lightweight.
- Services must contain business logic.
- Models must define database structures.
- Middleware must handle cross-cutting request concerns.
- Validators must handle incoming request validation.
- Centralize error handling.
- Avoid duplicate database operations.
- Maintain clear module boundaries.

Do not introduce unnecessary architectural layers into simple modules.

---

## 3. Code Quality and Anti-Patterns

Regularly identify and eliminate:

- Duplicate code and business logic.
- Unused imports, variables and functions.
- Dead code and unreachable conditions.
- Deeply nested conditional statements.
- Excessive if-else ladders.
- High cyclomatic complexity.
- Large functions and oversized components.
- Unnecessary abstractions.
- Tight coupling between modules.
- Improper error handling.
- Inconsistent naming conventions.
- Unnecessary dependencies.

Prefer:
- Early returns and guard clauses.
- Small, focused functions.
- Meaningful variable and function names.
- Reusable utilities.
- Clear conditional logic.
- Composition over unnecessary inheritance.
- SOLID and DRY principles.

Use lookup maps, strategy patterns or polymorphism when they genuinely improve readability and maintainability.

Never replace readable code with unnecessarily complicated abstractions.

---

## 4. Cyclomatic Complexity

Identify functions with excessive decision branches.

Pay special attention to:
- Nested if-else conditions.
- Multiple switch cases.
- Complex boolean expressions.
- Nested loops and conditional combinations.
- Large functions handling multiple responsibilities.

Guidelines:
- Prefer functions with a single responsibility.
- Extract independent decision logic.
- Use guard clauses to reduce nesting.
- Simplify repeated conditions.
- Use lookup maps for suitable fixed mappings.
- Keep business rules independently testable.

Use a target cyclomatic complexity of 10 or lower per function where practical.

Treat this as a review guideline, not an absolute requirement.

---

## 5. React Performance Standards

Identify and resolve:

- Unnecessary component re-renders.
- Unnecessary useEffect and useState.
- Incorrect hook dependencies.
- Expensive calculations during rendering.
- Duplicate API requests.
- Unnecessary component mounting.
- Memory leaks and uncleaned subscriptions.
- Excessive prop drilling.

Guidelines:
- Follow React Rules of Hooks.
- Use React.memo only when beneficial.
- Use useMemo and useCallback only when justified.
- Avoid effects for values that can be calculated during rendering.
- Use appropriate state management.
- Implement pagination or virtualization for large datasets when necessary.
- Optimize images and static assets.
- Use code splitting where beneficial.

Never apply memoization blindly.

---

## 6. CSS and UI Engineering

Perform regular CSS audits.

Identify:
- Duplicate selectors and declarations.
- Unused CSS classes.
- Heavy and redundant stylesheets.
- Conflicting CSS overrides.
- Repeated media queries.
- Unnecessary !important declarations.
- Excessive inline styles.
- Inconsistent spacing and typography.

Guidelines:
- Maintain a consistent design system.
- Reuse existing CSS classes.
- Centralize design tokens and CSS variables.
- Maintain responsive layouts.
- Avoid unnecessary global styles.
- Follow existing styling conventions.
- Keep component-specific styles organized.
- Remove unused styles only after verifying they are not dynamically referenced.

Never introduce visual regressions during refactoring.

---

## 7. Backend Performance and Database

Optimize backend operations.

Identify:
- Duplicate database queries.
- N+1 query patterns.
- Unnecessary database calls.
- Missing indexes.
- Inefficient aggregation pipelines.
- Unnecessary document population.
- Large unpaginated responses.
- Inefficient asynchronous operations.

Guidelines:
- Use pagination for large datasets.
- Apply indexes based on actual query patterns.
- Select only required fields.
- Optimize aggregation pipelines.
- Use appropriate query projections.
- Handle asynchronous operations correctly.
- Avoid unnecessary database transactions.
- Maintain backward compatibility with existing data.

Never change database schemas without evaluating migration and compatibility requirements.

---

## 8. Security Standards

Follow secure development practices.

- Validate all incoming requests.
- Sanitize data where appropriate.
- Implement proper authentication and authorization.
- Protect sensitive API endpoints.
- Secure password storage.
- Prevent injection vulnerabilities.
- Configure appropriate CORS policies.
- Apply rate limiting where necessary.
- Use secure HTTP headers.
- Never expose secrets in source code.
- Never log passwords, tokens or sensitive information.
- Validate file uploads and external inputs.
- Keep dependencies updated.
- Review dependency vulnerabilities.

Never bypass existing security checks to simplify implementation.

---

## 9. File Organization and Maintainability

- Organize files by feature and responsibility.
- Avoid oversized components and functions.
- Avoid arbitrary line-count restrictions.
- Keep related functionality together.
- Avoid creating excessive small files.
- Maintain consistent import structures.
- Avoid circular dependencies.
- Remove obsolete code after verification.
- Use clear and predictable naming conventions.
- Keep configuration separate from business logic.

Optimize for maintainability rather than minimum line count.

---

## 10. Testing Standards

Maintain appropriate automated testing.

### Frontend
- Component tests.
- Custom hook tests.
- Utility function tests.
- Critical user workflow tests.

### Backend
- Unit tests.
- Service tests.
- API integration tests.
- Authentication and authorization tests.
- Validation and error-handling tests.

Before completing changes:
- Run relevant automated tests.
- Verify affected functionality.
- Check API responses.
- Check edge cases.
- Test error scenarios.
- Fix regressions.

Never remove or weaken existing tests simply to achieve passing results.

---

## 11. CI/CD Standards

Use GitHub Actions or the project's existing CI/CD platform.

### Continuous Integration Pipeline

Expected sequence:

1. Checkout repository.
2. Set up the required Node.js version.
3. Install dependencies using lockfiles.
4. Run ESLint.
5. Run automated tests.
6. Run dependency security checks.
7. Validate frontend production build.
8. Validate backend.
9. Check required environment configuration.
10. Report pipeline results.

### Continuous Deployment

- Deploy only after required CI checks pass.
- Use separate development, staging and production environments where applicable.
- Store credentials in secure CI/CD secrets.
- Never expose environment variables in logs.
- Use reproducible dependency installations.
- Validate deployment health.
- Support rollback where infrastructure allows it.

Do not assume that a successful local build guarantees a successful production deployment.

---

## 12. Code Formatting and Quality Tools

Use existing project tooling wherever possible.

Recommended tools:

- ESLint — Code quality.
- Prettier — Code formatting.
- Stylelint — CSS quality.
- SonarQube — Complexity, duplication and code smells.
- Vitest / Jest — Automated testing.
- Supertest — Backend API testing.
- GitHub Actions — CI/CD automation.

Avoid introducing duplicate tools or unnecessary dependencies.

---

## 13. Git and Collaboration Standards

- Use meaningful commit messages.
- Keep commits focused.
- Avoid unrelated file modifications.
- Review changes before committing.
- Never commit secrets or local environment files.
- Protect production branches.
- Use pull requests for significant changes.
- Require appropriate CI checks before merging.
- Keep changes easy to review and revert.

---

## 14. AI Agent Execution Workflow

Before making changes:

1. Inspect the project structure.
2. Understand existing implementation.
3. Identify affected modules and dependencies.
4. Review existing tests and scripts.
5. Identify risks and potential breaking changes.

During implementation:

1. Create a clear implementation plan.
2. Work incrementally.
3. Follow existing project conventions.
4. Keep changes focused.
5. Avoid unnecessary dependencies.
6. Preserve existing functionality.

After implementation:

1. Run lint checks.
2. Run relevant tests.
3. Run production builds.
4. Verify affected workflows.
5. Review changed files.
6. Report completed and pending work.

For large refactoring tasks, generate an audit report before modifying files.

Never perform a blind full-project rewrite.

---

## 15. Strict Non-Breaking Rules

Unless explicitly requested:

- Do not change existing UI/UX.
- Do not change application branding or design tokens.
- Do not break responsive layouts.
- Do not change API contracts.
- Do not modify database schemas unnecessarily.
- Do not remove existing features.
- Do not alter authentication behavior.
- Do not introduce unnecessary dependencies.
- Do not overwrite environment configurations.
- Do not remove working functionality.

Every refactoring must preserve existing business behavior.

---

## 16. Definition of Done

A task is complete only when:

- Implementation works as expected.
- Architecture remains consistent.
- No unnecessary duplication is introduced.
- Code follows established conventions.
- Relevant tests pass.
- Lint checks pass.
- Production builds succeed.
- Existing functionality remains intact.
- No known critical security regression is introduced.
- Required CI/CD checks pass.
- Important changes are documented.

If a check cannot be executed, clearly report it instead of claiming success.

---

## 17. Engineering Philosophy

Always prioritize:

1. Correctness over shortcuts.
2. Readability over cleverness.
3. Maintainability over minimum line count.
4. Reusability over duplication.
5. Simplicity over over-engineering.
6. Security over convenience.
7. Automated testing over assumptions.
8. Incremental refactoring over risky rewrites.
9. Backward compatibility over unnecessary changes.
10. Production reliability over quick fixes.

**Final Objective:**

Maintain a clean, modular, secure, scalable and production-ready SaaS application that developers can understand, test, extend and maintain efficiently.

Every code change must respect these engineering standards.