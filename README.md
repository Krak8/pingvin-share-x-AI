# Pingvin Share X AI — Upcoming Changes & Release Roadmap

**Repository:** [Krak8/pingvin-share-x-AI](https://github.com/Krak8/pingvin-share-x-AI)  
**Document:** Proposed product and engineering roadmap  
**Status:** Planning baseline; not an implementation or release announcement  
**Current released version:** v0.3.0  
**Next planned version:** v0.4.0  
**Last updated:** 19 December 2026

> **Versioning correction:** v0.3.0 is already released. This plan covers six future feature releases, v0.4.0 through v0.9.0. None of the planned work should be represented as implemented, tested, merged, or deployed until verified.

> **Open decisions:** items marked **[DECISION]** have a proposed default but need an owner's sign-off. Numeric targets are proposals, not measurements.

## 0. About the name and how this fork is built

"AI" in the repository name refers to the **development method**: this fork is written with AI coding assistance. It does **not** indicate AI features in the product. **No AI-powered product features are planned for v0.4.0–v0.9.0**, and none should be added without a new roadmap entry and a privacy review (see non-goals in section 11).

### AI-assisted development policy

Because code is AI-assisted, these rules apply to every roadmap item:

- **A human reviews and approves every PR.** The author of record is responsible for the change, regardless of how it was produced.
- **Status claims must be verifiable.** Tracking tables change only when code is merged and CI is green (see section 12). Do not mark anything done from a model's statement alone.
- **Tests are not self-certifying.** AI-written tests do not count toward a release gate unless a reviewer has confirmed they fail without the change and assert the intended behavior (security and race tests especially).
- **Verify every new dependency.** Confirm the package exists, is the intended one (guard against look-alike or invented names), is maintained, and passes the dependency scan before it is added.
- **Security-sensitive code gets a second look.** Authorization checks, cleanup/deletion logic, token handling, sanitizers and migrations require a reviewer who has read the code, not just the summary.
- **Check APIs against current docs.** Do not trust remembered library signatures; confirm against the installed version.
- **Never paste secrets, production data or private user content into AI tools.**

## 1. Executive summary

The roadmap is deliberately split into six independently testable and deployable releases. Upload lifecycle safety comes first; governance, authentication hardening and authorization foundations follow; user-facing share and paste capabilities build on those foundations; operations and integrations come later.

| Release | Focus | Main outcome | Relative scope |
|---|---|---|---|
| **v0.3.0** | Existing baseline | Already released; preserve current functionality | Released |
| **v0.4.0** | Reliable uploads | Persistent resumability, retries, integrity checks, safe temporary-data cleanup, minimal quota reservation | Very large |
| **v0.5.0** | Security & governance | Audit logs, API-token lifecycle, quota reconciliation and visibility, baseline rate limiting, 2FA, session management, safe content delivery, abuse handling | Large–very large |
| **v0.6.0** | Share management | Bulk actions, analytics, file replacement and version history | Large |
| **v0.7.0** | Pastebin improvements | Expiry, visibility, access controls, revisions, safe rendering | Medium–large |
| **v0.8.0** | Operations & administration | Backup/restore, health dashboards, job visibility, retention, maintenance mode, observability, privacy tooling | Very large |
| **v0.9.0** | Integrations & identity | Nextcloud, Discord, Telegram, OIDC/SSO, Rclone workflows | Large |

**Deployment recommendation:** deploy each release independently after its acceptance tests pass. Do not combine all six into one production deployment.

## 2. Existing functionality to preserve

Preserve and regression-test existing share creation/downloads (including one-time downloads), paste creation/custom slugs/raw access/management, API tokens and scopes, curl upload and paste workflows, share embeds, webhooks and HMAC signatures, Prometheus metrics, admin file actions, image direct-link sizing, chunked uploads, configurable upload limits, local/S3 storage, LDAP/security hardening, and existing quota/share-limit/retention/ClamAV functionality.

This is a preservation checklist, not a claim that every item has been re-audited against the latest default branch. Before implementation, inspect current main and all open PRs. Existing functionality must be extended rather than duplicated. In particular, reuse existing storage quota, share-limit, retention, and malware-scanning mechanisms where their semantics are suitable.

## 3. Release dependency map

v0.7.0 (Pastebin) does not depend on v0.6.0 (Share management). It depends on the rate limiting and audit foundations from v0.5.0. v0.6.0 and v0.7.0 may be developed in parallel and released in either order.

```mermaid
flowchart TD
  A["v0.4.0 — Upload reliability<br/>(incl. minimal quota reservation)"] --> B["v0.5.0 — Security & governance<br/>(audit, rate limiting, 2FA, sessions)"]
  B --> C["v0.6.0 — Share management"]
  B --> D["v0.7.0 — Pastebin improvements"]
  C --> E["v0.8.0 — Operations & administration"]
  D --> E
  E --> F["v0.9.0 — Integrations & identity"]
  A -. "durable jobs and storage lifecycle" .-> E
  B -. "authorization and audit foundation" .-> F
```

Work may overlap during development, but deployment should respect dependencies unless tests establish that a later stage is independent.

## 3a. Architecture decisions

These decisions block several releases. Each has a proposed default; confirm or change before v0.4.0 starts.

| Topic | Question | Proposed default | Status |
|---|---|---|---|
| Durable jobs | What backs the cleanup worker and later job dashboard? | A database-backed job table with leases (claimed-by, lease-expiry, attempt count), polled by a worker. No new infrastructure for the default deployment. | **[DECISION]** |
| Database | Is single-instance SQLite a supported default for v0.4–v0.9, or is a server database required for multi-instance? | Verify what `main` uses today. Document the supported topologies; if SQLite is the default, state that multi-instance deployments require a server database and that rate-limit and lease logic must work in both. | **[DECISION]** |
| Feature flags | How are "behind flags" implemented? | Reuse the existing settings model: one boolean setting per major feature, default off for destructive features (cleanup deletion, bulk delete, burn-after-read). | **[DECISION]** |
| Migration rollback | How is a bad schema migration reversed? | Additive migrations only within a release (new tables/nullable columns); destructive changes are deferred one release. Take and verify a backup before upgrade; document the restore as the rollback path. | **[DECISION]** |
| Upstream relationship | Does this fork track upstream Pingvin Share? | Decide between "periodic merge from upstream", "cherry-pick security fixes only", or "hard fork". Record the choice and who owns syncing. | **[DECISION]** |
| Versioning | What does a 0.x number promise? | Minor releases may change config/API, with a one-release deprecation notice and a release-note entry for any breaking change to API tokens, scopes or webhook payloads. | **[DECISION]** |

# 4. Detailed release plan

## v0.4.0 — Reliable and resumable uploads

**Priority:** Critical  
**Objective:** uploads survive browser refreshes, temporary network loss, and recoverable server restarts without restarting from zero.

| Feature | Expected behavior | Acceptance criteria |
|---|---|---|
| Persistent upload sessions | Store owner, destination, expected size, chunk configuration, state, timestamps and expiry | Session can be resumed after refresh and re-authentication |
| Resume after interruption | Client queries accepted chunks and sends only missing chunks | No duplicate/corrupt chunks; final size and checksum match |
| Retry/backoff | Bounded exponential backoff with jitter for transient failures | Auth/validation failures are not retried forever |
| Pause/resume/cancel | Explicit controls with server-confirmed state | Cancel removes temporary data only after cancellation is acknowledged |
| Accurate progress | Show confirmed bytes, total, speed and ETA | Progress reflects server acknowledgements |
| Integrity verification | SHA-256 for completed file and/or chunks | Mismatch fails closed; corrupt file is never published |
| API checksum | API clients can provide expected checksum | Invalid checksum receives a clear error |
| Abandoned-session cleanup | Durable worker removes expired incomplete sessions | Active/finalizing sessions are never deleted |
| S3 multipart cleanup | Track and abort expired multipart uploads | Idempotent abort; completed objects remain untouched |
| Admin configuration | Expose retention, cleanup cadence, retry policy and limits | Server validates bounds; existing configuration authority is respected |
| Minimal quota reservation | Reserve the declared upload size against the owner's existing quota when a session is created; release on completion, cancel, failure or expiry | Concurrent sessions cannot exceed quota; reservation is released by cleanup; existing quota semantics unchanged |
| Structured cleanup logging | Cleanup outcomes written to structured server logs with no secrets or client paths | Logs are sufficient to diagnose a failed cleanup before the v0.5.0 audit log exists |

**Scope note:** v0.4.0 covers quota *reservation and release* only. Reconciliation, drift repair and usage visibility remain in v0.5.0.

### Upload residue cleanup — mandatory part of v0.4.0

**Proposed default retention:** 24 hours for abandoned incomplete sessions, configurable by an administrator. Confirm the default through operational testing before release.

| Session state | Cleanup behavior |
|---|---|
| Created / no chunks | Delete after expiry |
| Uploading / recently active | Keep; refresh activity timestamp after each accepted chunk |
| Paused | Keep until configured expiry |
| Finalizing | Never delete through ordinary stale-session cleanup; use a separate recovery/lease timeout |
| Completed | Preserve final object; remove temporary chunks/metadata only after successful finalization |
| Failed | Retain briefly for diagnosis, then apply failure-retention policy |
| Cancelled | Remove temporary data after cancellation is acknowledged |
| Expired | Remove session temporary data and associated incomplete multipart upload |

**Required safeguards**
- Use a transactional state transition or lease/lock so cleanup cannot race with chunk acceptance or finalization.
- Re-check state and last-activity timestamp immediately before deletion.
- Delete only within a server-generated temporary prefix; never trust client-supplied paths or object keys.
- Verify session ownership and storage backend before acting.
- Make file deletion and S3 multipart abort idempotent; retry transient failures.
- Never delete the final destination object during temporary-session cleanup.
- Record cleanup outcomes and failures; bound batch size and concurrency.
- Prefer dry-run/preview before enabling deletion in production.
- Use a durable background job, not only an in-process timer.
- Validate retention and concurrency limits; prevent unsafe zero-retention or unbounded-concurrency settings.

### Upload lifecycle

```mermaid
stateDiagram-v2
  [*] --> Created
  Created --> Uploading: first accepted chunk
  Uploading --> Paused: pause or interruption
  Paused --> Uploading: resume
  Uploading --> Finalizing: all chunks acknowledged
  Finalizing --> Completed: integrity and storage commit succeed
  Uploading --> Failed: permanent error
  Paused --> Cancelled: cancel
  Uploading --> Cancelled: cancel
  Created --> Expired: retention elapsed
  Paused --> Expired: retention elapsed
  Failed --> Expired: failure retention elapsed
  Completed --> [*]
  Cancelled --> [*]
  Expired --> [*]
```

**Required tests:** refresh and resume; network disconnect/reconnect; duplicate and out-of-order chunks; two clients resuming one session; cleanup racing with writes/finalization; worker crash/retry; S3 multipart abort; local path traversal attempts; checksum mismatch; process restart; concurrent sessions racing for the last bytes of quota; reservation released on every terminal state; reservation surviving a process restart; maximum-size uploads through browser/API/curl and supported reverse proxies.

## v0.5.0 — Security, auditability and governance

**Objective:** make security-sensitive actions traceable, harden authentication, and give users/admins clearer control of credentials and storage consumption.

| Feature | Expected behavior | Acceptance criteria |
|---|---|---|
| Audit event foundation | Record actor, action, target, timestamp, outcome and safe metadata | Events are queryable and access-controlled |
| Security event coverage | Log login/security events, token create/revoke, share/paste changes, admin actions, settings changes, cleanup outcomes (backfilling the v0.4.0 structured logs), and the 2FA/session/takedown events below | Sensitive actions have attributable records |
| API-token lifecycle | Show created/last-used/expiry/revocation metadata | Token secret is shown only once and never stored/logged in plaintext |
| Token controls | Revoke, rotate, expiry warnings, optional IP restrictions and narrower scopes | Server enforces scope and restrictions on every endpoint |
| Quota governance | Extend the v0.4.0 reservation with reconciliation and drift repair; reuse existing quota mechanisms | Concurrent uploads cannot oversubscribe quota; drift is detected and repaired |
| Usage visibility | Show storage usage, active shares/pastes and quota state | Users see only their data; admins have authorized global view |
| Audit retention/export | Configurable retention and controlled export | Export is permission-checked and secrets are redacted |
| Baseline rate limiting | Limits on login, share-password, token, and (in v0.7.0) paste-password endpoints, keyed by IP and by account/target | Brute force is throttled; limits work in the supported deployment topology (see section 3a); behind a reverse proxy the real client IP is used only from a configured trusted proxy |
| Two-factor authentication | TOTP with recovery codes; WebAuthn/passkeys as a stretch goal | Recovery codes shown once and stored hashed; admin can reset a locked-out user; audit events for enroll/disable/reset |
| Session management | List active sessions, revoke one or all, forced logout on password change | Revocation takes effect on the next request |
| Password policy | Server-enforced minimum length and breached/common-password check | Policy applies to creation, change and reset |
| Safe delivery of user content | Serve downloads with `Content-Disposition`, correct `Content-Type` and `X-Content-Type-Options: nosniff`; force download for HTML/SVG/script-capable types | Uploaded HTML/SVG cannot execute in the app's origin; previews (if added later) use a sandboxed or separate origin |
| App-wide security headers | CSP, frame-ancestors, referrer policy, HSTS guidance | Headers present on all routes; documented proxy interaction |
| Abuse reporting and takedown | Report link on public shares; admin queue to disable or remove a share with a recorded reason | Reports are rate-limited; takedown is audited; reporter data is minimized |
| Scan coverage | Any new path that stores file content (replacement, version restore, import) goes through the existing malware scanning | Documented coverage matrix; no bypass path |
| Webhook/integration egress safety | Block requests to private, loopback and link-local addresses; limit redirects and response size; optional allowlist | SSRF test suite passes, including DNS-rebinding cases |

**Audit safety:** use an allowlist of metadata; never log passwords, bearer tokens, raw paste contents, webhook secrets, signed URLs, or other credentials. Define retention, pagination, and admin-only access. Audit writes must not expose private data through error messages.

**Consider splitting:** if scope proves too large, ship audit/token/quota work as v0.5.0 and authentication hardening (2FA, sessions, password policy) as a follow-up minor release. Baseline rate limiting must land before v0.7.0 either way.

## v0.6.0 — Share management and lifecycle

**Objective:** make large collections of shares and files easier to operate without weakening access controls.

**Depends on:** v0.5.0. May be developed in parallel with v0.7.0.

| Feature | Expected behavior | Acceptance criteria |
|---|---|---|
| Bulk share actions | Select multiple shares for delete, expire, revoke or update | Each item is individually authorized and failures are reported |
| Share editing | Update expiry, password, recipients and notification options | Existing authorization semantics remain intact |
| File replacement | Replace a file while preserving share identity where supported | Atomic replacement; no partially published file |
| File version history | Retain configurable prior versions and allow authorized restore | Version access cannot bypass share permissions |
| Version quota accounting | Retained prior versions count toward the owner's quota unless an admin setting says otherwise | Quota page distinguishes current vs. retained-version usage |
| Version pruning | Configurable maximum versions and age; pruning is a durable job | Pruning never removes the current version; deletion is idempotent and audited |
| Scan-on-replace | Replacement and restore are scanned before publication | Infected replacement is rejected and the old file stays live |
| Analytics | Downloads, bandwidth, activity and trends | Owner/admin-only; privacy-conscious aggregation |
| Share templates/clone | Reuse safe share settings | Secrets and recipients are not copied unintentionally |
| Export/reporting | Export selected share metadata | No private file contents or credentials in exports |

Separate analytics rollout from bulk management if query performance or privacy review requires it. Analytics must not add per-request writes that slow downloads; prefer batched or aggregated counters.

## v0.7.0 — Pastebin improvements

**Objective:** provide richer paste workflows while ensuring paste contents remain private and safely rendered.

**Depends on:** v0.5.0 (rate limiting and audit foundation). May be developed in parallel with v0.6.0.

| Feature | Expected behavior | Acceptance criteria |
|---|---|---|
| Expiry controls | Configurable expiry presets and custom expiry | Server enforces expiry for rendered and raw endpoints |
| Visibility modes | Public, unlisted and private modes | Authorization applies consistently to UI, API and raw route |
| Password protection | Optional password-gated paste access | Uses the baseline rate limiting delivered in v0.5.0; no secret leakage |
| Burn after reading | One-time view/download behavior | Atomic consume operation prevents concurrent bypass |
| Revisions | Edit history and diff between revisions | Only authorized users can inspect history |
| Safe Markdown | Sanitized rendering with strict URL policy | XSS test suite passes; raw endpoint remains clearly distinct |
| Syntax highlighting | Highlight supported languages safely | No execution of pasted code |
| Secret warnings | Detect likely credentials locally/on server | No external transmission of paste content by default |
| Size/retention controls | Configurable size and retention limits | Server-side validation and bounded resource use |

**Security gate:** use a maintained sanitizer, safe URL allowlist, content-security policy where appropriate, and tests for stored/reflected XSS, IDOR, cache leakage, raw/rendered authorization parity, and burn-after-read races.

## v0.8.0 — Operations and administration

**Objective:** make the service recoverable and operationally observable.

**Depends on:** v0.6.0 and v0.7.0 (or whichever of them ships first, if the other is deferred), plus the durable job foundation from v0.4.0.

| Feature | Expected behavior | Acceptance criteria |
|---|---|---|
| Backup system | Back up database and required metadata/configuration | Backup is consistent and secrets are handled safely |
| Restore workflow | Restore into a clean test environment | Documented restore drill succeeds before production use |
| Storage health | Show backend status, capacity, object counts and failures | Health checks do not expose credentials |
| Background-job dashboard | Show queued/running/failed jobs, retries and duration | Admin-only; retry is safe and idempotent |
| Retention policies | Unified visibility over existing file/paste/session retention | Reuse existing settings; no duplicate cleanup engine |
| Maintenance mode | Block or limit user writes during maintenance | Admin recovery access remains available |
| Operational notifications | Alert on backup failures, storage errors and repeated cleanup failures | No sensitive payloads in notifications |
| Rate-limit extensions | Extend the v0.5.0 limits: per-endpoint tuning, admin visibility, distributed behavior | Distributed deployment behavior is tested |
| Observability | Structured logs; extend existing Prometheus metrics to uploads, cleanup, jobs and backups; optional tracing | Every new background job exposes success/failure counts and duration, with no secrets in labels |
| Privacy tooling | User data export and account deletion, with an admin-visible record of what was deleted | Deletion handles shares, pastes, tokens, versions and audit-log references according to a documented policy |

**Recovery gate:** backup is not complete until restore is tested. Document database consistency, object-storage coverage, encryption, key management, retention, and recovery objectives (RTO/RPO). **[DECISION: set RTO/RPO targets.]**

## v0.9.0 — Integrations and identity

**Objective:** connect common tools without weakening authorization or creating unsafe automation.

| Integration | Planned capability | Security requirements |
|---|---|---|
| Nextcloud | Import/export or share workflow integration | Scoped credentials; explicit user authorization |
| Discord | Share/paste notifications and optional bot workflow | Webhook secret protection; mention suppression; no content leakage |
| Telegram | Upload/share bot workflow | User binding, bot token protection, size/rate limits |
| OIDC/SSO | External login and group/role mapping | State, nonce, PKCE, issuer/audience validation, stable subject mapping |
| Rclone | Scriptable upload/download workflows | Scoped API tokens; documented config and revocation |

OIDC must retain an emergency local-admin recovery path. Never auto-link accounts solely because email addresses match. Integrations are opt-in and must not silently make private content public. All outbound integration requests use the egress safety controls from v0.5.0. Group/role mapping has no consumer until roles and teams exist (see backlog, section 10a).

## 5. Configuration and compatibility principles

- Operational limits intended to be configurable must use the existing settings model, not hardcoded UI/business-logic values.
- Validate numeric ranges and cross-setting constraints on the server.
- Preserve protocol-level hard limits even when administrators configure lower limits (for example, S3 multipart's 10,000-part maximum).
- Respect the project's existing YAML/database configuration authority.
- Existing installations receive safe defaults without silently changing storage behavior.
- Audit settings changes; never expose secrets through API responses, logs, metrics, or frontend state.
- Document restart requirements for settings that cannot be applied dynamically.
- Add migrations only for genuinely new data; test fresh install and upgrade paths.

## 6. Release sizing, risk and rollout

| Release | Risk | Rollout recommendation |
|---|---|---|
| v0.4.0 | High: data integrity and cleanup races | Feature flag; staging soak; cleanup dry-run first; gradually enable bounded cleanup |
| v0.5.0 | High: sensitive audit data, authentication and authorization | Migrate schema; verify redaction and permissions before enabling UI; stage 2FA enforcement as opt-in first |
| v0.6.0 | Medium–high: destructive bulk operations and analytics privacy | Start with limited actions; confirm per-item authorization and audit trail |
| v0.7.0 | High: XSS and privacy | Ship only after sanitizer, raw/rendered parity and race tests pass |
| v0.8.0 | Very high: recovery/data loss | Prove backup and restore in staging before production |
| v0.9.0 | High: identity and external credentials | Opt-in integrations; staged SSO with local-admin recovery |

**Deployment stages for every release**
1. Development behind flags/settings where practical.
2. CI: unit, integration, migration, authorization, security and regression tests.
3. Staging: upgrade from the previous supported release using production-like storage.
4. Canary: enable for administrators or a small test cohort.
5. General availability after error rates and metrics remain healthy.
6. Post-release monitoring and a documented rollback plan.

## 7. Risk register

| Risk | Impact | Mitigation |
|---|---|---|
| Cleanup deletes active upload | Data loss | Transaction/lease checks, dry-run, race tests |
| S3 multipart residue remains | Storage cost | Track upload IDs; explicitly abort expired uploads |
| Resume-session hijacking | Unauthorized writes | Bind session to owner/token; unguessable IDs; authorize every chunk |
| Checksum mismatch | Corrupt file published | Verify before final commit; fail closed |
| Quota race | Oversubscription | Atomic reservation (v0.4.0) and reconciliation (v0.5.0) |
| Audit log leaks secrets | Credential compromise | Metadata allowlist, redaction, secret-absence tests |
| Markdown XSS | Account/session compromise | Sanitizer, URL policy, CSP, security tests |
| Uploaded HTML/SVG executes in app origin | Account/session compromise | Forced download, nosniff, correct content types, sandboxed/separate origin for previews |
| Burn-after-read race | Privacy bypass | Atomic consume operation |
| Incomplete backup | Failed recovery | Restore drills and consistency checks |
| OIDC account-linking flaw | Account takeover | Stable subject mapping; explicit linking; state/nonce/PKCE |
| Analytics leaks private activity | Privacy breach | Owner/admin authorization and minimization |
| Duplicate background jobs | Double deletion/notifications | Idempotency and leases |
| Brute force on logins/share passwords | Account or content compromise | Baseline rate limiting, 2FA, session revocation |
| SSRF via webhooks/integrations | Internal network exposure | Egress controls: private-range blocking, redirect/size limits, allowlist |
| 2FA lockout | Users or admins locked out | Hashed recovery codes; admin reset path; audited |
| Defects or invented dependencies in AI-written code | Vulnerabilities, supply-chain risk | AI-assisted development policy (section 0): human review, verified tests, dependency checks |

## 8. Testing strategy and release gates

| Test layer | Required coverage |
|---|---|
| Unit | State transitions, checksums, expiry, permissions, sanitization |
| Integration | Database transactions, local storage, S3 multipart lifecycle, job retries |
| API | Authentication, authorization, validation, scopes, quotas, error handling |
| Browser/E2E | Upload pause/resume, share management, paste rendering, admin workflows |
| Security | IDOR, XSS, CSRF, SSRF, path traversal, races, secret leakage, rate-limit bypass |
| Migration | Fresh install, supported upgrade, restore/rollback rehearsal |
| Load | Concurrent large uploads, job pressure, analytics query load |
| Recovery | Restart during upload/finalization, worker crash, failed backup/restore |

**Baseline audit (before v0.4.0 starts):** one-time review of the current test suite and CI on `main` (coverage, flaky tests, missing integration/E2E harness), so test-infrastructure work is scoped up front rather than discovered mid-release.

**Minimum regression matrix:** local and S3 storage; small through maximum-size files; browser/API/raw/curl uploads; Cloudflare Tunnel and reverse proxy limits; one-time/password/recipient/expiry shares; all token scopes and revocation; paste raw/rendered/private/expiry paths; image size links; webhook signatures and mention suppression; admin/non-admin paths; migrations against existing data.

**Release gates**
- Gate 1 — Code review: threat model, authorization and compatibility review.
- Gate 2 — CI: lint, type checks, unit and integration tests.
- Gate 3 — Security: dependency scan, static analysis, targeted abuse/race tests.
- Gate 4 — Performance: large files, concurrent uploads, cleanup load, analytics queries.
- Gate 5 — Release candidate: staging upgrade, restore and rollback rehearsal.
- Gate 6 — Production: release notes, image tag, migration instructions, monitoring and rollback plan.

## 8a. Success metrics (proposed targets)

Targets are starting proposals; replace with figures from staging and load tests.

| Release | Metric | Proposed target |
|---|---|---|
| v0.4.0 | Interrupted uploads that resume to a verified file (fault-injection tests) | ≥ 99% |
| v0.4.0 | Active or finalizing sessions deleted by cleanup | 0 |
| v0.4.0 | Orphaned temp data / multipart uploads after retention + one cleanup cycle | 0 in staging soak |
| v0.5.0 | Secrets found in audit log and logs by the secret-absence test | 0 |
| v0.5.0 | Quota oversubscription in concurrent-upload test | 0 bytes |
| v0.6.0 | Bulk action: items with correct per-item authorization result | 100% |
| v0.7.0 | XSS test suite and burn-after-read race test | All pass |
| v0.8.0 | Restore drill: restore time vs. documented objective | Meets recorded RTO/RPO **[DECISION]** |
| v0.9.0 | OIDC test matrix (state, nonce, PKCE, issuer/audience, account linking) | All pass |

## 9. Definition of done

A feature is not complete merely because code has been committed.

- [ ] Implemented on a dedicated branch/PR.
- [ ] Reviewed by a human who has read the code (see section 0).
- [ ] Existing behavior and API compatibility reviewed.
- [ ] Server-side authorization enforced on every relevant endpoint.
- [ ] Inputs validated server-side; secrets excluded from logs and responses.
- [ ] Migrations tested against existing data and fresh installs.
- [ ] Local and S3 paths covered where applicable.
- [ ] Unit, integration, frontend build/type and security tests pass.
- [ ] AI-written tests confirmed to fail without the change and to assert the intended behavior.
- [ ] New dependencies verified as real, intended, maintained and scanned.
- [ ] Documentation/configuration examples updated.
- [ ] Upgrade, backup and rollback instructions provided.
- [ ] CI is green before merge.
- [ ] Release notes accurately state limitations and behavior.

## 10. Recommended implementation order

1. **v0.4.0:** upload-session persistence, resume/retry, checksums, minimal quota reservation, cleanup worker and S3 multipart abort.
2. **v0.5.0:** audit foundation, token lifecycle, quota reconciliation and usage UI, baseline rate limiting, 2FA and sessions, safe content delivery, abuse handling.
3. **v0.6.0 and v0.7.0 (parallel or either order):** share bulk actions, file replacement/version history and analytics; paste access controls, expiry/burn, safe rendering, revisions and secret warnings.
4. **v0.8.0:** durable job dashboard, storage health, backup/restore, maintenance mode, notifications, observability and privacy tooling.
5. **v0.9.0:** integrations and OIDC/SSO.

**Why six releases?** Upload lifecycle and cleanup are tightly coupled and should ship together. Audit, quota and authentication foundations precede richer analytics and integrations. Paste rendering/access control deserves a security-focused release. Backup/restore requires dedicated recovery testing. Integrations and SSO follow stable authorization and audit foundations.

## 10a. Unscheduled backlog (not committed)

Candidates to consider after v0.9.0, or to slot into earlier releases if capacity allows. None of these are planned work.

- **Previews and thumbnails** for images, PDF, audio and video (only after the safe-delivery work in v0.5.0).
- **Folder upload and zip download** of multi-file shares.
- **Notifications:** share-expiry reminders and activity emails.
- **Roles and teams:** groups/organizations and fine-grained roles (OIDC group mapping in v0.9.0 has no consumer without this).
- **Branding, i18n and accessibility:** custom branding, translations, an accessibility audit, PWA/mobile polish.
- **Developer experience:** published OpenAPI spec, webhook event catalog, official CLI/SDK.
- **Deployment:** Helm chart / Kubernetes guidance and a documented multi-instance topology.
- **Storage:** encryption-at-rest guidance; optional deduplication.

## 11. Explicit non-goals and constraints

- No claim of zero vulnerabilities; use review, tests, least privilege and ongoing maintenance.
- No automatic public exposure of private shares or pastes.
- No cleanup based on client-provided filenames, paths or timestamps.
- No arbitrary shell execution for integrations or jobs.
- No deletion of completed user files during temporary-upload cleanup.
- No automatic account linking solely by matching email.
- No external transmission of paste contents for secret scanning by default.
- No AI-powered product features in v0.4.0–v0.9.0. "AI" in the repository name refers to AI-assisted development only.
- No sending user content (files, pastes, metadata) to third-party AI services.
- No production deployment until restore and rollback procedures are proven.

## 12. Release tracking

Update statuses only when supported by merged code and successful CI.

| Release | Implementation | Tests/CI | Staging | Production | Tracking issue / milestone | Owner |
|---|---|---|---|---|---|---|
| v0.3.0 — Released baseline | Released | Historical CI | Existing release process | Released | n/a | n/a |
| v0.4.0 — Upload reliability | Not started | Not run | Not deployed | Not deployed | TBD | TBD |
| v0.5.0 — Governance & security | Not started | Not run | Not deployed | Not deployed | TBD | TBD |
| v0.6.0 — Share management | Not started | Not run | Not deployed | Not deployed | TBD | TBD |
| v0.7.0 — Paste enhancements | Not started | Not run | Not deployed | Not deployed | TBD | TBD |
| v0.8.0 — Operations | Not started | Not run | Not deployed | Not deployed | TBD | TBD |
| v0.9.0 — Integrations | Not started | Not run | Not deployed | Not deployed | TBD | TBD |

**Planning conclusion:** six upcoming feature releases (v0.4.0–v0.9.0) follow the already released v0.3.0. The abandoned-upload cleanup mechanism is part of v0.4.0, not a later housekeeping task.
