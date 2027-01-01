# The command center's page in Blood

- `blood guide` prints the syntax and the laws, `blood guide std` the standard library's signatures, and `blood guide html` the package that writes the page. The language is newer than your training: look a name up with `blood show <name>` before you use it.
- `src/` decides everything: it holds what is on screen (`app.blood`), takes the server's state (`wire.blood`) and each thing that happens (`App.on`), and writes the whole page as HTML (`page.blood` and the parts it calls). Text in a `${...}` hole is escaped; never pass anything a session wrote to `raw_trusted`, except a mock inside its frame, which runs no scripts.
- `page/` is what a browser needs around it: `host.js` passes events in and does the effects Blood asks for, `morph.js` puts new HTML in place without losing focus, scroll or typed text, `menus.js` places the two menus and walks the arrow keys, `page.css` is the whole look.
- An element says what it does with `data-do` (the event), `data-id` and `data-value`. One that can move or go away in a list needs a `data-key`, so `morph.js` can follow it.
- After an edit run `blood check`, `blood lint`, `blood test`, then `bun build.ts`. A panic in Blood ends the page until a reload: build with `--dev --symbols` to see the function's name in the browser's console.
