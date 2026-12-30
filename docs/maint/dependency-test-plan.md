# Dependency upgrade test plan

Record the baseline commit, runtime and tool versions, test command, outcome, and pre-existing failures. Use synthetic worlds, users, credentials, archives, and upstream responses. The baseline Nodeunit suite deletes `/home/runner/minecraft` and requires UID 1001, GID 121, and a synthetic ZIP fixture. Run it only in isolation. The migrated legacy suite creates its own temporary data and ZIP fixture and defaults to the invoking user. Set `MINEOS_TEST_UID=1001 MINEOS_TEST_GID=121` in a disposable container to retain separate-owner coverage. Both versions need the system utilities.

## First-priority changes

| Area | Cases and acceptance criteria |
| --- | --- |
| npm and container build | Install the committed lockfile with `npm ci` on native Linux and `npm ci --omit=dev` in the production Dockerfile. Check that native addons load, the lockfile stays stable, and the production tree excludes Nodeunit. Record production audit findings and confirm the upgraded packages and their transitive dependencies resolve to patched versions. |
| HTTP and sessions | Verify sign-in and dashboard pages, public static assets and compression, valid and invalid credentials, authenticated HTTP commands, session ID rotation, logout, and rejection of missing or logged-out sessions. Exercise HTTP and HTTPS. |
| Socket.IO | Use the served client bundle with a browser and exercise polling and WebSocket transports. Check root and named namespaces, guest rejection, server discovery and heartbeat events, per-server commands and console output, reconnect, and logout across open namespaces. |
| Profile catalog | Serve deterministic JSON, gzip/XML, and nested Mojang metadata. Check successful and failed upstream requests, empty catalogs, redirects, and retention of legacy profile and provider identifiers. |
| Profile transfers | Verify transfers with and without a content length, progress payloads, completed-file visibility, HTTP and interrupted-stream failures, retries, duplicate requests, and selection of the profile URL, filename, and hook from the server catalog. |
| ZIP extraction | Run profile ZIP downloads and world imports through their normal entry points. Verify flat and nested archives, existing world configuration and ownership, corrupt archives, destination containment, and preservation of existing profiles when a transfer fails. Check the Bedrock executable permission and provider post-download processing. |
| Application parity | Rerun all legacy tests in the same environment used for the baseline. In a browser, sign in, list and select servers, create a disposable instance, send a benign console command, see live output, download a profile, navigate back to the dashboard, and sign out. |
| Deployment | Build the production image and run it via its normal entrypoint, using a disposable volume and account. Verify HTTPS, restart behavior, and persistence. Run the automated migration suite on native Linux and in Docker. Keep fixtures on loopback and avoid dependence on live upstreams for the automated checks. |

## Later upgrades

| Area | Cases and acceptance criteria |
| --- | --- |
| AngularJS, translation, and sanitization | Compare login, dashboard, settings, logs, cron and profile views. Verify locale switching, localized duration and date formatting, fallback translations, safe rendering of server-supplied text, and handling of live updates without stale or duplicate UI state. |
| jQuery, jQuery UI, Bootstrap, and plugins | Exercise dialogs, dropdowns, tabs, date inputs, table sorting and filters, charts, log scrolling, validation, responsive layouts, and keyboard navigation. Confirm removed browser assets have no remaining references. |
| Utilities and remaining npm dependencies | Re-run world backup, archive, restore, cron, log tail, multiplayer query, profile XML, file-size and timestamp checks. Check UUID formats and persistence for stored records. Check local user lookup and non-root ownership behavior when replacing POSIX/native helpers. |
| Node.js, OS, Java, and game profiles | Test supported Linux hosts and production image architectures. Check native module compile and load, privilege changes, startup and shutdown, upgrades with existing volumes, and representative legacy and modern Java servers. Verify catalog refresh, redirects, download availability, and executable setup for supported profile providers, with archived providers handled as documented. |
| Test-runner migration | Compare case and assertion coverage against Nodeunit with the same fixtures and ownership. Confirm failures propagate to exit status and that all cases complete and clean up without leaked processes or timers. |

Use the maintained dependency versions where feasible. Record any behavior differences, skipped checks, environmental blockers, and remaining findings in the migration report.
