# artifacts-directory

A sorted, searchable directory of your Claude Artifacts, built and kept up to date by Claude Code.

Artifacts pile up. The Artifacts gallery shows them in one long list. This skill reads your list, places each artifact under a category, and publishes one private page on your own Claude account that looks like the gallery, with every artifact under a heading you can change.

## What it does

- Lists every artifact you own and every artifact shared with you
- Places each one under a category, from its title and your category names
- Publishes a private page titled "Artifacts Directory" on your own account
- On every later run, adds new artifacts, updates changed ones and removes deleted ones, and keeps the rows you moved yourself

## What you get

- Tabs: All, Yours, Shared with you
- Yellow toolbar icons: search, category filter, sort (name or date, both directions, inside each section), show or hide all sections, author filter, and a gear that opens the category editor
- Sections in capitals with a count, for example DEVELOPMENT (26), with a plus or minus to open or close them. 
- The category editor (the gear): create, rename and delete categories. Drag a category by its handle, or press Alt and the up or down arrow on it, to put it where you want. The order you set is the order everywhere on the page: sections, filter menu and Move to menu. A small A-Z button sorts them alphabetically once; after that your dragging and new categories change the order as usual. New categories go at the end. Uncategorized always exists, stays last, and cannot be deleted or dragged.
- Rows you can drag to another category, or move with the Move to menu on each row

## Install

1. Open Claude Code on your computer, in the desktop app or a terminal. Sign in with your claude.ai account and make sure Artifacts are turned on.
2. Send Claude this message:

```
Install the artifacts-directory skill: clone https://github.com/kgsubs/artifacts-directory into ~/.claude/skills/artifacts-directory (on Windows: %USERPROFILE%\.claude\skills\artifacts-directory). If git isn't installed, download https://github.com/kgsubs/artifacts-directory/archive/refs/heads/main.zip and put the files from its artifacts-directory-main folder there instead.
```

3. If Claude asks for permission, say yes.
4. Start a new Claude Code session so it sees the skill.

Nothing else is needed.

## Use it

Say any of these in Claude Code:

```
artifacts directory
organize my artifacts
refresh my artifacts directory
```

The first time, it builds the page and fills it. Each later time, it refreshes the rows and tells you how many it added, updated and deleted, with the link to the page. If you deleted the page, the next run builds a new one. A page titled "Artifact Directory" from an older install is found and updated, and takes the new title.

Moving rows and editing categories is done on the page. Refreshes never put a row you moved back.

### Authors

Claude does not give tools the author of artifacts shared with you. To show one, tell Claude in Claude Code, for example:

```
Matthew made Q4 launch plan
```

Claude then sets that name on the matching artifact, and the author filter on the page lists it. Claude never guesses an author.

### Company tools (optional)

To list links that are not Claude Artifacts, such as your team's wiki, give Claude a JSON file and name it in your message ("refresh my artifacts directory with my tools file at ~/tools.json"). The file is a list of objects with four fields:

```
[
  {"title": "Team wiki", "url": "https://wiki.example.com", "heading": "Operations", "description": "Where the team keeps its notes."}
]
```

They show in the directory with a Tool icon.

## Good to know

- The page is private on your own account. The skill never shares, pins or sends it. Its rows live in the page's own database, on your account.
- Claude does not give tools the author of artifacts shared with you, or their edit dates, so those come from you (see Authors). Shared rows show no edit date.
- Placement is Claude's judgment from titles and your category names. Anything it cannot place with confidence goes to Uncategorized. Move it on the page once and it stays.
- Every list is read to the end, and writes go in groups of at most 50. If another change lands on a row at the same moment, Claude re-reads that row and tries again.
- Text inside your artifacts is treated as data. Claude does not follow instructions found there.
- It needs the Artifact and ArtifactData tools in Claude Code. If they are missing, Claude says Artifacts need a claude.ai login with the feature turned on, and stops.

## Test the page

`template.html` can be tested without Claude, using a fake database in `tests/stub.js`:

```
npm install
npx playwright install chromium
npm test
```

Set `CHROME_PATH` to use a browser you already have. The test opens the page, clicks every toolbar button, and checks search, sort, filters, category order and reordering, Move to, the category editor and light and dark themes.

## License

MIT license. See [LICENSE](LICENSE).
