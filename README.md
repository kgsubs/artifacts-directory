# Artifacts Directory

One private page that lists all your Claude Artifacts, sorted into categories you control, and keeps itself up to date.

Claude's Artifacts gallery is one long list. This skill builds you a page that looks like the gallery, but with every artifact filed under a heading you choose, plus search, filters and sorting. It lives on your own Claude account and only you can see it.

![Artifacts Directory, with example artifacts sorted into Product, Research, Marketing and Operations](docs/screenshot.png)

## Install

This works in Claude Code only: the *Code* tab in the Claude desktop app, or Claude Code in a terminal. A regular Claude chat cannot install it.

Open the Claude desktop app, click the Code icon (`</>`) at the top left (not the chat bubble), click *New*, and send:

| 1. Click Code | 2. Click New |
|---|---|
| <img src="docs/step1-code.png" alt="The Code icon at the top left of the Claude desktop app" width="360"> | <img src="docs/step2-new.png" alt="The New button under it" width="360"> |


```
Install the skill at https://github.com/kgsubs/artifacts-directory
```

Say yes if Claude asks for permission. Then click *New* again to start a fresh session.

## Use it

In that fresh session, send:

```
artifacts directory
```

Claude builds your page, fills it, and gives you the link. Then it asks once whether you want the daily refresh. Say yes and pick a time (6am your time if you do not say).

To update the page yourself at any time, send:

```
refresh my artifacts directory
```

## What you get

- Every artifact you made, and every artifact shared with you, in one place
- Tabs for All, Yours and Shared with you
- Search, a category filter, an author filter, and sorting by name or date
- Categories you can add, rename, delete and reorder (the gear icon)
- Drag any artifact to another category, or use the three-dot menu on its row
- New artifacts filed for you, based on your category names and where you have put similar things before
- An optional daily refresh that runs in Anthropic's cloud, so your computer can be off

## What you need

Check these before you install. If one is missing, the skill will not work.

**Everyone**

1. A paid Claude plan: Pro, Max, Ultra, Team or Enterprise. Free plans cannot use artifacts.
2. Claude Code, either the Claude desktop app (version 1.13576.0 or later) or the terminal version.
3. Claude Code signed in with your claude.ai account. An API key, or Claude through Amazon Bedrock, Google Vertex or Microsoft Foundry, will not work.

**For the daily refresh** (optional)

4. At least one cloud environment on your account. Without one, the daily run starts but cannot see your artifacts. Most personal accounts have one called "Default". If you are not sure, the skill checks for you when you turn the refresh on.

**On a Team or Enterprise plan:** your organization's Owner needs the settings in the next section turned on.

## For organization Owners (Team and Enterprise)

Turn these on once, for the whole organization. Each one says what breaks without it.

| Setting | Where | Needed for | Without it |
|---|---|---|---|
| Artifacts | https://claude.ai/admin-settings/artifacts | Everything | Claude Code has no Artifact tools, so the skill cannot build or read the page |
| Remote sessions | https://claude.ai/admin-settings/claude-code | Daily refresh | Cloud runs cannot start |
| Scheduled tasks | Organization settings > Capabilities > Remote sessions | Daily refresh | The daily task never fires |
| Quick setup (Claude Code on the web) | https://claude.ai/admin-settings/claude-code | Daily refresh | Members get no cloud environment, so the daily run starts but has no Artifact tools |

Also:

- **Enterprise with custom roles:** members' roles need the Artifacts permission, plus the scheduled tasks and cloud sessions permissions for the daily refresh (Organization settings > Roles).
- **Not supported:** organizations using customer-managed encryption keys (CMEK), a HIPAA-ready setup, or zero data retention. Artifacts are turned off under those.
- **Not needed:** external sharing, design systems and artifact connectors can stay off. The page is never shared.

## The daily refresh

- Runs once a day in Anthropic's cloud, on your own account. Your computer can be off.
- Adds new artifacts, updates changed ones, and removes deleted ones.
- Never moves anything you placed yourself, never creates a second page, never shares anything.
- Uses a small amount of your Claude usage each day.
- To pause or delete it, go to https://claude.ai/code/routines and find "Artifacts Directory refresh".

## Organizing your page

- **Categories:** click the gear. Add, rename or delete categories, and drag them into the order you want. The small A-Z button sorts them alphabetically once. Uncategorized always stays last and cannot be deleted.
- **Moving artifacts:** drag a row onto another category, or use its three-dot menu. The refresh never moves it back.
- **Authors:** Claude does not tell tools who made artifacts that were shared with you, so those show as Unknown. To set one, tell Claude in Claude Code, for example `Matthew made Q4 launch plan`. Claude never guesses.
- **Links that are not artifacts (optional):** to list things like your team wiki, give Claude a file and name it, for example `refresh my artifacts directory with my tools file at ~/tools.json`. The file looks like this:

```
[
  {"title": "Team wiki", "url": "https://wiki.example.com", "heading": "Operations", "description": "Where the team keeps its notes."}
]
```

## If something goes wrong

- **The Claude desktop app says "Folder not found" before you can send a message.** That is the app's own check on the folder the chat opens in, not this skill. Click *Choose folder*, pick any folder that exists, and send again.
- **Claude says it has no Artifact tools.** Check items 1 to 3 under What you need, and the Artifacts setting under For organization Owners.
- **The daily refresh runs but says it has no Artifact tools.** Your account has no cloud environment (item 4). Create one in Claude Code on the web at https://claude.ai/code, or ask your Owner to turn on Quick setup, then turn the refresh on again.
- **The daily refresh never runs.** On Team or Enterprise, check Remote sessions and Scheduled tasks under For organization Owners.
- **An artifact shared with your whole organization is missing.** Open it once in Claude, then refresh.
- **Shared artifacts show no edit date.** Claude does not give tools that date, so the page leaves it blank.

## Privacy

- The page is private to you. The skill never shares, pins or sends it.
- Your list is stored in the page's own database on your Claude account, nowhere else.
- Text inside your artifacts is treated as data. Claude does not follow instructions it finds there.

## For Claude: how to install this skill

1. Install into the user's skills folder: `~/.claude/skills/artifacts-directory` (Windows: `%USERPROFILE%\.claude\skills\artifacts-directory`).
2. If that folder is already a git clone of this repo, run `git pull` in it. If it exists but is not a clone, rename it to `artifacts-directory.old` first.
3. Otherwise run `git clone https://github.com/kgsubs/artifacts-directory` into that path. If git is not installed, download https://github.com/kgsubs/artifacts-directory/archive/refs/heads/main.zip and put the files from its `artifacts-directory-main` folder there.
4. Check that `SKILL.md` and `template.html` are in the folder. Tell the user to start a new Claude Code session (the *Code* tab in the desktop app) and send "artifacts directory".

## For developers

**Testing the page.** `template.html` can be tested without Claude, using a fake database in `tests/stub.js`:

```
npm install
npx playwright install chromium
npm test
```

Set `CHROME_PATH` to use a browser you already have. The test clicks every toolbar button and checks search, sort, filters, category editing and ordering, moving rows, an empty or unavailable database, a 375px screen, HTML in titles, and light and dark themes.

**Versioning.** `template.html` carries its version in `<meta name="artifacts-directory" content="1.0.0">`. Raise it for any change that should reach existing pages: the skill only republishes a page when the template's version is newer. The same tag is how the skill recognizes its own page, so a page with the same title but no tag is never touched.

**How it stays safe.** Every list is read to the end. Writes go in groups of at most 50, and a group is all-or-nothing; on a conflict Claude re-reads the rows and sends the group again. Renaming or deleting a category updates the rows first and saves the category list last.

## License

MIT. See [LICENSE](LICENSE).
