use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, WindowEvent,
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
#[tauri::command]
fn save_text(path: String, contents: String) -> Result<(), String> {
    std::fs::write(path, contents).map_err(|e| e.to_string())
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
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .manage(HotkeyOk(AtomicBool::new(false)))
        .invoke_handler(tauri::generate_handler![hotkey_ok, save_text])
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
            let menu = Menu::with_items(app, &[&toggle_i, &settings_i, &auto_i, &ghost_i, &quit_i])?;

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
