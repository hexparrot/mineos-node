# First-priority dependency migration

- **Date** December 29, 2026
- **Baseline** `5b61dcf`
- **Environments** Ubuntu 24.04 on WSL2 and Ubuntu 24.04 Linux/amd64 under Docker Desktop. Both used Node.js 22.24.0. Browser checks used Chromium 161.

See the [test plan](dependency-test-plan.md) for the coverage matrix and the tests planned for later upgrades.

## Changes verified

- Refreshed Express to 4.22.3, body-parser to 1.20.9, compression to 1.8.2, and express-session to 1.19.0. Express 4's current dependency range still accepts vulnerable proxy-addr 2.0.7, so the lockfile uses a 2.0.8 override.
- Migrated to Socket.IO 4.8.4 and Passport 0.7.0. Express and Socket.IO share the same session store through express-session, replacing the old Passport Socket.IO bridge and its standalone cookie parser. Logout invalidates the old session and disconnects its sockets. Both the dashboard and server namespaces authorize the session. The served browser client uses the page origin.
- Replaced the production request and request-progress dependencies with Axios 1.23.0, including Paper and Mojang metadata calls. Mojang looks up the selected version's download URL when the user requests it. MineOS uses the catalog's profile fields instead of the client-supplied download URL and filename.
- Consolidated both ZIP paths on unzipper 0.12.5. Imports and profile downloads use temporary staging before extraction is published. Profile downloads retain the previous artifact if the transfer or ZIP extraction fails. The Bedrock hook now waits for the executable permission change.
- The production Dockerfile uses `npm ci --omit=dev`. The legacy tests keep their existing assertions and generate their own temporary world and ZIP fixture. The Docker legacy run sets UID 1001 and GID 121 to exercise separate ownership.

## Test results

| Check | Native Linux | Docker |
| --- | --- | --- |
| Baseline Nodeunit, original source and original test harness | — | **Passed** · 46 tests, 532 assertions |
| Migrated Nodeunit, including backup, restore, archive, install, EULA, ownership, and cron cases | **Passed** · 46 tests, 532 assertions in a private user and PID namespace | **Passed** · 46 tests, 532 assertions with a separate server owner |
| Migration suite, including Chromium | **Passed** · 9 tests | **Passed** · 9 tests |
| Production image with normal entrypoint and Supervisor | — | **Passed** · build, HTTPS, OS account sign-in and logout, production dependency set, restart, volume persistence |
| npm lockfile install and changed-file JavaScript syntax | **Passed** | Lockfile install passed in the production and test images |

The migration suite exercised HTTP and HTTPS, compressed static assets, form sign-in, session rotation, guest rejection for both Socket.IO namespaces, polling and WebSocket transports, reconnect, logout across namespaces, and a protected HTTP command. Chromium signed in, opened a server, sent a command to a disposable Screen process, observed its live log output, downloaded a profile, returned to the dashboard, and signed out.

Download checks exercised strict JSON, redirects, compressed XML, deferred Mojang metadata with fallback, catalog selection, progress with a known and unknown size, repeated requests, HTTP and stream failures, retry, and complete-file visibility. ZIP checks exercised nested extraction, Bedrock permissions, corrupt archive rollback, world import and ownership, and path validation.

The final production image served the Socket.IO bundle, loaded the native disk-usage addon, and omitted Nodeunit. HTTPS returned after restart and a file in the mounted data volume survived.

The original Nodeunit harness failed in an initial native attempt because the namespace could not map its fixed IDs and WSL lacked several required utilities. The final native run used the invoking user, isolated data, and real utilities extracted into a temporary toolchain. The container retained the original UID/GID coverage.

## Dependency audit

Production `npm audit --omit=dev` against the npm registry reported **52 affected package names before the migration and 19 afterward**. Critical findings fell from **5 to 1** and high findings fell from **27 to 12**. These are package counts including transitive dependencies. The resolved Socket.IO tree uses engine.io 6.6.13, ws 8.23.4, and socket.io-parser 4.2.8. The obsolete HTTP client remains only in Nodeunit's development tree.

The remaining critical finding is the npm `tar` dependency identified for the later cleanup. Other remaining findings include AngularJS, Moment, POSIX authentication helpers, and profile and utility libraries. This run covered Linux/amd64 and fixture-based upstream responses. The later browser and runtime migrations, ARM64, live third-party catalogs, and actual Minecraft distributions were outside the execution scope.

## Reproduce

Run `npm ci`, then `npm run test:migration` and `npm test` in an isolated Linux environment with Python 3, OpenSSL, Java, Screen, rsync, and rdiff-backup installed. Set `MINEOS_TEST_REAL_TOOLS=1` to exercise the normal startup dependency check. For the Chromium case, install Playwright and Chromium in an isolated test environment and set `MINEOS_PLAYWRIGHT` to the installed Playwright module. The test runner reports the Chromium case as skipped when that variable is absent.

For the container run, build the production Dockerfile, then use a disposable derivative with build tools, test dependencies installed through `npm ci`, and Playwright and Chromium. The suites ran with Docker networking disabled, using local fixtures. Run the production image separately with a disposable OS account and data volume to exercise its normal startup and restart path.
