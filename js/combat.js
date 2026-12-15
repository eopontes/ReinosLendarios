import * as THREE from "three";
import { damageEnemy, nearestEnemy } from "./enemies.js";

export function basicAttack(player, enemies, onDefeat) {
  const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(player.object.quaternion);
  const target = nearestEnemy(enemies, player.object.position, 4.2, forward, -0.15);
  if (!target) return false;
  return applyHit(player, target, 1, onDefeat);
}

export function useSkill(player, enemies, slot, onDefeat) {
  const cost = slot === 1 ? 18 : 28;
  if (player.mana < cost) return { used: false, reason: "Sem energia suficiente." };
  player.mana -= cost;
  if (player.classId === "ranger" && slot === 2) {
    const target = nearestEnemy(enemies, player.object.position, 15);
    if (!target) return { used: true, reason: "Seu companheiro farejou a área, mas não encontrou inimigos." };
    const defeated = applyHit(player, target, 2.4, onDefeat);
    return { used: true, reason: defeated ? "Seu companheiro derrotou a criatura!" : "Seu companheiro atacou a criatura!" };
  }
  if (player.classId === "mage" && slot === 2) {
    const nearby = enemies.filter((enemy) => enemy.alive && enemy.object.position.distanceTo(player.object.position) < 8);
    if (!nearby.length) return { used: true, reason: "A Nova Arcana explode, mas não atinge ninguém." };
    for (const enemy of nearby) applyHit(player, enemy, 1.7, onDefeat);
    return { used: true, reason: `Nova Arcana atingiu ${nearby.length} inimigo${nearby.length === 1 ? "" : "s"}!` };
  }
  const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(player.object.quaternion);
  const target = nearestEnemy(enemies, player.object.position, slot === 1 ? 13 : 7, forward, slot === 1 ? -0.8 : -0.35);
  if (!target) return { used: true, reason: "Habilidade ativada, mas nenhum inimigo está ao alcance." };
  const defeated = applyHit(player, target, slot === 1 ? 2 : 1.55, onDefeat);
  return { used: true, reason: defeated ? "Criatura derrotada!" : `${player.data[slot === 1 ? "skillOne" : "skillTwo"]} atingiu o inimigo!` };
}

function applyHit(player, enemy, multiplier, onDefeat) {
  const defeated = damageEnemy(enemy, player.damage * multiplier);
  if (defeated) onDefeat?.(enemy);
  else {
    enemy.object.position.add(new THREE.Vector3(0, 0, 1).applyQuaternion(player.object.quaternion).multiplyScalar(0.65));
  }
  return defeated;
}
