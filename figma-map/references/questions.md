# Question cards

Read when `lists.md` holds a question. It is the shape of `# Questions`, and how each one gets its pictures.

One card per question, so the person who answers sees the design and never has to open Figma to understand it.

```markdown
# Questions
For the designer and product. An open one carries a proposed answer, so building can start.

## Q4 What opens the statement drawer: the whole card, or only its link? {Open}
The card and the drawer's rows say different things.
- For: Designer
- Answer: The whole card and the whole row. The link stays, for keyboards.

#### Bank account card
![Bank account card](img/crops/<bank-recon-card>.png)
- Mark {8791:1577546}: "View" link
- Note in Figma: "Click a card to select it" [3]

#### Row in the All Bank Accounts drawer
![Drawer row](img/crops/<bank-recon-drawer-row>.png)
- Only the arrow has a prototype link [4]

## Q5 How are bank cards sorted? {Settled}
- For: Product
- Answer: Active first, then In Progress, Not Started, Reconciled.
```

- **The heading** is the question in one plain sentence ending in "?". `{Settled}` puts the card under Answered; anything else is open. A line under it holds only what the reader must know first.
- **`- For:`** the roles that own the answer, comma-separated (`Designer`, `Product`, `Backend`), spelled the same on every card: they are the page's filter.
- **`- Answer:`** the answer once settled. While open it is what you propose and shows as "Proposed answer"; leave it out when you have nothing to propose.
- **One `####` per source**, named for the place ("Row in the list"), with its crop, then a bullet for what it shows or its note, quoted verbatim. When sources disagree, show every one of them, never only the one you believe. A source with no picture (a contract clause, a grooming note) quotes its words with its `[n]` or link.
- **`- Mark {<node id>}: <what it is>`** draws a box over that node in the source's first crop. The node must sit inside the crop's node, and `boxes.json` holds its place (below). Leave it out when the whole crop is the point.
- **Rows from another of the notes' lists** (`T1`…) go in one `| # | Question | Answer | Status |` table under the intro, with their own codes. `Q` rows an older map wrote in that table still render as cards; an open one warns until it has its sources.

## Getting the pictures

1. Reuse the crop a variant row or heading already has for that place. Cut a new one ([harvest.md](harvest.md) step 6) only for a place no row shows.
2. Mark the node that matters where the crop holds more than the point. Its id is in the flow's digest, or comes from `bun scripts/figma.ts outline`.
3. Once every card is written, make one call with every marked crop. A `.node` file beside each crop holds its node.

```bash
bun scripts/figma.ts boxes --args '{"crops":[{"node":"<crop's node id>","inside":["<marked node id>"]}]}' --tag boxes
bun scripts/save-result.ts --tag boxes --out <fb>/boxes.json
```

The save replaces the whole file, so the call always names every marked crop, not only the new ones. A `null` means the node is outside that crop: mark another node, or cut the crop from a larger one.

Done when render prints no warning about a question.
