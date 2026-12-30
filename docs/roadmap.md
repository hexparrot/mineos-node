# MineOS project roadmap

## Security and dependencies

- Upgrade or remove the bundled browser libraries jQuery 2.1.4, jQuery UI 1.10.3, and Bootstrap 2.3.2. Manage any retained libraries through npm so their versions are recorded in the lockfile and checked by `npm audit`.

## Runtime and tooling

- Move the production runtime to Node.js 26 LTS and update native addons as needed.
- Update the development Dockerfile and installation guides for supported platforms.
- Replace Nodeunit with `node:test` while retaining the existing regression cases.

## Web interface and game profiles

- Replace AngularJS, Angular Sanitize, and Angular Translate. Upgrade or remove legacy plugins.
- Replace the hard-coded Bedrock catalog with an official download source, retire Waterfall and Travertine from the default catalog, and update profile providers to use official HTTPS endpoints where available.
- Add reusable workflows for common server operations, expand per-file history and rollback, and make Java runtime selection clearer in the web UI.

## HTTP API and MCP

- Introduce shared authorization for the web UI and API.
- Add a scoped, read-only `/api/v1` for server discovery, status, and backup inventory.
- Add lifecycle controls, backup jobs, job status, safe retries, and audit records. Extend the API to cover provisioning, configuration, and recovery.
- Add a separate MCP adapter backed by the versioned API. [HTTP API and MCP design](api-roadmap.md)
