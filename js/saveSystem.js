const STORAGE_KEY = "reinos-lendarios-save-v1";

export function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.warn("Não foi possível carregar o progresso salvo.", error);
    return null;
  }
}

export function saveGame(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.warn("Não foi possível salvar o progresso.", error);
    return false;
  }
}
