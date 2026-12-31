//! The two cards other programs draw. They ship inside the binary and are written out for those programs to read.

use std::fs;
use std::path::{Path, PathBuf};

use anyhow::Context;

pub struct Asset {
    name: &'static str,
    content: &'static [u8],
}

pub const QML_CARD: Asset = Asset { name: "toast-card.qml", content: include_bytes!("../../../toast-card.qml") };
pub const WINDOWS_CARD: Asset = Asset { name: "toast.ps1", content: include_bytes!("../../../toast.ps1") };

impl Asset {
    /// The file on disk, written when it is missing or from another version.
    pub fn on_disk(&self, folder: &Path) -> anyhow::Result<PathBuf> {
        let file = folder.join(self.name);
        if fs::read(&file).is_ok_and(|content| content == self.content) {
            return Ok(file);
        }
        fs::create_dir_all(folder)
            .and_then(|()| fs::write(&file, self.content))
            .with_context(|| format!("could not write {}", file.display()))?;
        Ok(file)
    }
}
