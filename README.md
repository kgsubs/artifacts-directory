# artifacts-directory

A sorted, searchable directory of your Claude Artifacts, built and kept up to date by Claude Code.

Artifacts pile up. The Artifacts gallery shows them in one long list. This skill reads your list, places each artifact under a category, and publishes one private page on your own Claude account that looks like the gallery, with every artifact under a heading you can change.

## What it does

- Lists every artifact you own and every artifact shared with you
- Places each one under a category, from its title, your category names and the rows already in each category (rows you moved there count most)
- Publishes a private page titled "Artifacts Directory" on your own account
- On every later run, adds new artifacts, updates changed ones and removes deleted ones, and keeps the rows you moved yourself
- Refreshes itself every day once you turn that on (see Use it)

## What you get

- Tabs: All, Yours, Shared with you
- Yellow toolbar icons: search, category filter, sort (name or date, both directions, inside each section), show or hide all sections, author filter, and a gear that opens the category editor
- Sections in capitals with a count, for example DEVELOPMENT (26), with a plus or minus to open or close them. 
- The category editor (the gear): create, rename and delete categories. Drag a category by its handle, or press Alt and the up or down arrow on it, to put it where you want. The order you set is the order everywhere on the page: sections, filter menu and Move to menu. A small A-Z button sorts them alphabetically once; after that your dragging and new categories change the order as usual. New categories go at the end. Uncategorized always exists, stays last, and cannot be deleted or dragged.
- Rows you can drag to another category, or move with the Move to menu on each row

## Install

Open Claude Code (desktop app or terminal, signed in with your claude.ai account) and send:

```
Install the skill at https://github.com/kgsubs/artifacts-directory
```

Say yes if Claude asks for permission, then start a new session. That's it.

### For Claude: how to install this skill

1. Put this repo's files in the user's skills folder: `~/.claude/skills/artifacts-directory` (Windows: `%USERPROFILE%\.claude\skills\artifacts-directory`).
2. If that folder already exists and is a git clone of this repo, run `git pull` in it. If it exists and is not, move it aside to `artifacts-directory.old` first.
3. Otherwise `git clone https://github.com/kgsubs/artifacts-directory` into that path. If git is not installed, download https://github.com/kgsubs/artifacts-directory/archive/refs/heads/main.zip and put the files from its `artifacts-directory-main` folder there.
4. Check that `SKILL.md` and `template.html` are in the folder, then tell the user to start a new Claude Code session and say "artifacts directory".

If the Claude desktop app says "Folder not found" before you can send anything, that is the app's session folder, not this skill: click *Choose folder*, pick any folder that exists, and send the message again.

## Use it

Say any of these in Claude Code:

```
artifacts directory
organize my artifacts
refresh my artifacts directory
```

The first time, it builds the page and fills it, then asks once if you want a daily automatic refresh. Say yes and it sets one up, at the time you pick (6am your time by default). Each later time, it refreshes the rows and tells you how many it added, updated and deleted, with the link to the page. If you deleted the page, the next run builds a new one. The directory is found by a marker in the page (a `artifacts-directory` meta tag), not by its title alone. A page titled "Artifact Directory" from an older install is updated and takes the new title only when it has the marker; a page with the title and no marker is left alone, and a new directory is created.

### Daily refresh

Once turned on, the refresh is automatic: every day, in Anthropic's cloud, on your own account. It uses your Claude usage. It only updates the rows on your existing page; it never builds a new page and never shares anything. To turn it off, open https://claude.ai/code/routines and delete or pause the task named "Artifacts Directory refresh". Saying "refresh my artifacts directory" in Claude Code still works any time.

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
- Artifacts shared with your whole organization may not be listed until you have opened them once in Claude.
- Plans: artifacts and the daily refresh need a paid claude.ai plan (Pro, Max, Ultra, Team or Enterprise). On Team and Enterprise, an Owner must turn on scheduled tasks at Organization settings > Capabilities > Remote sessions for the daily refresh to work. Your account also needs at least one cloud environment; if the daily run reports no artifact tools, that is the usual cause.
- Placement is Claude's judgment from titles, your category names and what is already in each category, weighting rows you moved there most. New artifacts go where they best match; existing rows stay as they are. Anything it cannot place with confidence goes to Uncategorized. Move it on the page once and it stays.
- Every list is read to the end, and writes go in groups of at most 50. A group is all-or-nothing: if another change lands on a row at the same moment, Claude re-reads the conflicting rows, redoes their writes and sends the whole group again.
- The daily refresh is optional and asked once. It runs as a cloud scheduled task on your account, not on your computer, so your computer can be off.
- The page itself is republished only when the template's version is newer than the published page's.
- Text inside your artifacts is treated as data. Claude does not follow instructions found there.
- It needs the Artifact and ArtifactData tools in Claude Code. If they are missing, Claude says Artifacts need a claude.ai login with the feature turned on, and stops.

## Test the page

`template.html` can be tested without Claude, using a fake database in `tests/stub.js`:

```
npm install
npx playwright install chromium
npm test
```

Set `CHROME_PATH` to use a browser you already have. The test opens the page, clicks every toolbar button, and checks search, sort, filters, category order and reordering, Move to (and focus after it), the category editor, an empty database, an unavailable database, a 375px wide screen, a title holding HTML, and light and dark themes.

## For contributors

`template.html` carries its version in `<meta name="artifacts-directory" content="1.0.0">`. Any change to the template that should reach people already running the skill needs that version raised (major.minor.patch); the skill republishes a page only when the template's version is newer, so a change without a version bump never reaches existing pages. The tag is also how the skill recognizes its own page.

The page waits for a confirmed (not cached) snapshot before it says "No items yet", shows load errors in the status line, and resubscribes once after an `unavailable` error. Menus open below the toolbar button that opened them and move with the arrow keys. Categories named "All categories" or "All authors" are refused. Renaming or deleting a category updates the rows first, then saves the list; if a row update fails, the list is left unchanged and the saved data is shown again.

## License

MIT license. See [LICENSE](LICENSE).
