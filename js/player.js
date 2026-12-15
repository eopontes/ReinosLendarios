import * as THREE from "three";

export const CLASS_DATA = {
  warrior: { name: "Guerreiro", icon: "⚔", health: 140, mana: 55, damage: 24, skillOne: "Investida", skillTwo: "Rugido", iconOne: "➤", iconTwo: "◉" },
  mage: { name: "Arcanista", icon: "✧", health: 90, mana: 110, damage: 19, skillOne: "Orbe arcano", skillTwo: "Nova", iconOne: "✦", iconTwo: "✺" },
  ranger: { name: "Domador de Feras", icon: "♧", health: 110, mana: 80, damage: 20, skillOne: "Flecha", skillTwo: "Companheiro", iconOne: "➶", iconTwo: "♧" }
};

export function createPlayer(scene, classId = "warrior") {
  const player = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: classId === "mage" ? 0x42416c : classId === "ranger" ? 0x385844 : 0x77543b, roughness: 0.75 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd7ae8b, roughness: 0.8 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xc5a75f, metalness: 0.7, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.1, 5, 8), cloth);
  body.position.y = 1.25;
  body.castShadow = true;
  player.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), skin);
  head.position.y = 2.37;
  head.castShadow = true;
  player.add(head);
  const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.5, 0.18), metal);
  weapon.position.set(0.78, 1.45, -0.12);
  weapon.rotation.z = -0.25;
  weapon.name = "weapon";
  player.add(weapon);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.78, 16), new THREE.MeshBasicMaterial({ color: 0x101010, transparent: true, opacity: 0.32 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  player.add(shadow);
  player.position.set(0, 0, 8);
  scene.add(player);

  const data = CLASS_DATA[classId] || CLASS_DATA.warrior;
  return {
    object: player,
    classId,
    data,
    health: data.health,
    maxHealth: data.health,
    mana: data.mana,
    maxMana: data.mana,
    damage: data.damage,
    level: 1,
    xp: 0,
    talentPoints: 0,
    speed: 10,
    keys: new Set(),
    moving: false,
    update(delta, cameraYaw) {
      const forward = Number(this.keys.has("KeyW") || this.keys.has("ArrowUp")) - Number(this.keys.has("KeyS") || this.keys.has("ArrowDown"));
      const strafe = Number(this.keys.has("KeyD") || this.keys.has("ArrowRight")) - Number(this.keys.has("KeyA") || this.keys.has("ArrowLeft"));
      const direction = new THREE.Vector3(strafe, 0, -forward);
      this.moving = direction.lengthSq() > 0;
      if (!this.moving) return;
      direction.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw);
      player.position.addScaledVector(direction, this.speed * delta);
      player.position.x = THREE.MathUtils.clamp(player.position.x, -100, 100);
      player.position.z = THREE.MathUtils.clamp(player.position.z, -100, 100);
      player.rotation.y = Math.atan2(direction.x, direction.z);
      body.position.y = 1.25 + Math.sin(performance.now() * 0.012) * 0.06;
    },
    takeDamage(amount) {
      this.health = Math.max(0, this.health - amount);
      return this.health;
    },
    heal(amount) {
      const before = this.health;
      this.health = Math.min(this.maxHealth, this.health + amount);
      return this.health - before;
    },
    restore() {
      this.health = this.maxHealth;
      this.mana = this.maxMana;
    }
  };
}

export function removePlayer(scene, player) {
  if (player?.object) scene.remove(player.object);
}
