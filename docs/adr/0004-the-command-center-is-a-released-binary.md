# The command center is a released binary

The command center is a server with its page embedded, in one file, both written in [Blood](https://github.com/anomalyco/blood). GitHub Actions builds it for Linux x64, Windows x64 and Apple silicon when `main` changes it, and releases it as `command-center-v<version>`. `ship-ui.ts` stays the command every config names: it reads the version out of `server-blood/package.blood`, downloads that release once, checks it against `SHA256SUMS` and hands the process over. So a checkout always runs the server it was written with, and installing still means linking one folder.

The version is the only link between a checkout and its binary, so a change to the page or the server without a raised version would never reach anyone. `scripts/versions.ts` fails on that.

## Considered Options

- TypeScript on Bun, which it was. The page was one 800-line file of hand-made DOM calls, and nothing checked its types.
- A Rust server and a SolidJS page, which it was until 1.1.0. Both worked; moving to Blood was a choice, not a repair. The cost: Blood is at 0.0.28, so an upgrade can break the build, its Windows support is experimental, and a Mac needs macOS 14.4.
- Commit the binaries. Rejected: three files of several megabytes in every clone, one more set per change.
- Build on the user's machine. Rejected: it asks everyone for a compiler to run a page.
- A desktop window (Tauri). Rejected: the page has to open on a phone and in the browser already on screen.
