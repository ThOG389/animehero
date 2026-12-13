import * as THREE from "three";
import { makeCloudTexture, makeRadialTexture, makeSky, makeStoneTexture, makeSparkTexture } from "./textures";

export const ARENA_BOUNDS = { x: 15.4, z: 11.6 };

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const rockMat = new THREE.MeshStandardMaterial({ color: 0x8d7d67, roughness: 0.95, flatShading: true });
const rockMatDark = new THREE.MeshStandardMaterial({ color: 0x6d6152, roughness: 1, flatShading: true });
const rockMatLight = new THREE.MeshStandardMaterial({ color: 0xa89877, roughness: 0.92, flatShading: true });
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9c8b70, roughness: 0.95, flatShading: true });
const mossMat = new THREE.MeshStandardMaterial({ color: 0x475230, roughness: 1 });

export interface Arena {
  update: (dt: number, elapsed: number) => void;
  sun: THREE.DirectionalLight;
}

/** Solid obstacles the fight camera must not sit behind. */
export const ARENA_OBSTACLES: { x: number; z: number; r: number }[] = [
  { x: -16.4, z: -10.8, r: 1.5 },
  { x: -11.2, z: -13.6, r: 1.2 },
  { x: 16.2, z: -10.2, r: 1.4 },
  { x: 11.4, z: -14.2, r: 1.5 },
  { x: -18.4, z: 1.8, r: 1.3 },
  { x: 18.1, z: 3.2, r: 1.5 },
  { x: -12.8, z: 12.8, r: 1.2 },
  { x: 13.6, z: 13.1, r: 1.3 },
  { x: -19.4, z: -5.2, r: 1.8 },
  { x: 19.6, z: -4.2, r: 1.8 },
  { x: 0, z: -15.5, r: 7.2 },
];

function pillar(scene: THREE.Scene, x: number, z: number, height: number, broken = false, rot = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rot;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 2.1), rockMatDark);
  plinth.position.y = 0.21;
  plinth.castShadow = plinth.receiveShadow = true;
  group.add(plinth);
  const step = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.4, 8), stoneMat);
  step.position.y = 0.55;
  step.castShadow = step.receiveShadow = true;
  group.add(step);

  const actualH = height;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.7, actualH, 9, 3), stoneMat);
  shaft.position.y = actualH / 2 + 0.7;
  shaft.castShadow = shaft.receiveShadow = true;
  shaft.rotation.y = rot * 0.25;
  group.add(shaft);

  // Fluting / wear bands
  for (let i = 0; i < 2; i++) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.12, 9), rockMatDark);
    band.position.y = 1.5 + i * (actualH * 0.55);
    group.add(band);
  }

  if (broken) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.6, 0.7, 7), stoneMat);
    cap.position.set(0.08, actualH + 1.0, 0.03);
    cap.rotation.z = 0.24;
    cap.rotation.x = 0.12;
    cap.castShadow = true;
    group.add(cap);
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), rockMatLight);
    chunk.position.set(0.5, actualH + 1.4, 0.2);
    chunk.castShadow = true;
    group.add(chunk);
  } else {
    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.34, 1.8), rockMatLight);
    capital.position.y = actualH + 0.87;
    capital.castShadow = capital.receiveShadow = true;
    group.add(capital);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.4, 1.35), stoneMat);
    top.position.y = actualH + 1.22;
    top.castShadow = true;
    group.add(top);
  }
  scene.add(group);
  return group;
}

function statue(scene: THREE.Scene, x: number, z: number, facing: number) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = facing;
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 2.4), rockMatDark);
  base.position.y = 0.65;
  base.castShadow = base.receiveShadow = true;
  group.add(base);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 2.5, 6), rockMat);
  body.position.y = 2.5;
  body.castShadow = true;
  group.add(body);
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 0.8), rockMat);
  shoulders.position.y = 3.65;
  shoulders.castShadow = true;
  group.add(shoulders);
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), rockMatLight);
  head.position.y = 4.25;
  head.castShadow = true;
  group.add(head);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.7, 5), stoneMat);
  crown.position.y = 4.75;
  crown.castShadow = true;
  group.add(crown);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.1, 0.4), rockMat);
    arm.position.set(side * 0.95, 2.8, 0.1);
    arm.rotation.z = side * 0.12;
    arm.castShadow = true;
    group.add(arm);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.4, 6), rockMatLight);
    staff.position.set(side * 1.15, 3.1, 0.25);
    staff.rotation.z = side * 0.08;
    group.add(staff);
  }
  // Weathered missing shoulder chunk
  const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), rockMatDark);
  chunk.position.set(0.9, 3.35, 0.35);
  group.add(chunk);
  scene.add(group);
  return group;
}

function banner(scene: THREE.Scene, x: number, y: number, z: number, color: string) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), rockMatDark);
  rod.rotation.z = Math.PI / 2;
  group.add(rod);
  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 2.7, 4, 6),
    new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide })
  );
  cloth.position.y = -1.38;
  const pos = cloth.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    pos.setZ(i, Math.sin(px * 3 + py) * 0.08);
    if (py < -1.2) pos.setY(i, py + Math.sin(px * 5) * 0.16);
  }
  cloth.castShadow = true;
  group.add(cloth);
  const emblem = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 18),
    new THREE.MeshBasicMaterial({ color: 0xd9b15e, transparent: true, opacity: 0.75 })
  );
  emblem.position.set(0, -1.2, 0.03);
  group.add(emblem);
  scene.add(group);
  return group;
}

export function buildArena(scene: THREE.Scene): Arena {
  const rand = seeded(4271);

  scene.fog = new THREE.FogExp2(0xc9d5cd, 0.0105);

  const sky = makeSky();
  scene.add(sky);

  // ---------- Lighting ----------
  const hemi = new THREE.HemisphereLight(0xc3e4ff, 0x6d5a41, 1.15);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffd2a0, 2.25);
  sun.position.set(-26, 34, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -26;
  sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0x86bfe8, 0.5);
  fill.position.set(20, 14, -18);
  scene.add(fill);

  const warm = new THREE.PointLight(0xffb25c, 22, 40, 1.8);
  warm.position.set(8, 7, -13);
  scene.add(warm);

  // ---------- Platform ----------
  const stoneTex = makeStoneTexture();
  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(43, 34),
    new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.94, metalness: 0.02 })
  );
  top.rotation.x = -Math.PI / 2;
  top.receiveShadow = true;
  scene.add(top);

  const under = new THREE.Mesh(new THREE.BoxGeometry(43, 6, 34), rockMatDark);
  under.position.y = -3.05;
  under.receiveShadow = true;
  scene.add(under);

  // Jagged floating underside
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const radius = 9 + rand() * 9;
    const h = 16 + rand() * 16;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4 + rand() * 4, h, 6), i % 2 ? rockMat : rockMatDark);
    // Rotated so the broad base joins the platform underside and the tip hangs downward.
    cone.position.set(
      Math.cos(angle) * radius,
      -1.4 - h / 2 - rand() * 3,
      Math.sin(angle) * radius * 0.8
    );
    cone.rotation.z = Math.PI;
    cone.rotation.y = rand() * 3;
    cone.scale.set(1, 1, 0.8);
    cone.receiveShadow = true;
    scene.add(cone);
  }

  // Worn inlaid circle
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x6e6049, roughness: 1 });
  for (const r of [7.6, 8.0]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 3, 120), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.012;
    scene.add(ring);
  }

  // Border slabs (some broken/missing)
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x8a7962, roughness: 1, flatShading: true });
  const addSlab = (x: number, z: number, w: number, d: number, h: number) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), edgeMat);
    slab.position.set(x, h / 2 - 0.02, z);
    slab.rotation.y = (rand() - 0.5) * 0.08;
    slab.castShadow = slab.receiveShadow = true;
    scene.add(slab);
  };
  for (let i = -8; i <= 8; i++) {
    if (rand() > 0.24) addSlab(i * 2.55, -16.6, 2.5, 0.8, 0.34 + rand() * 0.36);
    if (rand() > 0.32) addSlab(i * 2.55, 16.6, 2.5, 0.8, 0.3 + rand() * 0.3);
  }
  for (let i = -6; i <= 6; i++) {
    if (rand() > 0.3) addSlab(-21.2, i * 2.7, 0.8, 2.6, 0.3 + rand() * 0.4);
    if (rand() > 0.3) addSlab(21.2, i * 2.7, 0.8, 2.6, 0.3 + rand() * 0.4);
  }

  // Rubble
  for (let i = 0; i < 54; i++) {
    const edge = rand() > 0.45;
    let x = (rand() - 0.5) * 40;
    let z = (rand() - 0.5) * 31;
    if (edge) {
      if (rand() > 0.5) x = (rand() > 0.5 ? 1 : -1) * (14 + rand() * 6);
      else z = (rand() > 0.5 ? 1 : -1) * (10 + rand() * 5);
    }
    if (Math.abs(x) < 7 && Math.abs(z) < 5.5) continue;
    const size = 0.16 + rand() * 0.46;
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(size, 0),
      rand() > 0.5 ? rockMat : rand() > 0.5 ? rockMatLight : rockMatDark
    );
    chunk.position.set(x, size * 0.5, z);
    chunk.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    chunk.scale.y = 0.6 + rand() * 0.5;
    chunk.castShadow = chunk.receiveShadow = true;
    scene.add(chunk);
  }

  // A few flat offcuts along the outer apron (kept clear of the fight lens).
  for (let i = 0; i < 10; i++) {
    const side = rand() > 0.5 ? 1 : -1;
    const alongX = rand() > 0.5;
    const x = alongX ? side * (17.5 + rand() * 2.5) : (rand() - 0.5) * 34;
    const z = alongX ? (rand() - 0.5) * 26 : side * (13.4 + rand() * 1.8);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.9 + rand(), 0.035, 0.8 + rand()), rockMatLight);
    slab.position.set(x, 0.02, z);
    slab.rotation.y = rand() * 3;
    slab.receiveShadow = true;
    scene.add(slab);
  }

  // Grass
  const grassGeo = new THREE.ConeGeometry(0.05, 0.3, 3);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4f6236, roughness: 1 });
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, 150);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 150; i++) {
    let x = (rand() - 0.5) * 41;
    let z = (rand() - 0.5) * 32;
    if (rand() > 0.25) {
      if (rand() > 0.5) x = (rand() > 0.5 ? 1 : -1) * (11 + rand() * 10);
      else z = (rand() > 0.5 ? 1 : -1) * (8 + rand() * 8);
    }
    dummy.position.set(x, 0.13, z);
    dummy.rotation.set((rand() - 0.5) * 0.3, rand() * 3, (rand() - 0.5) * 0.3);
    const s = 0.7 + rand() * 1.2;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  grass.castShadow = false;
  scene.add(grass);

  const moss = new THREE.InstancedMesh(new THREE.CircleGeometry(0.7, 7), mossMat, 18);
  for (let i = 0; i < 18; i++) {
    dummy.position.set((rand() - 0.5) * 38, 0.015, (rand() - 0.5) * 30);
    dummy.rotation.set(-Math.PI / 2, 0, rand() * 3);
    dummy.scale.setScalar(0.24 + rand() * 0.62);
    dummy.updateMatrix();
    moss.setMatrixAt(i, dummy.matrix);
  }
  scene.add(moss);

  // ---------- Ruins ----------
  pillar(scene, -16.4, -10.8, 5.4, false, 0.2);
  pillar(scene, -11.2, -13.6, 2.5, true, 0.5);
  pillar(scene, 16.2, -10.2, 4.2, true, -0.3);
  pillar(scene, 11.4, -14.2, 6.2, false, 0.1);
  pillar(scene, -18.4, 1.8, 3.1, true, 1.1);
  pillar(scene, 18.1, 3.2, 5.8, false, -0.4);
  pillar(scene, -12.8, 12.8, 2.2, true, 0.7);
  pillar(scene, 13.6, 13.1, 3.8, true, 0.35);

  // Great arch
  const arch = new THREE.Group();
  arch.position.set(0, 0, -15.5);
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 7.5, 9, 2), stoneMat);
    p.position.set(side * 5.4, 3.75, 0);
    p.castShadow = p.receiveShadow = true;
    arch.add(p);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.8, 2.7), rockMatDark);
    base.position.set(side * 5.4, 0.4, 0);
    base.castShadow = true;
    arch.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.5, 2.3), rockMatLight);
    cap.position.set(side * 5.4, 7.7, 0);
    cap.castShadow = true;
    arch.add(cap);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.2, 1.1, 1.8), stoneMat);
  lintel.position.set(0, 8.45, 0);
  lintel.castShadow = lintel.receiveShadow = true;
  arch.add(lintel);
  const brokenLintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 1.9), rockMatLight);
  brokenLintel.position.set(3.8, 9.35, 0);
  brokenLintel.rotation.z = 0.16;
  brokenLintel.castShadow = true;
  arch.add(brokenLintel);
  const seal = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 24),
    new THREE.MeshStandardMaterial({ color: 0x6d7f76, roughness: 0.8, metalness: 0.2 })
  );
  seal.position.set(0, 8.45, 0.92);
  arch.add(seal);
  scene.add(arch);

  statue(scene, -19.4, -5.2, 0.85);
  statue(scene, 19.6, -4.2, -0.85);

  banner(scene, 5.4, 7.9, -14.7, "#9e2f31");
  banner(scene, -5.4, 7.9, -14.7, "#2a5e7c");

  // ---------- Distant landscape ----------
  const spireGroup = new THREE.Group();
  scene.add(spireGroup);
  const distantMat = new THREE.MeshStandardMaterial({ color: 0x7d8a86, roughness: 1, flatShading: true });
  const distantMat2 = new THREE.MeshStandardMaterial({ color: 0x6b7a77, roughness: 1, flatShading: true });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 + rand() * 0.2;
    const dist = 72 + rand() * 72;
    const h = 14 + rand() * 34;
    const g = new THREE.Group();
    g.position.set(Math.cos(angle) * dist, -30 + rand() * 10, Math.sin(angle) * dist * 0.9);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4 + rand() * 6, 7 + rand() * 9, h, 6), i % 3 === 0 ? distantMat : distantMat2);
    base.position.y = h / 2;
    base.rotation.y = rand() * 3;
    g.add(base);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(3 + rand() * 4, 8 + rand() * 12, 5), distantMat2);
    peak.position.y = h + 4;
    peak.rotation.y = rand();
    g.add(peak);
    if (rand() > 0.55) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 0.5, 6), mossMat);
      cap.position.y = h + 1.4;
      g.add(cap);
    }
    spireGroup.add(g);
  }

  // ---------- Clouds ----------
  const cloudTex = makeCloudTexture();
  const clouds: { sprite: THREE.Sprite; speed: number; baseY: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const mat = new THREE.SpriteMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.6 + rand() * 0.3,
      depthWrite: false,
      color: rand() > 0.5 ? 0xfff8ec : 0xf2e6d8,
    });
    const sprite = new THREE.Sprite(mat);
    const angle = rand() * Math.PI * 2;
    const dist = 10 + rand() * 75;
    sprite.position.set(Math.cos(angle) * dist, -12 - rand() * 10, Math.sin(angle) * dist);
    sprite.scale.set(20 + rand() * 26, 9 + rand() * 10, 1);
    scene.add(sprite);
    clouds.push({ sprite, speed: 0.35 + rand() * 0.9, baseY: sprite.position.y });
  }

  // God rays
  const rayTex = makeRadialTexture("#fff2d4", "rgba(255,225,168,0)");
  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: rayTex,
      transparent: true,
      opacity: 0.1 + rand() * 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(7 + rand() * 6, 55), mat);
    ray.position.set(-24 + i * 10, 18, -35 - rand() * 20);
    ray.rotation.z = -0.34 + rand() * 0.18;
    scene.add(ray);
  }

  // ---------- Atmosphere particles ----------
  const dustCount = 280;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (rand() - 0.5) * 46;
    dustPos[i * 3 + 1] = 0.3 + rand() * 9;
    dustPos[i * 3 + 2] = (rand() - 0.5) * 34;
    dustSeed[i] = rand();
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      map: makeRadialTexture("#fff3d8", "rgba(255,243,216,0)"),
      size: 0.12,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
  );
  scene.add(dust);

  // Falling leaves
  const leaves: { mesh: THREE.Mesh; vy: number; vx: number; phase: number }[] = [];
  const leafGeo = new THREE.PlaneGeometry(0.13, 0.07);
  const leafMat = new THREE.MeshBasicMaterial({ color: 0x98a353, side: THREE.DoubleSide });
  const leafMat2 = new THREE.MeshBasicMaterial({ color: 0xb78e4e, side: THREE.DoubleSide });
  for (let i = 0; i < 36; i++) {
    const mesh = new THREE.Mesh(leafGeo, rand() > 0.5 ? leafMat : leafMat2);
    mesh.position.set((rand() - 0.5) * 36, 0.5 + rand() * 10, (rand() - 0.5) * 28);
    mesh.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    scene.add(mesh);
    leaves.push({ mesh, vy: 0.25 + rand() * 0.6, vx: 0.2 + rand() * 0.5, phase: rand() * 6 });
  }

  // Birds
  const birds: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const bird = new THREE.Group() as unknown as THREE.Mesh;
    const mat = new THREE.MeshBasicMaterial({ color: 0x394a52 });
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.14), mat);
      wing.position.x = s * 0.35;
      wing.rotation.y = s * 0.35;
      (bird as unknown as THREE.Group).add(wing);
    }
    bird.position.set(-20 + i * 8, 17 + rand() * 5, -24 - i * 3);
    scene.add(bird);
    birds.push(bird);
  }

  // Faint embers near the arena
  const emberGeo = new THREE.BufferGeometry();
  const emberPos = new Float32Array(80 * 3);
  for (let i = 0; i < 80; i++) {
    emberPos[i * 3] = (rand() - 0.5) * 26;
    emberPos[i * 3 + 1] = rand() * 4;
    emberPos[i * 3 + 2] = (rand() - 0.5) * 20;
  }
  emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
  const embers = new THREE.Points(
    emberGeo,
    new THREE.PointsMaterial({
      map: makeSparkTexture("#ffc878"),
      color: 0xffb76a,
      size: 0.16,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(embers);

  const update = (dt: number, elapsed: number) => {
    for (const c of clouds) {
      c.sprite.position.x += c.speed * dt;
      if (c.sprite.position.x > 92) c.sprite.position.x = -92;
      c.sprite.position.y = c.baseY + Math.sin(elapsed * 0.13 + c.speed) * 0.6;
    }
    const positions = dustGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < dustCount; i++) {
      positions[i * 3 + 1] += dt * (0.06 + dustSeed[i] * 0.11);
      positions[i * 3] += Math.sin(elapsed * 0.35 + dustSeed[i] * 9) * dt * 0.16;
      if (positions[i * 3 + 1] > 9.5) positions[i * 3 + 1] = 0.2;
    }
    dustGeo.attributes.position.needsUpdate = true;

    for (const leaf of leaves) {
      leaf.mesh.position.y -= leaf.vy * dt;
      leaf.mesh.position.x += Math.sin(elapsed + leaf.phase) * dt * leaf.vx;
      leaf.mesh.rotation.x += dt * 1.4;
      leaf.mesh.rotation.z += dt * 0.9;
      if (leaf.mesh.position.y < 0.1) {
        leaf.mesh.position.y = 8 + Math.random() * 4;
        leaf.mesh.position.x = (Math.random() - 0.5) * 36;
        leaf.mesh.position.z = (Math.random() - 0.5) * 28;
      }
    }

    for (let i = 0; i < birds.length; i++) {
      const bird = birds[i];
      const a = elapsed * 0.12 + i * 1.2;
      bird.position.x = Math.cos(a) * (26 + i * 3);
      bird.position.z = -18 + Math.sin(a) * 16;
      bird.position.y = 18 + Math.sin(a * 2 + i) * 1.6;
      bird.rotation.z = Math.sin(elapsed * 3 + i) * 0.18;
      bird.rotation.y = -a + Math.PI;
    }

    embers.position.y = Math.sin(elapsed * 0.25) * 0.6;
    warm.intensity = 20 + Math.sin(elapsed * 1.4) * 3;
  };

  return { update, sun };
}
