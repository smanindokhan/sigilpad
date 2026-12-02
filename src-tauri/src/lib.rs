use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, PhysicalSize, WindowEvent,
};
use std::sync::atomic::{AtomicBool, Ordering};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_window_state::{AppHandleExt, StateFlags};

fn show(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
    }
}

fn toggle(app: &AppHandle) {
    match app.get_webview_window("main") {
        Some(w) if w.is_visible().unwrap_or(false) => {
            let _ = w.hide();
        }
        _ => show(app),
    }
}

// Whether the Ctrl+Alt+N quick-add hotkey could be registered (another app may already own it).
struct HotkeyOk(AtomicBool);

#[tauri::command]
fn hotkey_ok(state: tauri::State<'_, HotkeyOk>) -> bool {
    state.0.load(Ordering::Relaxed)
}

// Writes a file the user picked in a save dialog (used by the Markdown export).
// Only .md files: the page supplies the path, so this keeps a bug in the page from writing anything else to disk.
#[tauri::command]
fn save_text(path: String, contents: String) -> Result<(), String> {
    let is_md = std::path::Path::new(&path).extension().is_some_and(|e| e.eq_ignore_ascii_case("md"));
    if !is_md {
        return Err("Only .md files can be saved.".into());
    }
    std::fs::write(path, contents).map_err(|e| e.to_string())
}

// Opens File Explorer with the notes file selected (or the folder, if the file is not there yet).
#[tauri::command]
fn show_in_folder(path: String) -> Result<(), String> {
    std::process::Command::new("explorer")
        .arg(format!("/select,{}", path))
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[derive(serde::Serialize)]
struct Geo {
    x: i32,
    y: i32,
    w: u32,
    h: u32,
}

// Where the sticky widget sits right now, so it can be put back after the big window.
#[tauri::command]
fn get_geometry(app: AppHandle) -> Result<Geo, String> {
    let win = app.get_webview_window("main").ok_or("no window")?;
    let p = win.outer_position().map_err(|e| e.to_string())?;
    let s = win.inner_size().map_err(|e| e.to_string())?;
    Ok(Geo { x: p.x, y: p.y, w: s.width, h: s.height })
}

// Window buttons for the full-size window, which draws its own title bar.
#[tauri::command]
fn win_minimize(app: AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.minimize();
    }
}

#[tauri::command]
fn win_toggle_max(app: AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        if w.is_maximized().unwrap_or(false) {
            let _ = w.unmaximize();
        } else {
            let _ = w.maximize();
        }
    }
}

#[tauri::command]
fn win_hide(app: AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.hide();
    }
}

// Switches between the sticky widget (small, frameless, on the desktop layer) and a normal maximized window.
#[tauri::command]
fn set_mode(app: AppHandle, full: bool, on_top: bool, x: i32, y: i32, w: u32, h: u32) -> Result<(), String> {
    let win = app.get_webview_window("main").ok_or("no window")?;
    let e = |e: tauri::Error| e.to_string();
    if full {
        win.set_always_on_bottom(false).map_err(e)?;
        win.set_always_on_top(false).map_err(e)?;
        win.set_skip_taskbar(false).map_err(e)?;
        win.set_min_size(Some(LogicalSize::new(640.0, 420.0))).map_err(e)?;
        // Give "restore" a sensible window to return to, not the tiny widget size.
        win.set_size(LogicalSize::new(1180.0, 760.0)).map_err(e)?;
        win.center().map_err(e)?;
        win.maximize().map_err(e)?;
    } else {
        win.unmaximize().map_err(e)?;
        win.set_decorations(false).map_err(e)?;
        win.set_skip_taskbar(true).map_err(e)?;
        win.set_min_size(Some(LogicalSize::new(320.0, 400.0))).map_err(e)?;
        win.set_size(PhysicalSize::new(w, h)).map_err(e)?;
        win.set_position(PhysicalPosition::new(x, y)).map_err(e)?;
        if on_top {
            win.set_always_on_bottom(false).map_err(e)?;
            win.set_always_on_top(true).map_err(e)?;
        } else {
            win.set_always_on_top(false).map_err(e)?;
            win.set_always_on_bottom(true).map_err(e)?;
        }
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Single-instance must be registered first; a second launch just shows the running widget.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show(app)))
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, None))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .manage(HotkeyOk(AtomicBool::new(false)))
        .invoke_handler(tauri::generate_handler![hotkey_ok, save_text, show_in_folder, get_geometry, set_mode, win_minimize, win_toggle_max, win_hide])
        .setup(|app| {
            // First run of an installed (release) build switches "Launch at login" on. The marker file stops it
            // from turning itself back on after you untick it in the tray. Debug builds never register themselves.
            #[cfg(not(debug_assertions))]
            if let Ok(dir) = app.path().app_data_dir() {
                let marker = dir.join(".autostart-init");
                if !marker.exists() {
                    let _ = app.autolaunch().enable();
                    let _ = std::fs::create_dir_all(&dir);
                    let _ = std::fs::write(&marker, b"");
                }
            }

            // The version, greyed out at the top of the tray menu, so it can be checked without opening Settings.
            let version_i = MenuItem::with_id(app, "version", format!("Sigilpad {}", env!("CARGO_PKG_VERSION")), false, None::<&str>)?;
            let toggle_i = MenuItem::with_id(app, "toggle", "Show / Hide", true, None::<&str>)?;
            let settings_i = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
            let auto_i = CheckMenuItem::with_id(
                app,
                "autostart",
                "Launch at login",
                true,
                app.autolaunch().is_enabled().unwrap_or(false),
                None::<&str>,
            )?;
            // Ghost mode: the widget ignores the mouse, so clicks pass through to the windows underneath.
            let ghost_i = CheckMenuItem::with_id(app, "ghost", "Click-through (ghost mode)", true, false, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&version_i, &toggle_i, &settings_i, &auto_i, &ghost_i, &quit_i])?;

            // Ctrl+Alt+N from any app: raise the widget above everything and open a new note.
            let ghost_for_key = ghost_i.clone();
            let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyN);
            let registered = app
                .global_shortcut()
                .on_shortcut(shortcut, move |app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        let _ = ghost_for_key.set_checked(false);
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.set_ignore_cursor_events(false);
                            let _ = w.show();
                            let _ = w.unminimize();
                            let _ = w.set_always_on_bottom(false);
                            let _ = w.set_always_on_top(true);
                            let _ = w.set_focus();
                        }
                        let _ = app.emit("quick-add", ());
                    }
                })
                .is_ok();
            app.state::<HotkeyOk>().0.store(registered, Ordering::Relaxed);

            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("Sigilpad")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(move |app, event| match event.id.as_ref() {
                    "toggle" => toggle(app),
                    "settings" => {
                        show(app);
                        let _ = app.emit("open-settings", ());
                    }
                    "autostart" => {
                        let a = app.autolaunch();
                        let _ = if a.is_enabled().unwrap_or(false) { a.disable() } else { a.enable() };
                    }
                    "ghost" => {
                        let on = ghost_i.is_checked().unwrap_or(false);
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.set_ignore_cursor_events(on);
                        }
                    }
                    "quit" => {
                        let _ = app.save_window_state(StateFlags::all());
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle(tray.app_handle());
                    }
                })
                .build(app)?;

            // window-state restores on window creation; show only after that.
            app.get_webview_window("main").unwrap().show()?;
            Ok(())
        })
        // Plugin only saves on clean exit; a killed widget would lose its spot.
        // Saving on focus loss catches the moment after a drag ends.
        .on_window_event(|window, event| {
            if let WindowEvent::Focused(false) = event {
                let _ = window.app_handle().save_window_state(StateFlags::all());
            }
        })
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
