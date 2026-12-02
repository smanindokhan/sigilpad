<div align="center">

<img src="icon-src/sigilpad-64.png" width="96" height="96" alt="Sigilpad icon: a purple pixel-art spellbook with a gold gem">

# Sigilpad

**A spellbook for stray thoughts.**<br>
A small notes widget for Windows that lives on your desktop, remembers where you put it, and starts with Windows.

![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-blue.svg?style=flat-square) ![Tauri](https://img.shields.io/badge/Tauri-2-orange.svg?style=flat-square) ![Version](https://img.shields.io/badge/version-0.2.4-green.svg?style=flat-square) ![License](https://img.shields.io/badge/license-MIT-lightgrey.svg?style=flat-square)

<a href="https://sigilpad.anindo.dev"><img src="docs/sigilpad.gif" width="640" alt="Sigilpad tour: rich text, checklists, code in colour, pictures, five themes, lock and reminders, folders and tags, the board"></a>

<br>

<a href="https://github.com/smanindokhan/sigilpad/releases/latest"><img src="docs/download.svg" width="190" height="43" alt="Download Sigilpad for Windows"></a>&nbsp;&nbsp;<a href="https://sigilpad.anindo.dev"><img src="docs/website.svg" width="156" height="43" alt="Visit the Sigilpad website"></a>

<br>

[Features](#features) &nbsp;|&nbsp; [Install](#install) &nbsp;|&nbsp; [Development](#development)

</div>

<br>

## Features

<table>
<tr>
<td width="50%" valign="top" align="center"><img src="docs/tiles/write.jpg" width="420" alt="Write anything"><br><b>Write anything</b><br>Rich text, checklists, code, pictures.</td>
<td width="50%" valign="top" align="center"><img src="docs/tiles/organise.jpg" width="420" alt="Sort it later"><br><b>Sort it later</b><br>Tags and folders inside folders.</td>
</tr>
<tr>
<td width="50%" valign="top" align="center"><img src="docs/tiles/board.jpg" width="420" alt="A board for the chaos"><br><b>A board for the chaos</b><br>Drag, tidy up, zoom.</td>
<td width="50%" valign="top" align="center"><img src="docs/tiles/lock.jpg" width="420" alt="Lock and remind"><br><b>Lock and remind</b><br>A password and reminders.</td>
</tr>
<tr>
<td width="50%" valign="top" align="center"><img src="docs/tiles/window.jpg" width="420" alt="Widget or full window"><br><b>Widget or full window</b><br>One click either way.</td>
<td width="50%" valign="top" align="center"><img src="docs/tiles/themes.jpg" width="420" alt="Five themes"><br><b>Five themes</b><br>Glass, Dark, Light, Paper and AMOLED.</td>
</tr>
</table>

Also: a hotkey for quick capture from any app, search, slash menu, always on top, click-through, export to Markdown, tray icon, starts with Windows.

<br>

## Install

[**Download Sigilpad for Windows**](https://github.com/smanindokhan/sigilpad/releases/latest) and run `Sigilpad.exe` ([step-by-step guide](https://sigilpad.anindo.dev/install/)). It is not code-signed yet, so if Windows SmartScreen warns, choose **More info**, then **Run anyway**.

Your notes live in one file, `%APPDATA%\com.sigilpad.app\notes.json`. **Settings** has an **Open folder** button and a way to move it.

<br>

## Development

Built with Tauri 2 and one plain HTML file, [`src/index.html`](src/index.html). The live demo on the website is that same file running in a browser: `python tools/make_demo.py` regenerates it after a change. You need [Rust](https://rustup.rs), the Visual Studio C++ build tools and `cargo install tauri-cli --locked`.

```powershell
cargo tauri dev      # run with live reload
.\build.ps1          # release build, installer at src-tauri\target\release\bundle\nsis\Sigilpad.exe
```

### Releasing an update

The app checks the latest GitHub release for `latest.json` and installs the newer `Sigilpad.exe` it points to. The installer is signed with a private key kept at `~\.tauri\sigilpad.key`. It is not in the repository: back it up, because without it installed copies can no longer update.

1. Raise `version` in `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, then run `.\build.ps1 -Notes "What changed"`.
2. Create the release on GitHub and upload **both** `Sigilpad.exe` and `latest.json` from `src-tauri\target\release\bundle\nsis\`.

<br>

## License

[MIT](LICENSE)
