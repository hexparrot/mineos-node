# MineOS HTTP API and MCP roadmap

Build a versioned JSON API that lets a remote client discover, inspect, and manage MineOS servers. Use that API as the contract for a separate Model Context Protocol (MCP) server. Deliver read-only access first, then add lifecycle controls, backups, provisioning, and higher-impact administration in stages.

## Starting point

- `webui.js` exposes `/api/:server_name/:command` and `/admin/command`. Both use the web UI session, require a known server, and end the HTTP response before the operation finishes. They provide neither a result body nor reliable HTTP errors for command failures.
- `server.js` dispatches HTTP commands by looking up method names on the server instance. The web UI uses Socket.IO for server discovery, live status, reads, and host-level operations such as creating and importing servers. Some operations have different checks depending on the dispatch path.
- `mineos.js` owns most per-server operations. `auth.js` handles platform login and group membership. Preserve the behavior operators rely on and make authorization consistent across transports.

## Delivery order

| Phase | Deliverable | Ready when |
| --- | --- | --- |
| 0 | Inventory callers and define the authorization model | Each action has an explicit input schema, permission, target scope, expected side effects, and error behavior. Document legacy behavior before changing it. |
| 1 | Read-only `/api/v1` with scoped service credentials | A remote client can discover its servers, read status, and list backups. Credentials can be rotated and revoked. Tests verify isolation between server groups. |
| 2 | Lifecycle and backup operations | A caller can start, stop, restart, or back up a server, track completion, and safely retry after a network failure. Conflicting operations produce a predictable result. |
| 3 | MCP adapter and end-to-end pilot | An MCP client can list servers, obtain status, and perform explicitly enabled lifecycle operations for servers in its scope. |
| 4 | Provisioning, configuration, and recovery | Creation, import, configuration changes, scheduling, restore, and deletion have explicit policies, validation, audits, and documented failure recovery. |
| 5 | Deployment and migration | Publish the contract and compatibility window. Add identity federation, event streaming, or fleet support when there is an operator need. |

## HTTP API surface

The endpoints below are proposals. Use a stable server identifier. Start with the existing server name if the first release leaves names fixed. Introduce a persistent identifier before offering rename or cross-host migration. Require access to the target server on every request, including status, event subscriptions, and job results.

| Area | Proposed endpoints under `/api/v1` | Phase |
| --- | --- | --- |
| Identity and discovery | `GET /me`, `GET /capabilities`, `GET /servers`, `GET /servers/{id}` | 1 |
| Status and inventory | `GET /servers/{id}/status`, `GET /servers/{id}/backups`, `GET /servers/{id}/archives` | 1 |
| Basic operations | `POST /servers/{id}/actions/{action}` with `start`, `stop`, or `restart` as explicitly registered actions. `POST /servers/{id}/backups`, `POST /servers/{id}/archives`, `GET /jobs/{jobId}`. | 2 |
| Provisioning and profiles | `POST /servers`, `POST /imports`, `GET /profiles`, `POST /profiles/{id}/downloads`, `POST /servers/{id}/actions/apply-profile` | 4 |
| Configuration and schedules | `GET` and `PATCH /servers/{id}/config`, `GET` and `PATCH /servers/{id}/properties`, and list, create, update, or delete under `/servers/{id}/schedules` | 4 |
| Logs and diagnostics | `GET /servers/{id}/logs` with bounded cursors, plus health and readiness endpoints with minimal public output. Consider separately authorized host metrics. | 4 |
| Recovery and destructive operations | Explicit restore and prune actions, archive deletion, server deletion, and force-stop. Treat ownership changes and bulk actions as separately permissioned operations. | 4 |
| Events and optional integrations | Server-sent events for status and job completion. Consider separately scoped audit reads and artifact exports, a curated set of console actions, and fleet discovery based on demand. | 5 |

### Contract and execution

- Publish OpenAPI with request and response examples. Validate JSON bodies and query parameters, cap request and response sizes, and reject unknown write fields. Use structured problem responses with stable error codes and request IDs. Document `401`, `403`, `404`, `409`, `422`, `429`, and server failure behavior. Choose a consistent response for inaccessible server IDs to avoid leaking inventory.
- Apply authorization before filtering or paginating results. Bound list sizes, provide a stable cursor, and document status freshness and the difference between process state and Minecraft readiness. Treat unknown or stale status explicitly.
- Route new endpoints through an explicit action registry and a shared service layer that reuses `mineos.js`. Bring existing web UI and legacy checks into the shared policy where feasible. Keep raw method dispatch out of the versioned API. Validate file references, download sources, and configuration options at the service boundary. Use archive and profile IDs in client requests.
- Return `202 Accepted`, a job ID, and a status URL for long operations. Define queued, running, succeeded, and failed states. Add cancellation only where the worker can safely honor it. Report postconditions, such as whether a start reached readiness. Persist job state when a restart would otherwise make an outcome ambiguous, and reconcile interrupted work before retrying it.
- Support idempotency keys for writes that clients may retry. Bind each key to the caller, target, operation, and normalized request. Serialize conflicting changes per server, bound worker concurrency, and use revision checks for configuration updates. Define what state remains after a partial failure and how an operator can recover it.
- Tie request, job, and audit records together. Capture actor, action, target, outcome, and timing. Redact credentials and sensitive configuration or log content. Track request failures, queue depth, and job duration. Document how to disable external writes during an incident.

## Authentication and authorization

| Option | Fit and trade-offs |
| --- | --- |
| Scoped service tokens | Recommended first release. Issue a separate credential per integration with a server allowlist, explicit scopes, expiration, rotation, and immediate revocation. Store token verifiers with established library primitives and show the secret once. Use HTTPS and support deployment secret stores. |
| Personal access tokens | Useful when scripts should inherit one operator's access. Bound the token to the operator's current permissions and revoke it when the account loses access. Consider a self-service UI after the administrative workflow exists. |
| OIDC and OAuth | Useful for SSO, delegated user identity, or short-lived machine credentials. Use the deployment's identity provider and established validation libraries. Map issuer and subject to a local principal and verify the audience, expiry, and scopes. Keep MineOS resource authorization authoritative. |
| Mutual TLS or a private local integration | Useful for tightly controlled deployments. Consider mTLS at a trusted proxy or a Unix socket on the host when deployment permits. Treat this as an identity or transport control and still enforce action and server permissions. |
| Web UI session | Retain for browser compatibility during migration. Protect cookie-authenticated writes with CSRF checks. Review secure cookie attributes, login throttling, session renewal and expiry, and logout invalidation. Use a shared session store only if the deployment needs persistence or multiple instances. |

- Start with scopes such as `servers:read`, `servers:lifecycle`, `backups:write`, and `servers:provision`. Treat destructive operations, console access, credential management, and host-wide actions as separate grants. Combine token scope with server access. Filter discovery by the same policy used for direct access.
- Keep service principals separate from operating-system users. Resolve the server owner or execution identity on the backend. Avoid accepting raw UIDs or GIDs for normal provisioning. Review how existing OS groups and creator settings map to roles before rolling out changes to legacy installations.
- Review the current PAM, shadow, and POSIX fallback behavior. Make fallback an explicit platform choice and distinguish an unavailable backend from an authentication rejection. Validate account disablement and revocation across sessions, tokens, and job execution. Keep an upgrade path for Linux, BSD, and rootless installations.
- Review the boundary between the network-facing process and privileged filesystem operations. Consider a narrowly scoped worker and process isolation as a later architecture change. Document listener binding, trusted-proxy configuration, TLS, and token recovery or rotation in container deployments.

## MCP integration

- Start with a separate adapter using an official MCP SDK and a configured MineOS base URL. A local stdio adapter can retrieve its scoped MineOS token from deployment secrets. Consider remote Streamable HTTP after identifying the clients that need it.
- Begin with tools such as `list_servers`, `get_server_status`, `list_backups`, and `get_job`. Add `start_server`, `stop_server`, `restart_server`, and `create_backup` once the writes and job contract are stable. Give each tool typed inputs and outputs, bounded results, and clear descriptions. Further tools can cover provisioning, restore, and schedule management as the HTTP API matures.
- Use a configured action allowlist and return appropriate MCP tool annotations. Treat annotations as client hints. Enforce authorization and any confirmation policy on the server. Consider a preview and separate confirmation step for restore, deletion, or broad configuration changes. Bind confirmation to the authenticated caller, target, action parameters, and expiry.
- Treat logs, chat text, and server metadata as untrusted tool output. Use bounded, structured responses and redact sensitive fields. Resolve the target MineOS instance from trusted configuration so tools cannot redirect credentials to caller-supplied URLs.
- For remote MCP, select a protocol revision supported by target clients and implement its HTTP authorization requirements. Validate incoming tokens for the MCP resource and obtain a separately scoped MineOS credential for downstream calls. Use a restricted service principal for a single trusted operator. Where individual accountability is required, use delegated credentials or a supported token-exchange flow and carry the verified actor into the audit record. Follow the [MCP authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) and [MCP tools specification](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).

## Compatibility, tests, and release

- Record which legacy callers need the form endpoints and which web UI behaviors depend on Socket.IO. Announce a deprecation window before changing client-visible behavior and define when legacy command routes can be disabled. Add a compatibility switch and a rollback path for the rollout.
- Exercise the OpenAPI contract and an isolated container with multiple users and server groups. Cover scope denial, cross-server access, token revocation, validation, redaction, concurrent actions, deduplication, worker restarts, and partial failures. Use disposable worlds for restore and deletion tests. Run a compatibility smoke test against both supported container architectures.
- Publish a minimal HTTP client example, permission matrix, configuration and token rotation instructions, and an MCP deployment example. Run an end-to-end pilot that lists accessible servers, reads status, performs one authorized write, and retrieves its audited outcome.
