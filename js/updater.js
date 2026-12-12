// Mise à jour depuis GitHub : vérifie la version au lancement, puis remplace les fichiers du jeu.
// Ce module ne fait rien dans un navigateur normal : il faut l'APK (pont window.AndroidApp).

const bridge = window.AndroidApp || null;
let pending = null;

function el(id) {
  return document.getElementById(id);
}

function showBanner(show) {
  const banner = el("update-banner");
  const stage = el("stage");
  if (banner) banner.hidden = !show;
  if (stage) stage.classList.toggle("has-update", show);
}

function setStatus(text) {
  const status = el("update-status");
  if (status) status.textContent = text;
}

function setBusy(busy) {
  for (const id of ["update-install", "update-later"]) {
    const button = el(id);
    if (button) button.disabled = busy;
  }
}

// Appelé par le code Android quand la vérification est finie.
window.__infectoUpdateCheck = (result) => {
  if (!result || !result.update || !result.latest || !result.zipUrl) return;
  pending = result;
  const version = el("update-version");
  if (version) version.textContent = "V" + result.latest;
  setStatus(result.notes || "");
  showBanner(true);
};

// Appelé par le code Android pendant le téléchargement et l'installation.
window.__infectoUpdateStatus = (text) => {
  setStatus(text || "");
};

// Appelé par le code Android si l'installation échoue.
window.__infectoUpdateDone = () => {
  setBusy(false);
  setStatus("Échec de la mise à jour. Réessaie plus tard.");
};

function wire() {
  const banner = el("update-banner");
  const install = el("update-install");
  const later = el("update-later");
  if (!banner || !install || !later) return;

  install.addEventListener("click", () => {
    if (!pending || !bridge) return;
    setBusy(true);
    setStatus("Téléchargement…");
    try {
      bridge.install(pending.zipUrl);
    } catch (error) {
      setBusy(false);
      setStatus("Erreur : " + error);
    }
  });

  later.addEventListener("click", () => {
    showBanner(false);
  });
}

export function initUpdater() {
  wire();
  if (!bridge || typeof bridge.check !== "function") return;
  try {
    bridge.check();
  } catch (error) {
    // Pas de réseau ou pont absent : on joue sans mise à jour.
  }
}
