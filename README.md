# ChapterHop

**Your Claude Code chat got long. Type one command and carry on in a fresh one.**

![Typing /chapterhop in a long chat opens a fresh chat that says where the work left off](assets/demo.gif)

*Illustration of one hop.*

A long chat is read again on every request. It gets slower, uses up your limits faster and starts to forget. A new chat fixes that, but then you explain everything again.

`/chapterhop` writes what matters into one file, opens a new chat in the same folder and takes you there. The new chat reads the file and says:

> Where we left off: the login form works, tests pass. Next: password reset. Shall I continue?

## Install

```
claude plugin install chapterhop --marketplace eylmz864000/chapterhop
```

If your Claude Code version does not know `--marketplace`:

```
claude plugin marketplace add eylmz864000/chapterhop
claude plugin install chapterhop@chapterhop
```

Then start a new chat. You need Node.js 18 or later.

## Use

| Type | What happens |
|---|---|
| `/chapterhop` | Writes the handoff, opens the new chat, takes you there |
| `/chapterhop fix the tests` | The same, with "fix the tests" as the first next step |
| `/chapterhop resume` | Continues from the handoff in a chat you opened yourself |
| `/chapterhop settings` | Shows or changes the settings |

The command menu may list it as `/chapterhop:chapterhop`; it is the same command.

**Where the new chat opens by itself:** in the Claude desktop app (Code tab). In a terminal or another editor, ChapterHop writes the file; you open a new chat and type `/chapterhop resume`.

## What it carries over

- **Decisions and why**, so they are not argued again.
- **What was tried and failed**, so it is not tried again.
- **What is checked and what is not**, marked ✓ or ?.
- **Your "don't forget" and "remind me" messages**, until they are done. English and Turkish are matched by a script; other languages are left to Claude.
- **Every chapter.** Each chat gets a number and its own file, so you can look up what happened in chapter 3.

```
your-project/
  .handoff/
    HANDOFF.md            the only file a new chat reads, at most about 8000 tokens
    chapters/
      01-login-form.md    the full record of each chat
      02-password-reset.md
```

## Settings: everything extra is off

By default ChapterHop writes only inside `.handoff/`, and adds that folder to `.git/info/exclude` so that it stays out of your commits. That list exists only on your computer.

These are off until you turn them on:

| Setting | Default | When on |
|---|---|---|
| `commit` | off | Commits `.handoff/` on every hop. The files hold paths from your computer, so think twice in a public repository |
| `claudeMd` | off | Adds one line to the project's `CLAUDE.md`, asking Claude to note lasting references as they come up |
| `archive` | off | Desktop app only. Keeps the newest chats of the project in the sidebar; backs up the older ones, checks the backup, then archives them. Nothing is deleted |
| `keep` | 5 | How many chats stay when `archive` is on |

Turn one on by asking, for example: `/chapterhop settings turn archive on, keep 8`. They are kept in `~/.claude/chapterhop.json`.

Backups go to `ChapterHop-Backups` in your home folder. They hold whole conversations, so treat them as private.

## Good to know

- **Privacy:** the script makes no network requests. Claude itself works as usual.
- **Tested on:** Windows. The desktop app on macOS has not been tried; reports are welcome.
- **Remote Control:** while you steer a chat from your phone, the app can refuse to open a new one. ChapterHop then tells you what to do.
- **Archiving** reads the desktop app's own session files to find a transcript. An app update can break that; then nothing is archived and you are told.
- **Read the first handoff.** Claude writes it, so give it a quick look and correct what is wrong.

## Remove

```
claude plugin uninstall chapterhop@chapterhop
```

Your `.handoff/` folders stay; delete them if you do not need them.

## License

[MIT](LICENSE) · Made by Efe Yılmaz · [Türkçe](README.tr.md)
