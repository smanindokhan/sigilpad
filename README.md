<h1>
  <img src="icon-src/sigilpad-64.png" width="64" height="64" align="absmiddle" alt="Sigilpad icon: a purple pixel-art spellbook with a gold gem">
  Sigilpad
</h1>

A small desktop notes widget for Windows: a dumping ground for text that sits on your desktop, remembers where you put it, and starts with Windows. Built with Tauri 2 and a plain HTML/CSS/JS frontend (no framework, no bundler).

![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-blue.svg)
![Tauri](https://img.shields.io/badge/Tauri-2-orange.svg)
![Version](https://img.shields.io/badge/version-0.2.1-green.svg)
![License](https://img.shields.io/badge/license-MIT-lightgrey.svg)

<p align="center">
  <a href="https://sigilpad.anindo.dev"><img src="site/assets/poster.jpg" width="640" alt="Sigilpad: a notes widget that lives on your desktop. Click for the 20-second video on the website."></a>
</p>

<p align="center">
  <a href="https://sigilpad.anindo.dev">Website</a> and a 20-second video &middot;
  <a href="https://github.com/smanindokhan/sigilpad/releases/latest">Download</a>
</p>

<p align="center">
  <img src="docs/screenshots/editor.png" width="340" alt="Sigilpad: a note with a heading, checkbox lines and a coloured code block, open on a tab">
</p>

## Features

**Writing**
- **Notes as tabs.** Open notes sit on a tab bar. Drag tabs to reorder, scroll them with the mouse wheel, and use the ▾ menu when there are too many to fit.
- **Rich text.** Bold, italic, underline, strikethrough, H1/H2, font size, text and highlight colour, bullets, tickable checkbox lines, code blocks and pictures (paste, drop a file, or use the toolbar).
- **Slash menu.** Type `/` in a note for headings, a checkbox line, a bullet list, a code block, a divider, today's date or an image.
- **Code colours.** Code blocks are coloured as you type by a small built-in colourer (keywords, strings, numbers, comments, function names). It guesses the language, so it is approximate.
- **The `...` menu** in the editor header holds the per-note actions: move to a folder, add tags, set a reminder, lock with a password, export as Markdown.

**Organising**
- **Library.** Every note, open or closed, in one list, with live search (title, text, `#tag`). Hover a row for its actions: the `...` menu, pin, close tab (the note stays in the library) and delete. Delete is immediate, with an Undo toast. Right-click a row for the same menu.
- **Sort.** Recent, Title A-Z, Reminder, or My order (drag rows to arrange them). Pinned notes always come first.
- **Tags.** Add tags to a note, then filter the library by one or more.
- **Folders, nested.** Folders can hold subfolders up to three levels deep. Choosing a folder shows its notes and everything below it. Drag a row onto a folder chip to file it. Deleting a folder moves its notes and subfolders up one level.
- **Board.** Notes as cards on a dotted canvas. Drag cards anywhere, use **Tidy up** to line them up by folder, and zoom from 40% to 160% with the `-` / `+` buttons or Ctrl + scroll. The widget's board has its own folder and tag chips, so you can filter the cards without the sidebar.
- **Reminders.** Set a time on a note and Windows shows a notification when it is due, even if the widget is hidden.
- **Lock a note.** Encrypt a note with a password (AES-GCM, key from PBKDF2). The text is stored encrypted and the title stays readable. If you forget the password the note cannot be recovered.
- **Export.** One note as Markdown from its menu, or all notes from Settings.

**The window**
- **Desktop widget.** Frameless, transparent, always on the desktop layer (not in the taskbar), and it remembers its position, including which monitor.
- **Full-size window.** The expand button in the header opens a maximized window with the library as a sidebar and a centred editor. The same button takes you back to the widget at its exact old size and place.
- **Quick capture.** `Ctrl+Alt+N` opens a new note from any app.
- **Always on top, fade, click-through.** Keep the widget above other windows, fade it when you are not using it, or let mouse clicks pass through it (tray menu).
- **Themes.** Glass, Dark, Light, Paper yellow and AMOLED, with an accent colour and an opacity slider.
- **Tray icon.** Show/Hide, Settings, Launch at login, Click-through and Quit. The installed app starts with Windows by default; untick it in the tray menu to stop that.
- **Single instance.** Starting it a second time just shows the running one.
- **Your own save location.** Choose the folder that holds your notes in Settings.

## Screenshots

<img src="docs/screenshots/full-window.png" alt="The full-size window: library sidebar with folders and tags, and the editor">

<img src="docs/screenshots/board.png" alt="The board: notes as coloured cards, with zoom and Tidy up">

| Library | Settings |
| :---: | :---: |
| <img src="docs/screenshots/library.png" width="340" alt="The library: every note, with pin and open tags"> | <img src="docs/screenshots/settings.png" width="340" alt="Settings: theme, accent colour, notes location and opacity"> |

Themes: Glass, Dark, Light and Paper yellow (there is also AMOLED).

<img src="docs/screenshots/themes.png" alt="The same note in the Glass, Dark, Light and Paper yellow themes">

## Requirements

To use it: Windows 10 or 11 (the WebView2 runtime ships with Windows 11).

To build it:

- [Rust](https://rustup.rs) (stable)
- Visual Studio Build Tools with the **Desktop development with C++** workload
- The Tauri CLI: `cargo install tauri-cli --locked`
- Python 3 with Pillow, only if you want to regenerate the icons

## Install

**[Download Sigilpad for Windows](https://github.com/smanindokhan/sigilpad/releases/latest)**, then run `Sigilpad.exe`. It is not code-signed, so Windows SmartScreen may show an "unknown publisher" warning: choose **More info**, then **Run anyway**.

To build it yourself instead, see Development below.

## Development

```powershell
cargo tauri dev      # run with live reload of the frontend
cargo tauri build    # release build and NSIS installer
```

The frontend is one file, [`src/index.html`](src/index.html). The Rust side ([`src-tauri/src/lib.rs`](src-tauri/src/lib.rs)) handles the window, tray, single instance and launch at login.

Build output goes to `src-tauri/target`, which Git ignores. The installer ends up at `src-tauri\target\release\bundle\nsis\Sigilpad_<version>_x64-setup.exe`. If the project ever lives in a very long folder path, Windows' path-length limit can break the build; keep the path short.

## Where your notes are saved

By default, in `%APPDATA%\com.sigilpad.app\notes.json`. Notes and settings (theme, accent, opacity, folders, sort order, board zoom) live together in that one file. The window position is stored next to it.

**Settings → Notes location** shows the path, has an **Open folder** button that shows the file in File Explorer, and lets you pick another folder. If you change it, Sigilpad copies your notes there and saves there from then on; if the folder already holds notes it asks whether to use them or replace them, and the old file is left where it was. A small `location.json` in the default folder remembers the choice.

## License

[MIT](LICENSE)
