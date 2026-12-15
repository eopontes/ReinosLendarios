import * as THREE from "three";
import { REALMS } from "./worlds.js";

const enemyPalette = [0x6c4a3e, 0x765437, 0x83a3a6, 0x595c4e, 0x7f6d79, 0x755047, 0x7b3934];

export function spawnEnemies(scene, realmIndex, onDefeat) {
  const enemies = [];
  const count = realmIndex === 6 ? 1 : 4;
  for (let i = 0; i < count; i++) {
    const group = new THREE.Group();
    const scale = realmIndex === 6 ? 2.2 : 1;
    const color = enemyPalette[realmIndex];
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.78 });
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 * scale, 0), material);
    body.position.y = 1.2 * scale;
    body.scale.set(1, 1.1, 0.8);
    body.castShadow = true;
    group.add(body);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: realmIndex === 6 ? 0xffb05c : 0xe07868 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1 * scale, 8, 6), eyeMaterial);
      eye.position.set(side * 0.27 * scale, 1.45 * scale, -0.68 * scale);
      group.add(eye);
    }
    if (realmIndex === 6) {
      const wingMaterial = new THREE.MeshStandardMaterial({ color: 0x512d35, side: THREE.DoubleSide });
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(2.8, 0.35, 3), wingMaterial);
        wing.position.set(side * 2.2, 3.2, 0.3);
        wing.rotation.z = side * -0.4;
        group.add(wing);
      }
      const flame = new THREE.PointLight(0xff6a38, 13, 18);
      flame.position.set(0, 2, 0);
      group.add(flame);
    }
    const health = realmIndex === 6 ? 500 : 70 + realmIndex * 12;
    const angle = (i / Math.max(1, count)) * Math.PI * 2;
    group.position.set(Math.sin(angle) * (8 + (i % 2) * 4), 0, -8 + Math.cos(angle) * (8 + (i % 2) * 4));
    scene.add(group);
    enemies.push({ object: group, health, maxHealth: health, damage: realmIndex === 6 ? 18 : 8 + realmIndex, speed: realmIndex === 6 ? 1.8 : 2 + realmIndex * 0.13, alive: true, attackTimer: 0, onDefeat, realmIndex });
  }
  return enemies;
}

export function updateEnemies(enemies, player, delta, onPlayerHit) {
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const direction = player.object.position.clone().sub(enemy.object.position);
    const distance = direction.length();
    if (distance > 2.4) {
      direction.y = 0;
      direction.normalize();
      enemy.object.position.addScaledVector(direction, enemy.speed * delta);
      enemy.object.rotation.y = Math.atan2(direction.x, direction.z);
    } else {
      enemy.attackTimer -= delta;
      if (enemy.attackTimer <= 0) {
        enemy.attackTimer = 1.35;
        onPlayerHit(enemy.damage);
      }
    }
    const bob = Math.sin(performance.now() * 0.004 + enemy.object.position.x) * 0.06;
    enemy.object.children[0].position.y = (enemy.realmIndex === 6 ? 2.64 : 1.2) + bob;
  }
}

export function damageEnemy(enemy, amount) {
  if (!enemy?.alive) return false;
  enemy.health -= amount;
  enemy.object.scale.setScalar(enemy.health > 0 ? 1.07 : 1);
  if (enemy.health <= 0) {
    enemy.alive = false;
    enemy.object.visible = false;
    enemy.onDefeat?.(enemy);
    return true;
  }
  return false;
}

export function nearestEnemy(enemies, position, maxDistance = Infinity, direction = null, coneDot = -1) {
  let nearest = null;
  let bestDistance = maxDistance;
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const offset = enemy.object.position.clone().sub(position);
    const distance = offset.length();
    if (distance > bestDistance) continue;
    if (direction && distance > 0.1 && direction.dot(offset.normalize()) < coneDot) continue;
    nearest = enemy;
    bestDistance = distance;
  }
  return nearest;
}

export function enemyLabel(realmIndex) {
  return REALMS[realmIndex].enemy;
}
