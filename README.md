<h1>
  <img src="icon-src/sigilpad-64.png" width="64" height="64" align="absmiddle" alt="Sigilpad icon: a purple pixel-art spellbook with a gold gem">
  Sigilpad
</h1>

A small desktop notes widget for Windows: a dumping ground for text that sits on your desktop, remembers where you put it, and starts with Windows. Built with Tauri 2 and a plain HTML/CSS/JS frontend (no framework, no bundler).

![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-blue.svg)
![Tauri](https://img.shields.io/badge/Tauri-2-orange.svg)
![Version](https://img.shields.io/badge/version-0.1.1-green.svg)
![License](https://img.shields.io/badge/license-MIT-lightgrey.svg)

<p align="center">
  <img src="docs/screenshots/editor.png" width="340" alt="Sigilpad: a note with a heading, checkbox lines and a coloured code block, open on a tab">
</p>

## Features

- **Notes as tabs.** Open notes sit on a tab bar. Drag tabs to reorder, scroll them with the mouse wheel, and use the ▾ menu when there are too many to fit.
- **Library.** Every note, open or closed, in one list. Pinned notes come first, then the most recently edited. Close a note from its tab and it stays in the library; delete only from the library (asks twice).
- **Rich text.** Bold, italic, underline, strikethrough, H1/H2, font size, text and highlight colour, bullets, tickable checkbox lines and code blocks.
- **Code colours.** Code blocks are coloured as you type by a small built-in colourer (keywords, strings, numbers, comments, function names). It guesses the language, so it is approximate.
- **Themes.** Glass, Dark, Light, Paper yellow and AMOLED, with an accent colour and an opacity slider.
- **Desktop widget.** Frameless, transparent, always on the desktop layer (not in the taskbar), and it remembers its position, including which monitor.
- **Tray icon.** Show/Hide, Settings, Launch at login and Quit. The installed app starts with Windows by default; untick it in the tray menu to stop that.
- **Single instance.** Starting it a second time just shows the running one.
- **Your own save location.** Choose the folder that holds your notes in Settings.

## Screenshots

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

**[Download Sigilpad for Windows](https://github.com/smanindokhan/sigilpad/releases/latest)**, then run the installer. It is not code-signed, so Windows SmartScreen may show an "unknown publisher" warning: choose **More info**, then **Run anyway**.

To build it yourself instead, see Development below.

## Development

```powershell
cargo tauri dev      # run with live reload of the frontend
cargo tauri build    # release build and NSIS installer
```

The frontend is one file, [`src/index.html`](src/index.html). The Rust side ([`src-tauri/src/lib.rs`](src-tauri/src/lib.rs)) handles the window, tray, single instance and launch at login.

Build output goes to `src-tauri/target`, which Git ignores. The installer ends up at `src-tauri\target\release\bundle\nsis\Sigilpad_0.1.0_x64-setup.exe`. If the project ever lives in a very long folder path, Windows' path-length limit can break the build; keep the path short.

## Where your notes are saved

By default, in `%APPDATA%\com.sigilpad.app\notes.json`. Notes and settings (theme, accent, opacity) live together in that one file. The window position is stored next to it.

In **Settings → Notes location** you can pick another folder. Sigilpad copies your notes there and saves there from then on; if the folder already holds notes it asks whether to use them or replace them, and the old file is left where it was. A small `location.json` in the default folder remembers the choice.

## License

[MIT](LICENSE)
