# The command center's server in Blood

- `blood guide` prints the syntax and the laws, `blood guide std` the standard library's signatures, and `blood guide list` every topic. The language is newer than your training: look a name up with `blood show <name>` before you use it.
- `bun embed.ts` writes `src/assets.blood` from the built page, the two toast cards and their fonts. Run it after `web-blood/` is built and before anything here.
- After an edit run `blood check`, then `blood test`.
- `bun parity.ts <rust binary> <blood binary>` sends the same requests to both servers and names every answer that differs.
- Give the functions that need the machine `needs { System }`, not `std.sys.Host`: see `src/system.blood`.
