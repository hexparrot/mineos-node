# MineOS development

- `webui.js` starts the Express and Socket.IO web UI. `server.js` handles backend requests, `mineos.js` manages server instances, and `mineos_console.js` provides the CLI.
- The AngularJS client lives in `html/`, with translations in `html/locales/`. Server profile providers live in `profiles.d/` and are loaded by `profiles.js`.
- The main `Dockerfile` uses Node.js 22 and installs dependencies with `npm ci --omit=dev`. The project includes native addons, so installation can require a C/C++ build toolchain.
- Run `npm test` in an isolated environment. The Nodeunit suite creates and deletes temporary server data and requires host utilities such as `screen`, Java, `rsync`, and `rdiff-backup`. Use `MINEOS_TEST_UID` and `MINEOS_TEST_GID` to exercise a separate server owner where the process can change file ownership. For a quick syntax check, use `node --check path/to/file.js`.
- `npm start` launches the web UI. For a development instance, use `npm start -- --config_file /path/to/config` with a dedicated config based on `mineos.conf`.
