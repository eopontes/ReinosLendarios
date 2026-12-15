import * as THREE from "three";

export const REALMS = [
  { name: "Vale Esmeralda", color: 0x243b30, ground: 0x4c6847, accent: 0x8dbd70, sky: 0x78918c, enemy: "Lobo corrompido", symbol: "♧" },
  { name: "Deserto de Âmbar", color: 0x563c24, ground: 0xa7854e, accent: 0xe7bd65, sky: 0xd09b63, enemy: "Escorpião de areia", symbol: "☼" },
  { name: "Picos Gélidos", color: 0x263e50, ground: 0x9ab5bd, accent: 0x9be2ed, sky: 0x98b5ca, enemy: "Lobo da nevasca", symbol: "❄" },
  { name: "Floresta Sombria", color: 0x222b28, ground: 0x354637, accent: 0x85a16a, sky: 0x637467, enemy: "Espectro errante", symbol: "☾" },
  { name: "Ilhas Celestes", color: 0x354b63, ground: 0x748e9c, accent: 0x9ad9ef, sky: 0x93bad2, enemy: "Sentinela alada", symbol: "✧" },
  { name: "Vulcão Rubro", color: 0x492821, ground: 0x55403a, accent: 0xf08249, sky: 0xc36d4e, enemy: "Golem de magma", symbol: "♨" },
  { name: "Covil do Dragão", color: 0x38252c, ground: 0x49343b, accent: 0xf2a257, sky: 0x9c6461, enemy: "Dragão ancestral", symbol: "♜" }
];

const material = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });

export function buildWorld(scene, realmIndex) {
  const realm = REALMS[realmIndex];
  scene.clear();
  scene.background = new THREE.Color(realm.sky);
  scene.fog = new THREE.Fog(realm.sky, 65, 190);

  const ambient = new THREE.HemisphereLight(0xdce9e2, realm.color, 2.15);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffe6bc, 2.8);
  sun.position.set(-35, 55, 28);
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), material(realm.ground));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(220, 44, realm.accent, realm.accent);
  grid.position.y = 0.025;
  grid.material.transparent = true;
  grid.material.opacity = 0.11;
  scene.add(grid);

  const random = seededRandom(realmIndex + 197);
  for (let i = 0; i < 80; i++) {
    const x = (random() - 0.5) * 175;
    const z = (random() - 0.5) * 175;
    if (Math.abs(x) < 12 && z > 0 && z < 22) continue;
    addLandmark(scene, realmIndex, x, z, random);
  }
  addPortal(scene, realm.accent);
  addRealmFeature(scene, realmIndex, realm.accent);
  return realm;
}

function addLandmark(scene, realmIndex, x, z, random) {
  const color = REALMS[realmIndex].accent;
  if (realmIndex === 1) {
    const dune = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), material(0xb99961));
    dune.position.set(x, -0.5, z);
    dune.scale.set(5 + random() * 7, 1.2, 4 + random() * 5);
    scene.add(dune);
    return;
  }
  if (realmIndex === 2) {
    const rock = new THREE.Mesh(new THREE.ConeGeometry(2 + random() * 3, 5 + random() * 8, 5), material(0xc2d5d8));
    rock.position.set(x, 2, z);
    scene.add(rock);
    return;
  }
  if (realmIndex === 4) {
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), material(0xc5d5dc));
    cloud.position.set(x, 18 + random() * 14, z);
    cloud.scale.set(5 + random() * 8, 1.4, 4 + random() * 5);
    scene.add(cloud);
    return;
  }
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 3.4, 7), material(0x503b2d));
  trunk.position.set(x, 1.7, z);
  scene.add(trunk);
  const crown = new THREE.Mesh(
    realmIndex === 5 || realmIndex === 6
      ? new THREE.DodecahedronGeometry(2 + random() * 1.5, 0)
      : new THREE.ConeGeometry(2.5 + random() * 1.8, 5 + random() * 2, 7),
    material(realmIndex === 5 || realmIndex === 6 ? 0x6a3830 : color)
  );
  crown.position.set(x, 5.2, z);
  scene.add(crown);
}

function addPortal(scene, color) {
  const portal = new THREE.Group();
  portal.position.set(0, 0, -27);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.24, 10, 48),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6, metalness: 0.55 })
  );
  ring.position.y = 3.5;
  portal.add(ring);
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(2.95, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.17, side: THREE.DoubleSide })
  );
  core.position.y = 3.5;
  portal.add(core);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 0.5, 8), material(0x4b4237));
  base.position.y = 0.25;
  portal.add(base);
  scene.add(portal);
}

function addRealmFeature(scene, realmIndex, color) {
  if (realmIndex === 6) {
    const dragon = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), material(0x692d2c));
    body.scale.set(5, 2.7, 3);
    body.position.y = 2.7;
    dragon.add(body);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(4, 1, 4), material(0x873c36));
      wing.position.set(side * 5, 5, 0);
      wing.rotation.z = side * -0.65;
      dragon.add(wing);
    }
    const glow = new THREE.PointLight(color, 32, 38);
    glow.position.set(0, 3, 0);
    dragon.add(glow);
    dragon.position.set(0, 0, -50);
    scene.add(dragon);
    return;
  }
  const obelisk = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.25, metalness: 0.4 }));
  obelisk.position.set(0, 5, -27);
  obelisk.rotation.y = Math.PI / 4;
  scene.add(obelisk);
  const light = new THREE.PointLight(color, 18, 30);
  light.position.set(0, 5, -27);
  scene.add(light);
}

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
