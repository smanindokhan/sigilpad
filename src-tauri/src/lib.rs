use tauri::{Manager, WindowEvent};
use tauri_plugin_window_state::{AppHandleExt, StateFlags};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_store::Builder::default().build())
        .setup(|app| {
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
