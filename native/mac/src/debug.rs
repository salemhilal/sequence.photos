//! What a debug build can be told to open with, by environment variables: for a quick look
//! at a view, and for `npm run screenshots` (scripts/screenshots.mjs). Not in release builds.
//!
//! - `SEQUENCE_WINDOW=1440x900`: the window's size, in points.
//! - `SEQUENCE_SELECT=<photo id>`: a photo selected on the desk.
//! - `SEQUENCE_OPEN_QUICK_LOOK=<photo id>[,<photo id>…]`
//! - `SEQUENCE_OPEN_EDITOR=<n>`: the spread editor on spread `n` (from 0), its last photo selected.
//! - `SEQUENCE_OPEN_PREVIEW=<n>`
//! - `SEQUENCE_OPEN_LAYOUT=page` or `guides`
//! - `SEQUENCE_OPEN_EXPORT=pdf`, `images`, `indesign`, or `instagram`, at `SEQUENCE_EXPORT_PAGE=<n>`
//! - `SEQUENCE_OPEN_SETTINGS=1`

use gpui_kit::{Context, Pixels, Size, px, size};
use sequence_core::PhotoId;
use sequence_core::model::ExportDestination;

use crate::layout::LayoutTab;
use crate::workspace::{Page, Workspace};

fn var(name: &str) -> Option<String> {
  std::env::var(name).ok()
}

fn index(name: &str) -> Option<usize> {
  var(name).map(|n| n.parse().unwrap_or(0))
}

/// The window's size, if one's asked for.
pub fn window_size() -> Option<Size<Pixels>> {
  let v = var("SEQUENCE_WINDOW")?;
  let (w, h) = v.split_once('x')?;
  Some(size(px(w.parse().ok()?), px(h.parse().ok()?)))
}

/// Whether Settings opens at launch.
pub fn opens_settings() -> bool {
  var("SEQUENCE_OPEN_SETTINGS").is_some()
}

/// Show what's asked for, in a window that's just opened.
pub fn open_views(ws: &mut Workspace, cx: &mut Context<Workspace>) {
  if let Some(id) = var("SEQUENCE_SELECT") {
    ws.ui.selection = vec![PhotoId::from(id.as_str())];
  }
  if let Some(ids) = var("SEQUENCE_OPEN_QUICK_LOOK") {
    ws.ui.quick_look = Some((ids.split(',').map(PhotoId::from).collect(), 0));
  }
  if let Some(i) = index("SEQUENCE_OPEN_EDITOR") {
    let spread = ws.project().layout.all().get(i).map(|s| {
      let last = s.items.last().map(|p| p.photo_id.clone());
      (s.id.clone(), last)
    });
    if let Some((id, photo)) = spread {
      ws.open_editor(id, cx);
      ws.ui.editor_selected = photo;
    }
  }
  if let Some(i) = index("SEQUENCE_OPEN_PREVIEW") {
    ws.go_to(Page::Preview, cx);
    ws.ui.preview_index = i;
  }
  if let Some(tab) = var("SEQUENCE_OPEN_LAYOUT") {
    ws.open_layout(cx);
    if tab == "guides"
      && let Some(l) = &mut ws.ui.layout
    {
      l.tab = LayoutTab::Guides;
    }
  }
  if let Some(to) = var("SEQUENCE_OPEN_EXPORT") {
    let to = match to.as_str() {
      "pdf" => Some(ExportDestination::Pdf),
      "images" => Some(ExportDestination::Images),
      "indesign" => Some(ExportDestination::Indesign),
      "instagram" => Some(ExportDestination::Instagram),
      _ => None,
    };
    if let Some(to) = to {
      ws.pick_destination(to, cx);
    }
    ws.go_to(Page::Export, cx);
    ws.ui.export.index = index("SEQUENCE_EXPORT_PAGE").unwrap_or(0);
  }
}
