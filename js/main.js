import * as THREE from "three";
import { createCameraController } from "./camera.js";
import { basicAttack, useSkill } from "./combat.js";
import { damageEnemy, spawnEnemies, updateEnemies } from "./enemies.js";
import { createInventory } from "./inventory.js";
import { createPlayer, CLASS_DATA } from "./player.js";
import { createQuestState, progressQuest, questForRealm } from "./quests.js";
import { loadGame, saveGame } from "./saveSystem.js";
import { REALMS, buildWorld } from "./worlds.js";

const canvas = document.querySelector("#world");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 260);
const cameraController = createCameraController(camera, canvas);
const saved = loadGame() || {};
let realmIndex = Number.isInteger(saved.realmIndex) && saved.realmIndex >= 0 && saved.realmIndex < REALMS.length ? saved.realmIndex : 0;
let classId = CLASS_DATA[saved.classId] ? saved.classId : "";
let player = null;
let enemies = [];
let currentTab = "inventory";
let saveToastTimer = 0;
let toastTimer = 0;
let lastAttack = 0;
let skillCooldowns = [0, 0];
let soundEnabled = false;
let lastTime = performance.now();
const inventory = createInventory(saved.inventory || {});
const quests = hydrateQuests(saved.quests);

function hydrateQuests(value) {
  const state = createQuestState();
  if (!value || !Array.isArray(value.defeated) || !Array.isArray(value.completed)) return state;
  state.defeated = state.defeated.map((_, index) => Math.max(0, Number(value.defeated[index]) || 0));
  state.completed = state.completed.map((_, index) => Boolean(value.completed[index]));
  return state;
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

function disposeScene() {
  scene.traverse((object) => {
    object.geometry?.dispose();
    if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
    else object.material?.dispose();
  });
  scene.clear();
}

function enterRealm(index) {
  realmIndex = index;
  disposeScene();
  buildWorld(scene, realmIndex);
  player = createPlayer(scene, classId || "warrior");
  if (saved.player && classId === saved.classId) {
    player.level = Math.max(1, Number(saved.player.level) || 1);
    player.xp = Math.max(0, Number(saved.player.xp) || 0);
    player.talentPoints = Math.max(0, Number(saved.player.talentPoints) || 0);
    player.damage += Math.max(0, Number(saved.player.bonusDamage) || 0);
    player.maxHealth += Math.max(0, Number(saved.player.bonusHealth) || 0);
    player.health = Math.min(player.maxHealth, Math.max(1, Number(saved.player.health) || player.maxHealth));
    player.maxMana += Math.max(0, Number(saved.player.bonusMana) || 0);
    player.mana = Math.min(player.maxMana, Math.max(0, Number(saved.player.mana) || player.maxMana));
    player.object.position.set(
      THREE.MathUtils.clamp(Number(saved.player.x) || 0, -90, 90),
      0,
      THREE.MathUtils.clamp(Number(saved.player.z) || 8, -90, 90)
    );
  }
  enemies = spawnEnemies(scene, realmIndex);
  renderRealm();
  updateHud();
}

function renderRealm() {
  const realm = REALMS[realmIndex];
  document.querySelector("#realm-name").textContent = realm.name;
  document.querySelector("#world-title").textContent = realm.name.toLocaleUpperCase("pt-BR");
  document.querySelector("#map-location").textContent = realm.name;
  document.querySelector("#realm-select").value = String(realmIndex);
  const quest = questForRealm(quests, realmIndex);
  document.querySelector("#quest-title").textContent = quest.title;
  document.querySelector("#quest-description").textContent = quest.done ? "A região está em paz. Explore outro reino e continue sua jornada." : quest.description;
  document.querySelector("#quest-progress-text").textContent = `${quest.count} / ${quest.target} ${realmIndex === 6 ? "dragão" : "criaturas"}`;
  document.querySelector("#quest-reward").textContent = `✦ ${quest.xp} XP`;
  document.querySelector("#quest-progress-bar").style.width = `${Math.min(100, quest.count / quest.target * 100)}%`;
  document.querySelector("#objective-count").textContent = `${quests.completed.filter(Boolean).length} / 7 reinos`;
  document.querySelector("#class-modal").classList.toggle("hidden", Boolean(classId));
}

function updateHud() {
  if (!player) return;
  document.querySelector("#player-name").textContent = player.data.name;
  document.querySelector("#class-icon").textContent = player.data.icon;
  document.querySelector("#level-label").textContent = `NV. ${player.level}`;
  document.querySelector("#health-label").textContent = `${Math.ceil(player.health)} / ${player.maxHealth}`;
  document.querySelector("#mana-label").textContent = `${Math.ceil(player.mana)} / ${player.maxMana}`;
  document.querySelector("#health-bar").style.width = `${player.health / player.maxHealth * 100}%`;
  document.querySelector("#mana-bar").style.width = `${player.mana / player.maxMana * 100}%`;
  document.querySelector("#potion-count").textContent = inventory.potions;
  document.querySelector("#talent-points").textContent = player.talentPoints;
  if (player.health <= 0) {
    player.restore();
    player.object.position.set(0, 0, 8);
    showToast("Você foi resgatado no portal. Recupere-se e tente novamente.");
  }
}

function showToast(message) {
  const element = document.querySelector("#toast");
  element.textContent = message;
  element.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => element.classList.remove("visible"), 2300);
}

function persistentState() {
  return {
    classId,
    realmIndex,
    inventory: { potions: inventory.potions, materials: inventory.materials },
    quests,
    player: player ? {
      level: player.level,
      xp: player.xp,
      talentPoints: player.talentPoints,
      bonusDamage: Math.max(0, player.damage - player.data.damage),
      bonusHealth: Math.max(0, player.maxHealth - player.data.health),
      bonusMana: Math.max(0, player.maxMana - player.data.mana),
      health: player.health,
      mana: player.mana,
      x: player.object.position.x,
      z: player.object.position.z
    } : undefined
  };
}

function persist(showIndicator = false) {
  const success = saveGame(persistentState());
  if (!success || !showIndicator) return;
  const indicator = document.querySelector("#save-indicator");
  indicator.classList.add("visible");
  window.clearTimeout(saveToastTimer);
  saveToastTimer = window.setTimeout(() => indicator.classList.remove("visible"), 1200);
}

function addExperience(amount) {
  player.xp += amount;
  let required = player.level * 100;
  while (player.xp >= required) {
    player.xp -= required;
    player.level++;
    player.talentPoints++;
    player.maxHealth += 8;
    player.maxMana += 5;
    player.health = player.maxHealth;
    player.mana = player.maxMana;
    required = player.level * 100;
    showToast(`Nível ${player.level}! Você ganhou 1 ponto de talento.`);
  }
}

function onEnemyDefeated(enemy) {
  const result = progressQuest(quests, realmIndex);
  addExperience(realmIndex === 6 ? 1200 : 35);
  inventory.materials++;
  if (result.completed) {
    const reward = questForRealm(quests, realmIndex).xp;
    addExperience(reward);
    inventory.potions++;
    showToast(`Missão concluída! +${reward} XP e uma poção.`);
  } else {
    showToast(realmIndex === 6 ? "O Dragão Ancestral foi derrotado!" : `${enemy.realmIndex === 6 ? "Chefe" : "Criatura"} derrotada!`);
  }
  renderRealm();
  updateHud();
  persist();
}

function selectClass(id) {
  if (!CLASS_DATA[id]) return;
  classId = id;
  saved.classId = id;
  saved.player = null;
  enterRealm(realmIndex);
  document.querySelector("#class-modal").classList.add("hidden");
  showToast(`${player.data.name}: sua jornada começa!`);
  persist(true);
}

function setRealm(index) {
  if (!Number.isInteger(index) || index < 0 || index >= REALMS.length) return;
  if (index === realmIndex) return;
  saved.realmIndex = index;
  enterRealm(index);
  showToast(`Você chegou a ${REALMS[index].name}.`);
  persist();
}

function attack() {
  if (!player || !classId || isModalOpen()) return;
  const now = performance.now();
  if (now - lastAttack < 430) return;
  lastAttack = now;
  const defeated = basicAttack(player, enemies, onEnemyDefeated);
  if (!defeated && !enemies.some((enemy) => enemy.alive && enemy.object.position.distanceTo(player.object.position) < 4.2)) {
    showToast("Nenhum inimigo ao alcance.");
  }
}

function activateSkill(slot) {
  if (!player || !classId || isModalOpen()) return;
  const now = performance.now();
  if (now < skillCooldowns[slot - 1]) return;
  const result = useSkill(player, enemies, slot, onEnemyDefeated);
  if (!result.used || result.reason === "Sem energia suficiente.") {
    showToast(result.reason);
    return;
  }
  skillCooldowns[slot - 1] = now + (slot === 1 ? 4200 : 7000);
  showToast(result.reason);
  updateHud();
}

function drinkPotion() {
  if (!player) return;
  const result = inventory.usePotion(player);
  showToast(result.message);
  updateHud();
  if (result.used) persist();
}

function interact() {
  if (!player || isModalOpen()) return;
  const portalDistance = player.object.position.distanceTo(new THREE.Vector3(0, 0, -27));
  if (portalDistance < 8) {
    showToast("Escolha um reino no mapa, no canto superior direito.");
    return;
  }
  showToast("Aproxime-se do portal luminoso para interagir.");
}

function isModalOpen() {
  return !document.querySelector("#class-modal").classList.contains("hidden") ||
    !document.querySelector("#game-panel").classList.contains("hidden");
}

function openPanel(tab = "inventory") {
  currentTab = tab;
  document.querySelector("#game-panel").classList.remove("hidden");
  renderTab();
}

function closePanel() {
  document.querySelector("#game-panel").classList.add("hidden");
}

function renderTab() {
  const content = document.querySelector("#tab-content");
  const title = document.querySelector("#panel-title");
  document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === currentTab));
  if (currentTab === "inventory") {
    title.textContent = "Inventário";
    content.innerHTML = `
      <div class="item-grid">
        <div class="item-card">⚗<small>Poção · ${inventory.potions}</small></div>
        <div class="item-card">✧<small>Fragmento · ${inventory.materials}</small></div>
        <div class="item-card">⚔<small>${player.data.name}</small></div>
      </div>
      <div class="stat-row"><span>Classe</span><span>${player.data.name}</span></div>
      <div class="stat-row"><span>Dano base</span><span>${Math.round(player.damage)}</span></div>
      <div class="stat-row"><span>Experiência</span><span>${player.xp} / ${player.level * 100} XP</span></div>`;
  } else if (currentTab === "talents") {
    title.textContent = "Árvore de talentos";
    content.innerHTML = `
      <div class="talent-row"><span><strong>Lâmina aprimorada</strong><small>+5% de dano por ponto investido.</small></span><button class="upgrade-button" data-upgrade="damage" ${player.talentPoints < 1 ? "disabled" : ""}>Melhorar</button></div>
      <div class="talent-row"><span><strong>Vigor ancestral</strong><small>+15 de vida máxima por ponto investido.</small></span><button class="upgrade-button" data-upgrade="health" ${player.talentPoints < 1 ? "disabled" : ""}>Melhorar</button></div>
      <div class="talent-row"><span><strong>Fonte arcana</strong><small>+12 de energia máxima por ponto investido.</small></span><button class="upgrade-button" data-upgrade="mana" ${player.talentPoints < 1 ? "disabled" : ""}>Melhorar</button></div>
      <div class="stat-row"><span>Pontos disponíveis</span><span>${player.talentPoints}</span></div>`;
  } else {
    title.textContent = "Missões dos reinos";
    content.innerHTML = REALMS.map((realm, index) => {
      const quest = questForRealm(quests, index);
      return `<div class="quest-row"><span><strong>${realm.name}</strong><small>${quest.done ? "Região pacificada" : `${quest.count} / ${quest.target} derrotados`}</small></span><span>${quest.done ? "✓" : index === realmIndex ? "●" : "○"}</span></div>`;
    }).join("");
  }
  content.querySelectorAll("[data-upgrade]").forEach((button) => {
    button.addEventListener("click", () => {
      if (player.talentPoints < 1) return;
      player.talentPoints--;
      if (button.dataset.upgrade === "damage") player.damage = Math.round(player.damage * 1.05 + 4);
      if (button.dataset.upgrade === "health") {
        player.maxHealth += 15;
        player.health += 15;
      }
      if (button.dataset.upgrade === "mana") {
        player.maxMana += 12;
        player.mana += 12;
      }
      updateHud();
      renderTab();
      persist();
    });
  });
}

REALMS.forEach((realm, index) => {
  const option = document.createElement("option");
  option.value = String(index);
  option.textContent = `${realm.symbol} ${realm.name}`;
  document.querySelector("#realm-select").append(option);
});
document.querySelectorAll(".class-card").forEach((button) => button.addEventListener("click", () => selectClass(button.dataset.class)));
document.querySelector("#realm-select").addEventListener("change", (event) => setRealm(Number(event.target.value)));
document.querySelector("#attack-button").addEventListener("click", attack);
document.querySelector("#skill-one").addEventListener("click", () => activateSkill(1));
document.querySelector("#skill-two").addEventListener("click", () => activateSkill(2));
document.querySelector("#potion-button").addEventListener("click", drinkPotion);
document.querySelector("#inventory-toggle").addEventListener("click", () => openPanel());
document.querySelector("#menu-toggle").addEventListener("click", () => openPanel("quests"));
document.querySelector("#close-panel").addEventListener("click", closePanel);
document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => {
  currentTab = tab.dataset.tab;
  renderTab();
}));
document.querySelector("#game-panel").addEventListener("click", (event) => {
  if (event.target.id === "game-panel") closePanel();
});
document.querySelector("#sound-toggle").addEventListener("click", (event) => {
  soundEnabled = !soundEnabled;
  event.currentTarget.style.color = soundEnabled ? "#f0d7a1" : "";
  showToast(soundEnabled ? "Som ativado." : "Som desativado.");
});
canvas.addEventListener("click", attack);

window.addEventListener("keydown", (event) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
  if (event.code === "Escape") closePanel();
  if (isModalOpen() || !player) return;
  player.keys.add(event.code);
  if (event.code === "KeyQ") activateSkill(1);
  if (event.code === "KeyE") interact();
  if (event.code === "Digit1") drinkPotion();
  if (event.code === "KeyI") openPanel();
});
window.addEventListener("keyup", (event) => player?.keys.delete(event.code));
window.addEventListener("blur", () => player?.keys.clear());
window.addEventListener("pagehide", () => persist());
window.setInterval(() => persist(true), 20000);

function animate(now) {
  requestAnimationFrame(animate);
  const delta = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  if (player) {
    if (!isModalOpen()) player.update(delta, cameraController.yaw);
    cameraController.update(player.object.position, delta);
    if (!isModalOpen()) {
      player.mana = Math.min(player.maxMana, player.mana + delta * 2.2);
      updateEnemies(enemies, player, delta, (amount) => {
        player.takeDamage(amount);
        updateHud();
      });
    }
    if (player.moving) {
      player.object.children.find((child) => child.name === "weapon")?.rotation.set(0, 0, Math.sin(now * 0.014) * 0.12 - 0.25);
    }
  }
  renderer.render(scene, camera);
}

enterRealm(realmIndex);
document.querySelector("#skill-one-name").textContent = player.data.skillOne;
document.querySelector("#skill-one-icon").textContent = player.data.iconOne;
document.querySelector("#skill-two-name").textContent = player.data.skillTwo;
document.querySelector("#skill-two-icon").textContent = player.data.iconTwo;
requestAnimationFrame(animate);
