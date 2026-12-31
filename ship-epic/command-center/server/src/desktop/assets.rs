//! The two cards other programs draw, and the typeface they share with the page. They ship inside the binary and are written out for those programs to read.

use std::fs;
use std::path::{Path, PathBuf};

use anyhow::Context;

pub struct Asset {
    name: &'static str,
    content: &'static [u8],
}

pub const QML_CARD: Asset = Asset { name: "toast-card.qml", content: include_bytes!("../../../toast-card.qml") };
pub const WINDOWS_CARD: Asset = Asset { name: "toast.ps1", content: include_bytes!("../../../toast.ps1") };

/// Both cards look for these in `fonts/` beside themselves. The license has to travel with them.
const FONTS: [Asset; 5] = [
    Asset { name: "SchibstedGrotesk-400.ttf", content: include_bytes!("../../../fonts/SchibstedGrotesk-400.ttf") },
    Asset { name: "SchibstedGrotesk-500.ttf", content: include_bytes!("../../../fonts/SchibstedGrotesk-500.ttf") },
    Asset { name: "SchibstedGrotesk-600.ttf", content: include_bytes!("../../../fonts/SchibstedGrotesk-600.ttf") },
    Asset { name: "SchibstedGrotesk-700.ttf", content: include_bytes!("../../../fonts/SchibstedGrotesk-700.ttf") },
    Asset { name: "OFL.txt", content: include_bytes!("../../../fonts/OFL.txt") },
];

/// A card's file on disk, with its fonts beside it.
pub fn card_on_disk(card: &Asset, folder: &Path) -> anyhow::Result<PathBuf> {
    for font in &FONTS {
        font.on_disk(&folder.join("fonts"))?;
    }
    card.on_disk(folder)
}

impl Asset {
    /// The file on disk, written when it is missing or from another version.
    fn on_disk(&self, folder: &Path) -> anyhow::Result<PathBuf> {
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
