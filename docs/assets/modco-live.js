// Live data hydration for modco.ie and modco.ie/deck.
// Pages render complete static values first; this enhances counts, release links, and library tabs.

const STATS_URL = "https://db.modco.ie/stats/stats.json";
const RELEASES_API = "https://api.github.com/repos/alyxdeburca/moddeck/releases?per_page=5";

function fmtInt(n) {
  return Number.isFinite(n) ? n.toLocaleString("en-US") : "";
}

function fmtSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function hydrateStats() {
  const modsEls = document.querySelectorAll("[data-live-mods]");
  const dlEls = document.querySelectorAll("[data-live-downloads]");
  if (!modsEls.length && !dlEls.length) return;
  try {
    const resp = await fetch(STATS_URL, { mode: "cors" });
    if (!resp.ok) return;
    const data = await resp.json();
    if (typeof data.totalMods === "number") {
      const formatted = fmtInt(data.totalMods);
      modsEls.forEach((el) => { el.textContent = formatted; });
    }
    if (typeof data.totalDownloads === "number") {
      const formatted = fmtInt(data.totalDownloads);
      dlEls.forEach((el) => { el.textContent = formatted; });
    }
  } catch {
    // Keep server-rendered fallback counts.
  }
}

async function hydrateReleases() {
  const versionEls = document.querySelectorAll("[data-release-version]");
  const linuxCard = document.querySelector("[data-dl-os='linux']");
  const macCard = document.querySelector("[data-dl-os='macos']");
  const winCard = document.querySelector("[data-dl-os='windows']");
  const sumsLink = document.querySelector("[data-dl-checksums]");
  const notesLink = document.querySelector("[data-dl-notes]");
  if (!versionEls.length && !linuxCard && !macCard && !winCard) return;

  try {
    const resp = await fetch(RELEASES_API, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!resp.ok) return;
    const list = await resp.json();
    if (!Array.isArray(list) || !list.length) return;
    const rel = list.find((r) => !r.draft && Array.isArray(r.assets) && r.assets.length > 0) || list[0];
    if (!rel) return;

    if (rel.tag_name) {
      versionEls.forEach((el) => { el.textContent = rel.tag_name; });
      document.querySelectorAll("[data-release-kicker]").forEach((el) => {
        el.innerHTML = `<span class="dot" aria-hidden="true"></span>ModDeck ${rel.tag_name} now available`;
      });
    }
    if (notesLink && rel.html_url) {
      notesLink.href = rel.html_url;
    }
    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    const bindAsset = (card, predicate) => {
      if (!card) return;
      const asset = assets.find(predicate);
      if (!asset) return;
      card.href = asset.browser_download_url;
      const fileEl = card.querySelector("[data-dl-file]");
      const sizeEl = card.querySelector("[data-dl-size]");
      if (fileEl) fileEl.textContent = asset.name;
      if (sizeEl) sizeEl.textContent = fmtSize(asset.size);
    };
    bindAsset(linuxCard, (a) => /\.appimage$/i.test(a.name));
    bindAsset(macCard, (a) => /\.dmg$/i.test(a.name));
    bindAsset(winCard, (a) => /-setup\.exe$/i.test(a.name) || /\.exe$/i.test(a.name));
    const sums = assets.find((a) => /^SHA256SUMS\.txt$/i.test(a.name));
    if (sumsLink && sums) {
      sumsLink.href = sums.browser_download_url;
    }
  } catch {
    // Keep static v1.0.0-beta.3 release URLs.
  }
}

function initScreenTabs() {
  const tabs = document.querySelectorAll("[data-deck-tab]");
  const img = document.getElementById("deck-screen-img");
  if (!tabs.length || !img) return;

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-screen-src");
      const alt = btn.getAttribute("data-screen-alt");
      if (!src) return;
      tabs.forEach((other) => {
        const active = other === btn;
        other.setAttribute("aria-selected", active ? "true" : "false");
        other.classList.toggle("is-active", active);
      });
      img.src = src;
      if (alt) img.alt = alt;
    });
  });
}

hydrateStats();
hydrateReleases();
initScreenTabs();
