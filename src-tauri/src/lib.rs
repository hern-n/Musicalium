use serde::Deserialize;

#[derive(Debug, Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct ReleaseManifest {
    version: String,
    version_code: u32,
    apk_url: String,
    sha256: String,
    notes: String,
}

#[cfg(target_os = "android")]
struct AndroidUpdater(tauri::plugin::PluginHandle<tauri::Wry>);

#[tauri::command]
async fn install_android_update(app: tauri::AppHandle, manifest: ReleaseManifest) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let updater = app.state::<AndroidUpdater>();
        updater.0.run_mobile_plugin::<()>("install", manifest).map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, manifest);
        Err("El instalador solo está disponible en Android".into())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![install_android_update]);

    #[cfg(target_os = "android")]
    let builder = builder.plugin(
        tauri::plugin::Builder::<tauri::Wry>::new("musicalium-android")
            .setup(|app, api| {
                use tauri::Manager;
                let handle = api.register_android_plugin("es.hernn.musicalium", "UpdatePlugin")?;
                app.manage(AndroidUpdater(handle));
                Ok(())
            }).build()
    );

    builder.run(tauri::generate_context!()).expect("error starting Musicalium");
}
