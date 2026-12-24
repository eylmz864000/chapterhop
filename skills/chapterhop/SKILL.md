---
name: chapterhop
description: Writes everything a long chat knows into .handoff/HANDOFF.md, opens a fresh chat in the same project folder and takes the user there. Use when the user types /chapterhop, or asks to hand off, move to a new chat or start a fresh session without losing context. "/chapterhop resume" continues from an existing handoff in a chat the user opened. "/chapterhop settings" shows or changes the settings.
argument-hint: "[resume | settings | what to do next]"
---

# ChapterHop

Goal: a long chat is re-read on every request, so it gets slow, costly and forgetful. Put everything the next chat needs into a file, then continue in a fresh chat that reads only that file. The user should never have to explain anything twice.

Script: `node "${CLAUDE_SKILL_DIR}/scripts/chapterhop.mjs"`, called `chapterhop.mjs` below.

Talk to the user in the language they use, and write the content of the files in that language too. Keep the file names and headings below in English.

Arguments: $ARGUMENTS

- `resume`: do only **Resume**, below.
- `settings`: do only **Settings**, below.
- Anything else is the user's next task. Do not start it here; write it as the first item of "Next steps".

## 0. Before you start

- No project folder (a scratch or temporary folder, or none chosen): say that ChapterHop needs a project folder, and stop.
- Read the settings: `chapterhop.mjs config`. `commit`, `claudeMd` and `archive` are off unless the user turned them on. While one is off, skip its step and do not do it another way.

## 1. Finish the step in hand

Leave no half-written file. If the current step is long, bring it to a safe point and note what is unfinished. Start nothing new.

## 2. Files

In `<project>/.handoff/`:

- `HANDOFF.md`: the one main file, updated on every hop. At most about 8000 tokens.
- `chapters/NN-topic.md`: the full record of one chapter. Never deleted; only that chapter's own chat updates it.
- `archive.md`: archived chats and where their backups are (only with `archive` on).

Do not write under `.claude/`: the app may block a chat that another chat opened from changing it.

N is the output of `chapterhop.mjs next .handoff/HANDOFF.md`. If the Chapters list already holds this chat's session id, keep that number. NN has two digits. Topic: 2 to 4 words on what this chapter did, lower case, with hyphens.

If this chat's title says "chapter <number>" and the number is not N, correct the title with `mcp__ccd_session_mgmt__set_session_title` when that tool exists. Leave titles without a chapter number alone.

**First time** (no HANDOFF.md): draw on this whole chat and on the project's own files (README, CLAUDE.md, main code, docs, git history).

**With `claudeMd` on**, and only if the line is not there yet, add this to the project's `CLAUDE.md` (create it if needed) and tell the user:
`- References are lasting sources that will be needed again: files in the project or on disk, and anything the user calls a reference. Add the path and one line on what it is to References in .handoff/HANDOFF.md at once; remove it when the user says so. Screenshots attached to ask a question, and files in temporary folders, are not references.`

## 3. Write

The chapter file first, then the main file.

`chapters/NN-topic.md`: what was asked, what was done (files, commands), which decisions were made and why (with the options turned down), what was tried and failed and why, what was verified and what was not, what is unfinished.

`HANDOFF.md` has exactly these headings:

```
# <Project> — Handoff (chapter N) · <date> · <git branch, if any>
## Chapters             # one line each: - N · title · date · session id · chapters/NN-topic.md
## Current goal         # one sentence: what will be true when the work in hand is done
## Current state        # working ✓ / unverified ? · uncommitted changes · the command that checks the state
## Project              # what it is, why, how it works, main files, how to run and test it
## How we work          # rules and preferences of this project only
## References           # path, link or key number · what it is · why it matters
## Decisions            # decision · reason · option turned down
## Tried and failed     # attempt · why it failed · DO NOT RETRY
## Last chapter         # in detail
## Next steps           # in order, the first one a single concrete action; [UNFINISHED] and [REMIND] marks
## Open questions and risks
## Earlier chapters     # 2 or 3 lines each, with the path of the chapter file
```

- Write only what happened. Mark what you are not sure of as `unclear`; a gap is better than a guess. Work that looks finished but was not checked gets `?`. Check it first when that is cheap.
- Never write passwords, tokens, API keys or other secrets. Say where they are kept.
- Paths inside the project are relative; paths outside it are full.
- "Tried and failed" is permanent: keep earlier entries, remove only what no longer holds.
- Session id: `mcp__ccd_session_mgmt__get_session` with `self`; without that tool, the name of this chat's transcript file.
- The previous "Last chapter" moves down to "Earlier chapters" as 2 or 3 lines.
- This chat's transcript is the newest `~/.claude/projects/<folder>/<session>.jsonl` that contains this conversation. If part of the chat was compacted, fill the gaps from it.
- **Reminders must not get lost.** `chapterhop.mjs reminders <transcript>` lists the user's own messages such as "don't forget" or "remind me" (English and Turkish; look for the same in other languages yourself). Add things put off in other words. Write each open one in "Next steps" as `[REMIND] <what> (<when, if said>)`, carry over the open ones from the old file and drop only what is done.
- Measure: `chapterhop.mjs size .handoff/HANDOFF.md`. On exit code 1, shorten the oldest "Earlier chapters" and measure again until it is 0.

## 4. Git

- `commit` off: run `chapterhop.mjs exclude <project>`. It lists `.handoff/` in this clone's own `.git/info/exclude`, so personal paths are not committed by accident. If it answers `still tracked by git`, tell the user in one line and change nothing.
- `commit` on: if the repository is public (`gh repo view --json visibility -q .visibility`) or you cannot tell, ask before the first commit, because the file holds local paths. Then commit only `.handoff/`: `docs: handoff chapter N`. Never include other changes, never push.

## 5. Archive old chats (only with `archive` on)

Needs `mcp__ccd_session_mgmt__list_sessions` and `mcp__ccd_session_mgmt__archive_session`; without them, skip this step. The new chat counts as one of the `keep` chats, so `keep` minus one stay now, this one included.

1. List the sessions (`limit: 100`) whose `cwd` is this project, newest `lastActivityAt` first. The ones past the limit are candidates.
2. Leave alone: any that is running, pinned, `working`, `needs_input` or `unread`; any already in `archive.md` (the user brought it back); any whose id is not in the Chapters list (name those to the user at the end and let them decide).
3. `chapterhop.mjs backup <id> <id> …` prints `OK <id> <path>` or `FAILED <id> <reason>`; it compares each backup with the original. Never archive a `FAILED` one; tell the user why.
4. Archive the `OK` ones. If one is refused, leave it.
5. Add only those really archived to `.handoff/archive.md`: the backup folder, then a table `| Chapter | Chat | Archived | Session id | Backup file |`. Put `- Archived chats and their backups: archive.md` at the end of Chapters if it is missing.

Never delete a chat or a backup.

## 6. Open the new chat

If `mcp__ccd_session__start_session` exists (the Claude desktop app; it may need `ToolSearch` first), use these values:

- `context: "fresh"`, `use_worktree: false`
- `title`: `<Project> · chapter <N+1> · <topic of the next step>`, in the user's language
- `prompt`: "Read `.handoff/HANDOFF.md`. Check cheaply that the files under Current state are really so (they exist, their dates; do not re-read them) and say what does not match. Then write 2 or 3 lines in the language of that file: where we left off, what is next, and whether to continue. If there are [REMIND] items, list them all in one line. Then wait; do not start work. Open a chapter file only when you need its detail."
- `background`: "This chat continues an earlier one. That conversation was not carried over; everything needed is in .handoff/HANDOFF.md in the project folder."
- `initiation: "user_asked"` when the user's own message started this turn. When something else started it, use `"own_initiative"` and tell the user to click the card.

**The app can refuse**, for example while the user works over Remote Control. Do not retry in the same turn, do not use `spawn_task` (it works in a separate copy without uncommitted files) and do not change Remote Control yourself. If the refusal says that the turn did not begin with a message from the user, ask them to send `/chapterhop` once more. Otherwise, use the message below.

**A permission check can block it** (auto mode, or the user declined). Do not retry or look for another way in: say in one line that opening the chat was blocked, then use the message below.

**No such tool** (terminal, other editors), refused or blocked:

> The handoff is ready. Open a new chat in `<project folder>` and type `/chapterhop resume`.

**Called again with nothing new since the last hop:** do not rewrite the files or take a new number. If this chat already opened the next chat, do not open a second one: go to step 7 with that one. Otherwise go straight to this step.

## 7. Take the user there

After the new chat has started:

1. `mcp__ccd_session_mgmt__detach_session`, so that it stands on its own in the sidebar.
2. `mcp__ccd_window__open_session_in` with `target: "focus"`; if refused, `"split"`. If the refusal says that this chat is showing in a pop-out window, use `"window"`. If nothing works, say that the new chat is in the sidebar.
3. One line: the new chat is open, with a link: `[title](#<session id>)`.

Then stop working in this chat.

## Resume

Do what the `prompt` in step 6 says, then wait. If there is no `.handoff/HANDOFF.md`, say so and explain that `/chapterhop` in the old chat writes it.

## Settings

`chapterhop.mjs config` prints them; `chapterhop.mjs config <key> <value>` changes one. Change only what the user asks for. Show this table with the current values, in the user's language:

| Setting | Default | When on |
|---|---|---|
| `commit` | off | Commits `.handoff/` on every hop |
| `claudeMd` | off | Adds one line about references to the project's `CLAUDE.md` |
| `archive` | off | Keeps the newest `keep` chats of the project; backs up and archives older ones |
| `keep` | 5 | How many chats stay when `archive` is on |
