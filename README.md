# Pingvin Share X AI — Upcoming Changes & Release Roadmap

**Repository:** [Krak8/pingvin-share-x-AI](https://github.com/Krak8/pingvin-share-x-AI)  
**Document:** Proposed product and engineering roadmap  
**Status:** Planning baseline; not an implementation or release announcement  
**Current released version:** v0.3.0  
**Next planned version:** v0.4.0  
**Last updated:** 19 December 2026

> **Versioning correction:** v0.3.0 is already released. This plan covers six future feature releases, v0.4.0 through v0.9.0. None of the planned work should be represented as implemented, tested, merged, or deployed until verified.

## 1. Executive summary

The roadmap is deliberately split into six independently testable and deployable releases. Upload lifecycle safety comes first; governance and authorization foundations follow; user-facing share and paste capabilities build on those foundations; operations and integrations come later.

| Release | Focus | Main outcome | Relative scope |
|---|---|---|---|
| **v0.3.0** | Existing baseline | Already released; preserve current functionality | Released |
| **v0.4.0** | Reliable uploads | Persistent resumability, retries, integrity checks, safe temporary-data cleanup | Very large |
| **v0.5.0** | Security & governance | Audit logs, API-token lifecycle, quota enforcement and visibility | Large |
| **v0.6.0** | Share management | Bulk actions, analytics, file replacement and version history | Large |
| **v0.7.0** | Pastebin improvements | Expiry, visibility, access controls, revisions, safe rendering | Medium–large |
| **v0.8.0** | Operations & administration | Backup/restore, health dashboards, job visibility, retention, maintenance mode | Very large |
| **v0.9.0** | Integrations & identity | Nextcloud, Discord, Telegram, OIDC/SSO, Rclone workflows | Large |

**Deployment recommendation:** deploy each release independently after its acceptance tests pass. Do not combine all six into one production deployment.

## 2. Existing functionality to preserve

Preserve and regression-test existing share creation/downloads (including one-time downloads), paste creation/custom slugs/raw access/management, API tokens and scopes, curl upload and paste workflows, share embeds, webhooks and HMAC signatures, Prometheus metrics, admin file actions, image direct-link sizing, chunked uploads, configurable upload limits, local/S3 storage, LDAP/security hardening, and existing quota/share-limit/retention/ClamAV functionality.

This is a preservation checklist, not a claim that every item has been re-audited against the latest default branch. Before implementation, inspect current main and all open PRs. Existing functionality must be extended rather than duplicated. In particular, reuse existing storage quota, share-limit, retention, and malware-scanning mechanisms where their semantics are suitable.

## 3. Release dependency map

```mermaid
flowchart TD
  A["v0.4.0 — Upload reliability"] --> B["v0.5.0 — Security & governance"]
  B --> C["v0.6.0 — Share management"]
  C --> D["v0.7.0 — Pastebin improvements"]
  D --> E["v0.8.0 — Operations & administration"]
  E --> F["v0.9.0 — Integrations & identity"]
  A -. "durable jobs and storage lifecycle" .-> E
  B -. "authorization and audit foundation" .-> F
```

Work may overlap during development, but deployment should respect dependencies unless tests establish that a later stage is independent.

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

**Required tests:** refresh and resume; network disconnect/reconnect; duplicate and out-of-order chunks; two clients resuming one session; cleanup racing with writes/finalization; worker crash/retry; S3 multipart abort; local path traversal attempts; checksum mismatch; process restart; quota reservation and release; maximum-size uploads through browser/API/curl and supported reverse proxies.

## v0.5.0 — Security, auditability and governance

**Objective:** make administrative and security-sensitive actions traceable and give users/admins clearer control of credentials and storage consumption.

| Feature | Expected behavior | Acceptance criteria |
|---|---|---|
| Audit event foundation | Record actor, action, target, timestamp, outcome and safe metadata | Events are queryable and access-controlled |
| Security event coverage | Log login/security events, token create/revoke, share/paste changes, admin actions, settings changes and cleanup outcomes | Sensitive actions have attributable records |
| API-token lifecycle | Show created/last-used/expiry/revocation metadata | Token secret is shown only once and never stored/logged in plaintext |
| Token controls | Revoke, rotate, expiry warnings, optional IP restrictions and narrower scopes | Server enforces scope and restrictions on every endpoint |
| Quota governance | Reuse existing quota mechanisms; add reservations/reconciliation where needed | Concurrent uploads cannot oversubscribe quota |
| Usage visibility | Show storage usage, active shares/pastes and quota state | Users see only their data; admins have authorized global view |
| Audit retention/export | Configurable retention and controlled export | Export is permission-checked and secrets are redacted |

**Audit safety:** use an allowlist of metadata; never log passwords, bearer tokens, raw paste contents, webhook secrets, signed URLs, or other credentials. Define retention, pagination, and admin-only access. Audit writes must not expose private data through error messages.

## v0.6.0 — Share management and lifecycle

**Objective:** make large collections of shares and files easier to operate without weakening access controls.

| Feature | Expected behavior | Acceptance criteria |
|---|---|---|
| Bulk share actions | Select multiple shares for delete, expire, revoke or update | Each item is individually authorized and failures are reported |
| Share editing | Update expiry, password, recipients and notification options | Existing authorization semantics remain intact |
| File replacement | Replace a file while preserving share identity where supported | Atomic replacement; no partially published file |
| File version history | Retain configurable prior versions and allow authorized restore | Version access cannot bypass share permissions |
| Analytics | Downloads, bandwidth, activity and trends | Owner/admin-only; privacy-conscious aggregation |
| Share templates/clone | Reuse safe share settings | Secrets and recipients are not copied unintentionally |
| Export/reporting | Export selected share metadata | No private file contents or credentials in exports |

Separate analytics rollout from bulk management if query performance or privacy review requires it.

## v0.7.0 — Pastebin improvements

**Objective:** provide richer paste workflows while ensuring paste contents remain private and safely rendered.

| Feature | Expected behavior | Acceptance criteria |
|---|---|---|
| Expiry controls | Configurable expiry presets and custom expiry | Server enforces expiry for rendered and raw endpoints |
| Visibility modes | Public, unlisted and private modes | Authorization applies consistently to UI, API and raw route |
| Password protection | Optional password-gated paste access | Rate-limited verification; no secret leakage |
| Burn after reading | One-time view/download behavior | Atomic consume operation prevents concurrent bypass |
| Revisions | Edit history and diff between revisions | Only authorized users can inspect history |
| Safe Markdown | Sanitized rendering with strict URL policy | XSS test suite passes; raw endpoint remains clearly distinct |
| Syntax highlighting | Highlight supported languages safely | No execution of pasted code |
| Secret warnings | Detect likely credentials locally/on server | No external transmission of paste content by default |
| Size/retention controls | Configurable size and retention limits | Server-side validation and bounded resource use |

**Security gate:** use a maintained sanitizer, safe URL allowlist, content-security policy where appropriate, and tests for stored/reflected XSS, IDOR, cache leakage, raw/rendered authorization parity, and burn-after-read races.

## v0.8.0 — Operations and administration

**Objective:** make the service recoverable and operationally observable.

| Feature | Expected behavior | Acceptance criteria |
|---|---|---|
| Backup system | Back up database and required metadata/configuration | Backup is consistent and secrets are handled safely |
| Restore workflow | Restore into a clean test environment | Documented restore drill succeeds before production use |
| Storage health | Show backend status, capacity, object counts and failures | Health checks do not expose credentials |
| Background-job dashboard | Show queued/running/failed jobs, retries and duration | Admin-only; retry is safe and idempotent |
| Retention policies | Unified visibility over existing file/paste/session retention | Reuse existing settings; no duplicate cleanup engine |
| Maintenance mode | Block or limit user writes during maintenance | Admin recovery access remains available |
| Operational notifications | Alert on backup failures, storage errors and repeated cleanup failures | No sensitive payloads in notifications |
| Rate limiting | Apply documented limits to sensitive endpoints | Distributed deployment behavior is tested |

**Recovery gate:** backup is not complete until restore is tested. Document database consistency, object-storage coverage, encryption, key management, retention, and recovery objectives.

## v0.9.0 — Integrations and identity

**Objective:** connect common tools without weakening authorization or creating unsafe automation.

| Integration | Planned capability | Security requirements |
|---|---|---|
| Nextcloud | Import/export or share workflow integration | Scoped credentials; explicit user authorization |
| Discord | Share/paste notifications and optional bot workflow | Webhook secret protection; mention suppression; no content leakage |
| Telegram | Upload/share bot workflow | User binding, bot token protection, size/rate limits |
| OIDC/SSO | External login and group/role mapping | State, nonce, PKCE, issuer/audience validation, stable subject mapping |
| Rclone | Scriptable upload/download workflows | Scoped API tokens; documented config and revocation |

OIDC must retain an emergency local-admin recovery path. Never auto-link accounts solely because email addresses match. Integrations are opt-in and must not silently make private content public.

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
| v0.5.0 | High: sensitive audit data and authorization | Migrate schema; verify redaction and permissions before enabling UI |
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
| Quota race | Oversubscription | Atomic reservation and reconciliation |
| Audit log leaks secrets | Credential compromise | Metadata allowlist, redaction, secret-absence tests |
| Markdown XSS | Account/session compromise | Sanitizer, URL policy, CSP, security tests |
| Burn-after-read race | Privacy bypass | Atomic consume operation |
| Incomplete backup | Failed recovery | Restore drills and consistency checks |
| OIDC account-linking flaw | Account takeover | Stable subject mapping; explicit linking; state/nonce/PKCE |
| Analytics leaks private activity | Privacy breach | Owner/admin authorization and minimization |
| Duplicate background jobs | Double deletion/notifications | Idempotency and leases |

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

**Minimum regression matrix:** local and S3 storage; small through maximum-size files; browser/API/raw/curl uploads; Cloudflare Tunnel and reverse proxy limits; one-time/password/recipient/expiry shares; all token scopes and revocation; paste raw/rendered/private/expiry paths; image size links; webhook signatures and mention suppression; admin/non-admin paths; migrations against existing data.

**Release gates**
- Gate 1 — Code review: threat model, authorization and compatibility review.
- Gate 2 — CI: lint, type checks, unit and integration tests.
- Gate 3 — Security: dependency scan, static analysis, targeted abuse/race tests.
- Gate 4 — Performance: large files, concurrent uploads, cleanup load, analytics queries.
- Gate 5 — Release candidate: staging upgrade, restore and rollback rehearsal.
- Gate 6 — Production: release notes, image tag, migration instructions, monitoring and rollback plan.

## 9. Definition of done

A feature is not complete merely because code has been committed.

- [ ] Implemented on a dedicated branch/PR.
- [ ] Existing behavior and API compatibility reviewed.
- [ ] Server-side authorization enforced on every relevant endpoint.
- [ ] Inputs validated server-side; secrets excluded from logs and responses.
- [ ] Migrations tested against existing data and fresh installs.
- [ ] Local and S3 paths covered where applicable.
- [ ] Unit, integration, frontend build/type and security tests pass.
- [ ] Documentation/configuration examples updated.
- [ ] Upgrade, backup and rollback instructions provided.
- [ ] CI is green before merge.
- [ ] Release notes accurately state limitations and behavior.

## 10. Recommended implementation order

1. **v0.4.0:** upload-session persistence, resume/retry, checksums, cleanup worker and S3 multipart abort.
2. **v0.5.0:** audit foundation, token lifecycle, quota accounting and usage UI.
3. **v0.6.0:** share bulk actions, file replacement/version history and analytics.
4. **v0.7.0:** paste access controls, expiry/burn, safe rendering, revisions and secret warnings.
5. **v0.8.0:** durable job dashboard, storage health, backup/restore, maintenance mode and notifications.
6. **v0.9.0:** integrations and OIDC/SSO.

**Why six releases?** Upload lifecycle and cleanup are tightly coupled and should ship together. Audit/quota foundations precede richer analytics and integrations. Paste rendering/access control deserves a security-focused release. Backup/restore requires dedicated recovery testing. Integrations and SSO follow stable authorization and audit foundations.

## 11. Explicit non-goals and constraints

- No claim of zero vulnerabilities; use review, tests, least privilege and ongoing maintenance.
- No automatic public exposure of private shares or pastes.
- No cleanup based on client-provided filenames, paths or timestamps.
- No arbitrary shell execution for integrations or jobs.
- No deletion of completed user files during temporary-upload cleanup.
- No automatic account linking solely by matching email.
- No external transmission of paste contents for secret scanning by default.
- No production deployment until restore and rollback procedures are proven.

## 12. Release tracking

Update statuses only when supported by merged code and successful CI.

| Release | Implementation | Tests/CI | Staging | Production |
|---|---|---|---|---|
| v0.3.0 — Released baseline | Released | Historical CI | Existing release process | Released |
| v0.4.0 — Upload reliability | Not started | Not run | Not deployed | Not deployed |
| v0.5.0 — Governance | Not started | Not run | Not deployed | Not deployed |
| v0.6.0 — Share management | Not started | Not run | Not deployed | Not deployed |
| v0.7.0 — Paste enhancements | Not started | Not run | Not deployed | Not deployed |
| v0.8.0 — Operations | Not started | Not run | Not deployed | Not deployed |
| v0.9.0 — Integrations | Not started | Not run | Not deployed | Not deployed |

**Planning conclusion:** six upcoming feature releases (v0.4.0–v0.9.0) follow the already released v0.3.0. The abandoned-upload cleanup mechanism is part of v0.4.0, not a later housekeeping task.
