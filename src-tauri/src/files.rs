//! Saving a file the person asked for (the HR queue's CSV export) to
//! `Downloads\APG Excuse Letters`, the one folder the app writes outside its own.

use std::path::{Path, PathBuf};

use tauri::Manager;

/// The folder under Downloads, as `capabilities/default.json` scopes it.
pub const EXPORT_FOLDER: &str = "APG Excuse Letters";

/// A file name with nothing that could leave the folder or upset Windows.
fn safe_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| if c.is_alphanumeric() || matches!(c, '-' | '_' | '.' | ' ') { c } else { '_' })
        .collect();
    let trimmed = cleaned.trim_matches(|c| c == '.' || c == ' ');
    if trimmed.is_empty() { "export.csv".to_owned() } else { trimmed.to_owned() }
}

fn write_into(folder: &Path, name: &str, contents: impl AsRef<[u8]>) -> std::io::Result<PathBuf> {
    std::fs::create_dir_all(folder)?;
    let path = folder.join(safe_name(name));
    std::fs::write(&path, contents)?;
    Ok(path)
}

/// Writes `contents` and returns the full path, for the app to show and open.
#[tauri::command]
pub fn save_text_file(app: tauri::AppHandle, file_name: String, contents: String) -> Result<String, String> {
    let downloads = app.path().download_dir().map_err(|_| "This PC has no Downloads folder.".to_owned())?;
    let path = write_into(&downloads.join(EXPORT_FOLDER), &file_name, &contents)
        .map_err(|e| format!("Couldn't save the file: {e}"))?;
    Ok(path.to_string_lossy().into_owned())
}

/// The percent-encoded file name the app sends in the `x-file-name` header.
fn decode_name(raw: &str) -> String {
    let bytes = raw.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let Some(b) = raw.get(i + 1..i + 3).and_then(|h| u8::from_str_radix(h, 16).ok()) {
                out.push(b);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Writes a file of bytes (a letter as PDF), sent as the call's raw body with
/// its name in the `x-file-name` header, and returns the full path.
#[tauri::command]
pub fn save_binary_file(app: tauri::AppHandle, request: tauri::ipc::Request<'_>) -> Result<String, String> {
    let tauri::ipc::InvokeBody::Raw(contents) = request.body() else {
        return Err("Nothing to save.".to_owned());
    };
    let name = request
        .headers()
        .get("x-file-name")
        .and_then(|v| v.to_str().ok())
        .map(decode_name)
        .unwrap_or_else(|| "letter.pdf".to_owned());
    let downloads = app.path().download_dir().map_err(|_| "This PC has no Downloads folder.".to_owned())?;
    let path = write_into(&downloads.join(EXPORT_FOLDER), &name, contents)
        .map_err(|e| format!("Couldn't save the file: {e}"))?;
    Ok(path.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_stay_inside_the_folder() {
        assert_eq!(safe_name("../../evil.csv"), "_.._evil.csv");
        assert_eq!(safe_name("absences 2026-11.csv"), "absences 2026-11.csv");
        assert_eq!(safe_name("..."), "export.csv");
        assert_eq!(safe_name("a:b\\c/d.csv"), "a_b_c_d.csv");
    }

    #[test]
    fn decodes_the_sent_name() {
        assert_eq!(decode_name("K7Q-4MZ%20-%20Jos%C3%A9%20Cruz.pdf"), "K7Q-4MZ - José Cruz.pdf");
        assert_eq!(decode_name("100%"), "100%");
        assert_eq!(safe_name(&decode_name("..%2F..%2Fevil.pdf")), "_.._evil.pdf");
    }

    #[test]
    fn writes_bytes() {
        let dir = tempfile::tempdir().unwrap();
        let path = write_into(dir.path(), "x.pdf", [0x25u8, 0x50, 0x44, 0x46]).unwrap();
        assert_eq!(std::fs::read(path).unwrap(), b"%PDF");
    }

    #[test]
    fn writes_the_file() {
        let dir = tempfile::tempdir().unwrap();
        let path = write_into(dir.path(), "x.csv", "a,b").unwrap();
        assert_eq!(std::fs::read_to_string(path).unwrap(), "a,b");
    }
}
