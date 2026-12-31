const gallery = document.getElementById("gallery");
const count = document.getElementById("wallpaperCount");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[ch]));
}

function render(items) {
  count.textContent = items.length;
  if (!items.length) {
    gallery.innerHTML = `<div class="empty"><div class="empty-icon">▧</div><h2>Your library is waiting</h2><p>Import a video or animated image to get started.</p><button id="emptyImportBtn" class="secondary">Import your first wallpaper</button></div>`;
    document.getElementById("emptyImportBtn").addEventListener("click", importWallpapers);
    return;
  }

  gallery.innerHTML = items.map(item => {
    const media = item.kind === "video"
      ? `<video src="${encodeURI(item.path)}" muted autoplay loop playsinline></video>`
      : `<img src="${encodeURI(item.path)}" alt="">`;
    return `<article class="wall-card">
      <div class="preview">${media}<span class="type-pill">${item.kind.toUpperCase()}</span></div>
      <div class="card-info"><div class="card-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div><button class="apply" data-id="${escapeHtml(item.id)}">Apply</button></div>
    </article>`;
  }).join("");

  gallery.querySelectorAll(".apply").forEach(button => {
    button.addEventListener("click", async () => {
      button.textContent = "Applying…";
      button.disabled = true;
      try { await window.wallpaperApp.apply(button.dataset.id); button.textContent = "Applied"; }
      catch (error) { button.textContent = "Try again"; alert(error.message); }
      finally { button.disabled = false; }
    });
  });
}

async function refresh() { render(await window.wallpaperApp.list()); }
async function importWallpapers() { render(await window.wallpaperApp.importFiles()); }

document.getElementById("importBtn").addEventListener("click", importWallpapers);
document.getElementById("emptyImportBtn").addEventListener("click", importWallpapers);
document.getElementById("stopBtn").addEventListener("click", () => window.wallpaperApp.stop());
refresh();
