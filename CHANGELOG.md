# Changelog

## 2.0.1

- Replaced the native POSIX login fallback with the system's `getent` account lookup. PAM and rootless shadow-file sign-in remain supported.
- Removed the unused npm packages `tar`, `tarball-extract`, and `urllib`. The production dependency audit now reports zero critical findings.
- Rebuilt the AMD64 and ARM64 images with Ubuntu's SQLite security fixes and curl and libcurl updates.
- Updated Moment, Moment Timezone, and `xml2js`. Removed the unused vendored Moment copy and fixed XML profile handlers to report parsing errors once.
- Updated the Minecraft query client and replaced its legacy Code and Hoek dependency chain with maintained packages. Command receipts use the updated UUID library and retain their version 1 format.
- Replaced `tmp` with Node.js temporary directories for file restores and clean them up after each operation.
- Updated Fireworm's glob dependencies to minimatch 3.1.5 and brace-expansion 1.1.22. Removed unused `whoami` and its legacy ShellJS dependency.

## 2.0.0

[ggee](https://github.com/ggee) maintains [this fork](https://github.com/ggee/mineos-node) of [William Dizon’s original MineOS Node project](https://github.com/hexparrot/mineos-node).

MineOS 2.0.0 updates the web server and sign-in stack, hardens profile downloads and ZIP imports, and makes Docker dependency installs reproducible.

### Web interface

- The user menu and dashboard footer display the MineOS package version. The footer credits the original author and current maintainer, and the user menu links available commit information to the maintained repository.

### Security and authentication

- Upgraded Express from 4.19.2 to 4.22.3, body-parser from 1.20.2 to 1.20.9, compression from 1.7.4 to 1.8.2, and express-session from 1.18.0 to 1.19.0. Pinned the transitive proxy-addr dependency to 2.0.8.
- Upgraded Passport from 0.3.2 to 0.7.0 and Socket.IO from 1.7.4 to 4.8.4 on the server and in the browser. HTTP requests and socket connections now share the Express session. Signing out disconnects the sockets tied to that session.
- Removed the legacy Passport Socket.IO bridge and standalone cookie parser. The browser bundle ships with MineOS. Custom Socket.IO integrations should use a 4.x client.

### Profile downloads and imports

- Upgraded Axios from 0.24.0 to 1.23.0 and moved production HTTP requests off the deprecated `request` and `request-progress` packages. Profile downloads still report progress in the dashboard.
- MineOS takes the download URL and filename from its server-side profile catalog. Mojang's version-specific download URL is looked up when a download is requested, so loading the catalog can finish without fetching metadata for every release.
- Consolidated profile ZIP extraction and world ZIP imports on unzipper 0.12.5. Both paths stage files and validate entry paths before publishing extracted files. Failed transfers and invalid ZIPs preserve the previously downloaded profile archive.
- Bedrock downloads now finish only after the server binary has been marked executable.

### Docker and validation

- The production Dockerfile installs dependencies from the committed lockfile with `npm ci --omit=dev`.
- The legacy test suite creates its own temporary server directories and synthetic ZIP fixture. Added `npm run test:migration` for web, socket, download, and archive checks, including a Chromium smoke test.
- All 46 legacy tests and nine migration tests passed on native Linux and in Docker. The production image also passed HTTPS sign-in with a real container account, restart, and data-volume persistence checks.
- The production npm audit dropped from 52 flagged package names to 19, including one remaining critical finding in the npm `tar` dependency.

[Migration report](docs/maint/dependency-migration-report.md) · [Test plan](docs/maint/dependency-test-plan.md)
