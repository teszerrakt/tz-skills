# A question as a card

Every question on the command center is one JSON file, passed to the `Ask` command with `--card`. It is the same file the `question-marker` skill's `card.ts` takes. Put this in each spawn prompt, word for word, after the `Ask` command:

> Ask with a card: write the file below to your scratch folder and run the `Ask` command with `--ticket <ticket> --card <file>`, in the background, one question per call. It refuses a card with a part missing and names the part. Pictures are PNG, JPEG, WebP or GIF, with paths from the file's own folder.
>
> ```json
> {
>   "question": "What does the total show while a filter is on?",
>   "why": "Closes AC 3. A frame and the ticket say different things.",
>   "disagree": true,
>   "sources": [
>     {
>       "title": "Orders, one filter",
>       "from": "<link to the frame>",
>       "image": "orders-filter.png"
>     },
>     {
>       "title": "Ticket, AC 3",
>       "from": "<link to the ticket>",
>       "quote": "The total row is hidden while any filter is active."
>     }
>   ],
>   "options": [
>     {
>       "title": "Count the visible rows",
>       "html": "<table><tr><td>Bean bag</td><td class=\"num\">40</td></tr></table><div class=\"bar\">Total <b>40</b></div>",
>       "says": "As the frame draws. The total always matches the rows above it."
>     },
>     {
>       "title": "Hide the total",
>       "html": "<table><tr><td>Bean bag</td><td class=\"num\">40</td></tr></table>",
>       "says": "As the ticket says. People lose the sum of what they picked."
>     }
>   ],
>   "owner": "designer",
>   "recommend": {
>     "option": "A",
>     "because": "people filter to get that sum"
>   }
> }
> ```
>
> - `disagree` is true when two things say different things, and then `sources` holds every one of them: a screen as its own cropped picture with the part that matters outlined, text and code as a short quote. One source out of a conflict reads as the question itself.
> - A source, an option or a `context` item shows one of `image`, `quote`, `code`, `diff`, `json`, `table` (rows, the header first) or `html` (a small mock, never a source).
> - When one option shows what it looks like, all of them do, with the same sample data. Choices that are prose take the same `facts` on every option instead (`{"Cost": "…", "Risk": "…"}`) and become a table.
> - `says` is at most two sentences. Two to four options, `owner` counted.
> - `owner` names the role that owns the answer when it is not the user. It adds "Ask the designer", which leaves the question open. Your command goes on waiting until the user picks the answer, so nothing changes for you.
