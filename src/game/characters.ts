import * as THREE from "three";
import type { Fighter } from "./data";
import { makeKanjiTexture } from "./textures";

export type AnimState =
  | "idle"
  | "run"
  | "dash"
  | "block"
  | "light"
  | "heavy"
  | "hurt"
  | "beam"
  | "buff"
  | "rush"
  | "bomb"
  | "ko"
  | "win";

let gradientMap: THREE.DataTexture | null = null;
function toonGradient(): THREE.DataTexture {
  if (gradientMap) return gradientMap;
  const data = new Uint8Array([74, 148, 210, 255]);
  gradientMap = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.generateMipmaps = false;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

const outlineMat = new THREE.MeshBasicMaterial({
  color: 0x0a0b11,
  side: THREE.BackSide,
  transparent: false,
});
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x101018 });
const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fbff });
const metalMat = new THREE.MeshStandardMaterial({ color: 0xc4d2da, roughness: 0.42, metalness: 0.7 });

export interface Joint {
  group: THREE.Group;
  base: THREE.Vector3;
  target: THREE.Vector3;
}

function makeJoint(parent: THREE.Object3D, x: number, y: number, z = 0): Joint {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return { group, base: new THREE.Vector3(x, y, z), target: new THREE.Vector3() };
}

export interface PartOptions {
  outline?: boolean;
  rot?: [number, number, number];
  scale?: [number, number, number];
  cast?: boolean;
}

export class FighterRig {
  root = new THREE.Group();
  model = new THREE.Group();
  hips = new THREE.Group();
  torso = new THREE.Group();
  head = new THREE.Group();
  armL: Joint;
  armR: Joint;
  legL: Joint;
  legR: Joint;
  kneeL: Joint;
  kneeR: Joint;
  elbowL: Joint;
  elbowR: Joint;
  handL: THREE.Mesh;
  handR: THREE.Mesh;

  state: AnimState = "idle";
  time = 0;
  duration = Infinity;
  blocking = false;
  moving = 0;
  private materials: THREE.MeshToonMaterial[] = [];
  private flashTime = 0;
  private flashColor = new THREE.Color("#ffffff");
  private koSide = 1;
  private winTimer = 0;

  constructor(public def: Fighter) {
    this.root.add(this.model);
    this.model.scale.setScalar(def.id === "luffy" ? 0.98 : def.id === "naruto" ? 0.96 : 1.02);

    this.hips.position.set(0, 1.02, 0);
    this.model.add(this.hips);
    this.hips.add(this.torso);
    this.torso.add(this.head);

    this.armL = makeJoint(this.hips, 0.41, 0.56);
    this.armR = makeJoint(this.hips, -0.41, 0.56);
    this.legL = makeJoint(this.hips, 0.165, -0.02);
    this.legR = makeJoint(this.hips, -0.165, -0.02);

    this.elbowL = makeJoint(this.armL.group, 0, -0.37);
    this.elbowR = makeJoint(this.armR.group, 0, -0.37);
    this.kneeL = makeJoint(this.legL.group, 0, -0.47);
    this.kneeR = makeJoint(this.legR.group, 0, -0.47);

    this.handL = this.buildArm(this.armL, this.elbowL, 1);
    this.handR = this.buildArm(this.armR, this.elbowR, -1);
    this.buildLeg(this.legL, this.kneeL, 1);
    this.buildLeg(this.legR, this.kneeR, -1);

    this.head.position.set(0, 0.82, 0);
    this.buildTorso();
    this.buildHead();
    if (def.sword) this.buildSword();
    this.resetPose();

    this.model.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = false;
      }
    });
  }

  private mat(color: string): THREE.MeshToonMaterial {
    const m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: toonGradient() });
    this.materials.push(m);
    return m;
  }

  private part(
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    material: THREE.Material | string,
    pos: [number, number, number],
    opts: PartOptions = {}
  ): THREE.Mesh {
    const mat = typeof material === "string" ? this.mat(material) : material;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    if (opts.rot) mesh.rotation.set(...opts.rot);
    if (opts.scale) mesh.scale.set(...opts.scale);
    mesh.castShadow = opts.cast !== false;
    if (opts.outline) {
      const outline = new THREE.Mesh(geo, outlineMat);
      outline.scale.setScalar(1.055);
      outline.castShadow = false;
      mesh.add(outline);
    }
    parent.add(mesh);
    return mesh;
  }

  private buildTorso() {
    const c = this.def.colors;
    const outfit = this.def.outfit;
    const torsoMain = outfit === "gi" ? c.gi : outfit === "pirate" ? c.gi : outfit === "ninja" ? c.gi : "#1a1e27";
    const pants = outfit === "gi" ? c.gi : outfit === "pirate" ? "#2f5b8f" : outfit === "ninja" ? "#242837" : "#151922";

    // Chest
    this.part(this.torso, new THREE.CapsuleGeometry(0.27, 0.24, 6, 14), torsoMain, [0, 0.38, 0], {
      outline: true,
      scale: [1.14, 1, 0.82],
    });
    // Waist / belt
    this.part(this.torso, new THREE.CylinderGeometry(0.245, 0.235, 0.13, 14), c.belt, [0, 0.04, 0], {
      outline: true,
      scale: [1.12, 1, 0.88],
    });
    this.part(this.torso, new THREE.CylinderGeometry(0.08, 0.08, 0.15, 8), c.accent, [0.05, 0.04, 0.2], {
      rot: [0, 0, -0.5],
      scale: [1, 1, 0.5],
    });
    // Neck
    this.part(this.torso, new THREE.CylinderGeometry(0.085, 0.1, 0.16, 10), c.skin, [0, 0.68, 0]);

    if (outfit === "gi") {
      // Blue undershirt + collar
      this.part(this.torso, new THREE.BoxGeometry(0.3, 0.16, 0.05), c.undershirt, [0, 0.56, 0.2], {
        rot: [-0.1, 0, 0],
      });
      this.part(this.torso, new THREE.BoxGeometry(0.06, 0.32, 0.04), c.accent, [-0.09, 0.48, 0.245], {
        rot: [0, 0, -0.32],
      });
      this.part(this.torso, new THREE.BoxGeometry(0.06, 0.32, 0.04), c.accent, [0.09, 0.48, 0.245], {
        rot: [0, 0, 0.32],
      });
      // Sleeve caps
      this.part(this.torso, new THREE.CylinderGeometry(0.12, 0.1, 0.1, 8), c.gi, [0.37, 0.55, 0]);
      this.part(this.torso, new THREE.CylinderGeometry(0.12, 0.1, 0.1, 8), c.gi, [-0.37, 0.55, 0]);
    } else if (outfit === "pirate") {
      // Open red shirt with exposed chest
      this.part(this.torso, new THREE.BoxGeometry(0.24, 0.5, 0.06), c.skin, [0, 0.38, 0.2]);
      this.part(this.torso, new THREE.BoxGeometry(0.14, 0.44, 0.07), c.gi, [-0.19, 0.4, 0.2], {
        rot: [0, 0, -0.08],
      });
      this.part(this.torso, new THREE.BoxGeometry(0.14, 0.44, 0.07), c.gi, [0.19, 0.4, 0.2], {
        rot: [0, 0, 0.08],
      });
      // Yellow sash
      this.part(this.torso, new THREE.BoxGeometry(0.5, 0.12, 0.42), c.belt, [0, 0.08, 0], {
        rot: [0, 0, 0.06],
      });
      this.part(this.torso, new THREE.BoxGeometry(0.11, 0.44, 0.06), c.belt, [0.2, -0.12, 0.26], {
        rot: [0, 0, 0.1],
      });
      this.part(this.torso, new THREE.BoxGeometry(0.09, 0.34, 0.06), c.belt, [0.31, -0.06, 0.23], {
        rot: [0, 0, 0.28],
      });
    } else if (outfit === "ninja") {
      this.part(this.torso, new THREE.BoxGeometry(0.3, 0.42, 0.06), c.undershirt, [0, 0.4, 0.19]);
      this.part(this.torso, new THREE.BoxGeometry(0.34, 0.14, 0.08), c.accent, [0, 0.17, 0.2]);
      this.part(this.torso, new THREE.CylinderGeometry(0.12, 0.1, 0.12, 8), c.accent, [0.37, 0.55, 0]);
      this.part(this.torso, new THREE.CylinderGeometry(0.12, 0.1, 0.12, 8), c.accent, [-0.37, 0.55, 0]);
    } else {
      // Soul reaper robe
      this.part(this.torso, new THREE.BoxGeometry(0.22, 0.44, 0.06), c.skin, [0, 0.4, 0.2]);
      this.part(this.torso, new THREE.BoxGeometry(0.15, 0.48, 0.07), c.accent, [-0.16, 0.42, 0.21], {
        rot: [0, 0, -0.18],
      });
      this.part(this.torso, new THREE.BoxGeometry(0.15, 0.48, 0.07), c.accent, [0.16, 0.42, 0.21], {
        rot: [0, 0, 0.18],
      });
      this.part(this.torso, new THREE.BoxGeometry(0.44, 0.09, 0.4), c.belt, [0, 0.11, 0]);
    }

    // Skirt / gi bottom
    this.part(
      this.torso,
      new THREE.CylinderGeometry(0.28, outfit === "robe" ? 0.34 : 0.26, 0.34, 12),
      outfit === "robe" ? "#121620" : outfit === "pirate" ? "#2f5b8f" : pants,
      [0, -0.2, 0],
      { outline: true, scale: [1.02, 1, 0.86] }
    );

    // Emblem on back and chest
    const geo = new THREE.CircleGeometry(0.085, 24);
    const kanji = makeKanjiTexture(this.def.emblem, "#17294f", "#f2ecdd");
    const emblemMat = new THREE.MeshBasicMaterial({ map: kanji, transparent: true });
    const front = new THREE.Mesh(geo, emblemMat);
    front.position.set(0.17, 0.45, 0.238);
    front.rotation.z = -0.1;
    this.torso.add(front);
    const backMat = new THREE.MeshBasicMaterial({ map: kanji, transparent: true });
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), backMat);
    back.position.set(0, 0.4, -0.235);
    back.rotation.y = Math.PI;
    this.torso.add(back);
  }

  private buildHead() {
    const c = this.def.colors;
    this.part(this.head, new THREE.SphereGeometry(0.215, 20, 16), c.skin, [0, 0, 0], {
      outline: true,
      scale: [0.98, 1.06, 0.96],
    });
    // Jaw / chin definition
    this.part(this.head, new THREE.SphereGeometry(0.16, 16, 12), c.skin, [0, -0.07, 0.04], {
      scale: [0.92, 0.8, 0.92],
    });
    // Ears
    this.part(this.head, new THREE.SphereGeometry(0.05, 8, 8), c.skin, [0.205, -0.01, 0], {
      scale: [0.5, 1, 0.7],
    });
    this.part(this.head, new THREE.SphereGeometry(0.05, 8, 8), c.skin, [-0.205, -0.01, 0], {
      scale: [0.5, 1, 0.7],
    });
    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.034, 10, 8);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(0.077, 0.025, 0.192);
    eyeL.scale.set(0.95, 1.25, 0.5);
    this.head.add(eyeL);
    const eyeR = eyeL.clone();
    eyeR.position.x = -0.077;
    this.head.add(eyeR);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), whiteMat);
    glint.position.set(0.085, 0.045, 0.218);
    this.head.add(glint);
    const glint2 = glint.clone();
    glint2.position.x = -0.069;
    this.head.add(glint2);
    // Brows
    this.part(this.head, new THREE.BoxGeometry(0.075, 0.016, 0.02), c.hair, [0.078, 0.085, 0.19], {
      rot: [0, 0, -0.28],
    });
    this.part(this.head, new THREE.BoxGeometry(0.075, 0.016, 0.02), c.hair, [-0.078, 0.085, 0.19], {
      rot: [0, 0, 0.28],
    });
    // Nose + mouth
    this.part(this.head, new THREE.BoxGeometry(0.032, 0.055, 0.05), c.skin, [0, -0.03, 0.205], {
      rot: [0.25, 0, 0],
    });
    const mouth = this.part(
      this.head,
      new THREE.BoxGeometry(this.def.id === "luffy" ? 0.09 : 0.07, 0.016, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x6c3a35 }),
      [0, -0.115, 0.198]
    );
    mouth.castShadow = false;

    // Luffy's scar
    if (this.def.id === "luffy") {
      this.part(this.head, new THREE.BoxGeometry(0.05, 0.008, 0.01), new THREE.MeshBasicMaterial({ color: 0x7e3f33 }), [
        0.115,
        -0.06,
        0.195,
      ]);
      this.part(this.head, new THREE.BoxGeometry(0.008, 0.04, 0.01), new THREE.MeshBasicMaterial({ color: 0x7e3f33 }), [
        0.132,
        -0.043,
        0.195,
      ]);
    }
    // Naruto whiskers
    if (this.def.id === "naruto") {
      for (let i = 0; i < 3; i++) {
        for (const s of [-1, 1]) {
          this.part(
            this.head,
            new THREE.BoxGeometry(0.042, 0.007, 0.012),
            new THREE.MeshBasicMaterial({ color: 0x95604b }),
            [s * 0.115, -0.015 - i * 0.022, 0.185],
            { rot: [0, 0, s * 0.2], cast: false }
          );
        }
      }
    }

    this.buildHair();
    if (this.def.hat) this.buildHat();
    if (this.def.headband) this.buildHeadband();
  }

  private buildHair() {
    const style = this.def.hairStyle;
    const color = this.def.colors.hair;
    const cap = this.part(
      this.head,
      new THREE.SphereGeometry(0.222, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      color,
      [0, 0.018, -0.005],
      { scale: [1.01, 1.04, 1.02], outline: true }
    );
    cap.rotation.x = -0.08;

    const configs: Record<string, { count: number; len: number; width: number; tilt: number }> = {
      spiky: { count: 18, len: 0.34, width: 0.085, tilt: 1.0 },
      messy: { count: 10, len: 0.17, width: 0.085, tilt: 0.8 },
      blond: { count: 16, len: 0.36, width: 0.075, tilt: 1.05 },
      swept: { count: 13, len: 0.28, width: 0.08, tilt: 0.9 },
    };
    const cfg = configs[style];
    const rand = (i: number) => {
      const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    for (let i = 0; i < cfg.count; i++) {
      const angle = (i / cfg.count) * Math.PI * 2 + rand(i) * 0.4;
      const ring = 0.1 + rand(i + 3) * 0.1;
      const up = style === "messy" ? 0.7 + rand(i + 5) * 0.35 : 0.35 + rand(i + 5) * 0.9;
      const dir = new THREE.Vector3(Math.cos(angle) * cfg.tilt, up, Math.sin(angle) * cfg.tilt - 0.15).normalize();
      if (style === "swept") dir.z -= 0.65;
      const len = cfg.len * (0.65 + rand(i + 9) * 0.7);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(cfg.width, len, 5), this.mat(color));
      cone.position.set(dir.x * ring, 0.16 + dir.y * 0.12, dir.z * ring - 0.02);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      cone.castShadow = true;
      const outline = new THREE.Mesh(cone.geometry, outlineMat);
      outline.scale.setScalar(1.06);
      cone.add(outline);
      this.head.add(cone);
    }
    if (style === "swept") {
      this.part(this.head, new THREE.BoxGeometry(0.08, 0.28, 0.06), color, [0.02, 0.02, -0.19], {
        rot: [0.2, 0, 0.1],
      });
    }
  }

  private buildHat() {
    const hat = new THREE.Group();
    hat.position.set(0, 0.235, -0.01);
    hat.rotation.set(-0.05, 0, 0.08);
    const straw = this.mat("#e8c469");
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.035, 24), straw);
    brim.castShadow = true;
    hat.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.26, 0.17, 20), straw);
    crown.position.y = 0.09;
    crown.castShadow = true;
    hat.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.262, 0.055, 20), this.mat("#a82c2c"));
    band.position.y = 0.04;
    hat.add(band);
    const brimOutline = new THREE.Mesh(brim.geometry, outlineMat);
    brimOutline.scale.setScalar(1.02);
    brim.add(brimOutline);
    this.head.add(hat);
  }

  private buildHeadband() {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.218, 0.218, 0.075, 18, 1, true, -0.9, 1.8),
      this.mat("#2b4776")
    );
    band.position.set(0, 0.095, 0);
    band.rotation.y = Math.PI / 2;
    band.castShadow = true;
    this.head.add(band);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.02), metalMat);
    plate.position.set(0, 0.095, 0.208);
    this.head.add(plate);
    const symbol = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.006, 6, 14),
      new THREE.MeshBasicMaterial({ color: 0x2f3d4a })
    );
    symbol.position.set(0, 0.096, 0.22);
    this.head.add(symbol);
  }

  private buildArm(shoulder: Joint, elbow: Joint, _side: 1 | -1): THREE.Mesh {
    const c = this.def.colors;
    const outfit = this.def.outfit;
    const sleeve =
      outfit === "gi" || outfit === "ninja"
        ? c.gi
        : outfit === "pirate"
          ? c.skin
          : c.undershirt;
    this.part(shoulder.group, new THREE.CapsuleGeometry(0.09, 0.19, 4, 10), sleeve, [0, -0.18, 0], {
      outline: true,
    });
    this.part(elbow.group, new THREE.CapsuleGeometry(0.077, 0.18, 4, 10), c.skin, [0, -0.16, 0], {
      outline: true,
    });
    // Wristband / cuff
    this.part(
      elbow.group,
      new THREE.CylinderGeometry(0.083, 0.083, 0.09, 10),
      outfit === "pirate" ? c.skin : c.accent,
      [0, -0.29, 0]
    );
    const hand = this.part(elbow.group, new THREE.SphereGeometry(0.088, 10, 8), c.skin, [0, -0.37, 0.015], {
      scale: [1, 0.95, 1.05],
    });
    // Knuckle notches
    this.part(hand, new THREE.BoxGeometry(0.14, 0.07, 0.05), c.skin, [0, 0.01, 0.06], { cast: false });
    return hand;
  }

  private buildLeg(hip: Joint, knee: Joint, _side: 1 | -1) {
    const c = this.def.colors;
    const outfit = this.def.outfit;
    const pants =
      outfit === "gi" ? c.gi : outfit === "pirate" ? "#2f5b8f" : outfit === "ninja" ? "#242837" : "#151922";
    const bootColor = outfit === "pirate" ? "#7c5433" : c.boot;
    this.part(hip.group, new THREE.CapsuleGeometry(0.115, 0.26, 4, 10), pants, [0, -0.23, 0], {
      outline: true,
    });
    this.part(knee.group, new THREE.CapsuleGeometry(0.093, 0.24, 4, 10), pants, [0, -0.21, 0], {
      outline: true,
    });
    // Boots
    this.part(
      knee.group,
      new THREE.CylinderGeometry(0.103, 0.092, outfit === "gi" ? 0.22 : 0.14, 10),
      bootColor,
      [0, -0.37, 0]
    );
    this.part(knee.group, new THREE.BoxGeometry(0.17, 0.1, 0.27), bootColor, [0, -0.455, 0.055], {
      outline: true,
    });
    if (outfit === "gi") {
      this.part(knee.group, new THREE.BoxGeometry(0.19, 0.05, 0.28), "#e8c04a", [0, -0.42, 0.05]);
    }
  }

  private buildSword() {
    const group = new THREE.Group();
    group.position.set(0.05, 0.35, -0.27);
    group.rotation.set(0.12, 0, -0.72);
    // Wrapped blade
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.55, 0.055), new THREE.MeshStandardMaterial({
      color: 0xe9edf2,
      roughness: 0.35,
      metalness: 0.55,
    }));
    blade.position.y = 0.15;
    blade.castShadow = true;
    group.add(blade);
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0xf2f1ea, roughness: 0.8 });
    for (let i = 0; i < 5; i++) {
      const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.09, 0.075), wrapMat);
      wrap.position.y = -0.36 + i * 0.16;
      wrap.rotation.z = 0.25;
      group.add(wrap);
    }
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.11), metalMat);
    guard.position.y = -0.48;
    group.add(guard);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0x9f2837, roughness: 0.7 }));
    handle.position.y = -0.7;
    group.add(handle);
    this.torso.add(group);
  }

  respawnReset() {
    this.state = "idle";
    this.time = 0;
    this.duration = Infinity;
    this.blocking = false;
    this.moving = 0;
    this.model.rotation.set(0, 0, 0);
    this.model.position.set(0, 0, 0);
    this.flashTime = 0;
    this.koSide = 1;
  }

  play(state: AnimState, duration?: number) {
    if (this.state === "ko" && state !== "idle" && state !== "ko") return;
    this.state = state;
    this.time = 0;
    this.duration = duration ?? Infinity;
    if (state === "ko") this.koSide = this.def.id === "luffy" ? 1 : -1;
  }

  setBlocking(v: boolean) {
    this.blocking = v;
  }

  hitFlash(color = "#ffffff") {
    this.flashColor = new THREE.Color(color);
    this.flashTime = 0.16;
  }

  getHandWorld(side: "L" | "R", target = new THREE.Vector3()): THREE.Vector3 {
    return (side === "L" ? this.handL : this.handR).getWorldPosition(target);
  }

  getChestWorld(target = new THREE.Vector3()): THREE.Vector3 {
    return this.torso.localToWorld(target.set(0, 0.42, 0.22));
  }

  private setJoint(j: Joint, x: number, y: number, z: number, blend: number) {
    j.group.rotation.x += (x - j.group.rotation.x) * blend;
    j.group.rotation.y += (y - j.group.rotation.y) * blend;
    j.group.rotation.z += (z - j.group.rotation.z) * blend;
  }

  private resetPose() {
    this.armL.group.rotation.set(-0.5, 0, 0.3);
    this.armR.group.rotation.set(-0.55, 0, -0.3);
    this.elbowL.group.rotation.set(-1.2, 0, 0);
    this.elbowR.group.rotation.set(-1.3, 0, 0);
    this.legL.group.rotation.set(-0.16, 0, 0.1);
    this.legR.group.rotation.set(0.1, 0, -0.1);
    this.kneeL.group.rotation.set(0.36, 0, 0);
    this.kneeR.group.rotation.set(0.26, 0, 0);
    this.hips.position.y = 1.02;
    this.torso.rotation.set(-0.08, 0.14, 0);
    this.head.rotation.set(0, -0.1, 0);
  }

  update(dt: number, moving: number, blocking: boolean) {
    this.moving = moving;
    this.blocking = blocking;
    this.time += dt;
    if (this.time > this.duration && this.state !== "ko" && this.state !== "idle" && this.state !== "run") {
      this.state = "idle";
      this.duration = Infinity;
    }

    // Flash decay
    if (this.flashTime > 0) {
      this.flashTime = Math.max(0, this.flashTime - dt);
      const k = this.flashTime / 0.16;
      for (const m of this.materials) {
        m.emissive.copy(this.flashColor);
        m.emissiveIntensity = k * 0.85;
      }
    } else {
      for (const m of this.materials) m.emissiveIntensity = 0;
    }

    const blend = 1 - Math.exp(-18 * dt);
    const state = this.state;
    const t = this.time;
    const u = Math.min(1, t / (this.duration === Infinity ? 1 : this.duration));
    const breathe = Math.sin(t * 2.1) * 0.02;

    // Default combat stance
    let shLx = -0.5, shLy = 0.08, shLz = 0.32;
    let elLx = -1.22, elLz = 0;
    let shRx = -0.56, shRy = -0.08, shRz = -0.32;
    let elRx = -1.3, elRz = 0;
    let hipLx = -0.18, hipLz = 0.11, kneeLx = 0.38;
    let hipRx = 0.12, hipRz = -0.11, kneeRx = 0.28;
    let torsoX = -0.08, torsoY = 0.12, torsoZ = 0;
    let headX = 0, headY = -0.08, headZ = 0;
    let hipsY = 1.02 + breathe;
    let modelY = 0;
    let modelRotX = 0;
    let modelRotZ = 0;

    if (moving > 0.1 && (state === "idle" || state === "run")) {
      const phase = t * 11;
      const swing = Math.sin(phase);
      const swing2 = Math.cos(phase);
      hipLx = -0.2 + swing * 0.72;
      hipRx = -0.2 - swing * 0.72;
      kneeLx = 0.34 + Math.max(0, -swing) * 0.85;
      kneeRx = 0.34 + Math.max(0, swing) * 0.85;
      shLx = -0.55 - swing * 0.6;
      shRx = -0.55 + swing * 0.6;
      elLx = -1.45;
      elRx = -1.45;
      torsoX = -0.18;
      torsoY = swing2 * 0.12;
      headY = -swing2 * 0.08;
      modelY = Math.abs(Math.sin(phase)) * 0.045;
      hipsY = 1.0 + breathe;
    }

    if (blocking && (state === "idle" || state === "block" || state === "run")) {
      shLx = -1.28; shLz = 0.62; elLx = -2.05; shLy = 0.4;
      shRx = -1.28; shRz = -0.62; elRx = -2.05; shRy = -0.4;
      torsoX = 0.04;
      torsoY = 0.05;
      headX = 0.05;
      hipsY = 0.97;
      modelY = 0;
    }

    if (state === "light") {
      const strike = u < 0.26 ? u / 0.26 : u < 0.52 ? 1 : 1 - (u - 0.52) / 0.48;
      shRx = -0.4 - 1.45 * strike;
      shRy = -0.1 + 0.65 * strike;
      elRx = -1.4 + 1.34 * strike;
      shLx = -0.9;
      elLx = -1.7;
      torsoY = 0.1 - 0.6 * strike;
      torsoX = -0.08 - 0.12 * strike;
      headY = 0.16 * strike;
      hipLx = -0.25;
      kneeLx = 0.4;
      modelY -= 0.02 * strike;
    } else if (state === "heavy") {
      const kick = u < 0.3 ? u / 0.3 : u < 0.58 ? 1 : 1 - (u - 0.58) / 0.42;
      const spin = Math.sin(u * Math.PI);
      hipRx = 0.1 - 1.65 * kick;
      kneeRx = 0.28 - 0.25 * kick;
      hipRz = -0.1 - 0.24 * kick;
      hipLx = -0.2 + 0.1 * kick;
      kneeLx = 0.38 - 0.1 * kick;
      shLx = -0.55 - 0.7 * kick;
      shLz = 0.32 + 0.3 * kick;
      shRx = -0.5 + 0.5 * spin;
      shRz = -0.32 - 0.6 * spin;
      torsoY = 0.12 - 0.7 * kick;
      torsoX = -0.08 + 0.18 * kick;
      torsoZ = 0.16 * kick;
      headY = 0.2 * kick;
    } else if (state === "hurt") {
      const k = Math.sin(Math.min(1, u) * Math.PI);
      torsoX = -0.08 + 0.46 * k;
      headX = 0.34 * k;
      shLx = -0.5 + 0.5 * k; shLz = 0.32 + 0.4 * k;
      shRx = -0.56 + 0.5 * k; shRz = -0.32 - 0.4 * k;
      elLx = -0.8; elRx = -0.8;
      hipLx = -0.1 + 0.1 * k;
      hipRx = 0.2 - 0.2 * k;
    } else if (state === "beam") {
      const charge = u < 0.42 ? u / 0.42 : 1;
      const fire = u > 0.42 ? Math.min(1, (u - 0.42) / 0.15) : 0;
      shLx = -0.5 - 0.75 * charge - 0.1 * fire;
      shRx = -0.56 - 0.75 * charge - 0.1 * fire;
      shLz = 0.9 * charge;
      shRz = -0.9 * charge;
      shLy = 0.55 * charge;
      shRy = -0.55 * charge;
      elLx = -1.2 + 1.02 * charge;
      elRx = -1.3 + 1.14 * charge;
      torsoX = -0.08 - 0.12 * charge;
      torsoY = 0.12 - 0.1 * fire;
      headY = 0;
      hipsY = 1.02 - 0.05 * charge;
      hipLz = 0.22; hipRz = -0.22;
      modelY = Math.sin(t * 24) * 0.012;
    } else if (state === "buff") {
      const flex = Math.sin(Math.min(1, u) * Math.PI);
      shLx = -0.2; shLz = 0.7 + flex * 0.3;
      shRx = -0.2; shRz = -0.7 - flex * 0.3;
      elLx = -2.2; elRx = -2.2;
      torsoX = 0.05; torsoY = 0;
      hipsY = 1.02 - flex * 0.14;
      hipLz = 0.24; hipRz = -0.24;
      kneeLx = 0.62; kneeRx = 0.62;
      headX = -0.16;
      modelY = Math.sin(t * 32) * 0.018;
      modelRotZ = Math.sin(t * 30) * 0.012;
    } else if (state === "rush") {
      shLx = -1.1; shRx = -1.15;
      elLx = -0.5; elRx = -0.5;
      shLz = 0.2; shRz = -0.2;
      torsoX = -0.55;
      headX = -0.2;
      hipLx = -0.55; hipRx = 0.45;
      kneeLx = 0.4; kneeRx = 0.9;
      hipsY = 0.94;
      modelRotX = -0.18;
    } else if (state === "bomb") {
      const lift = u < 0.45 ? u / 0.45 : u < 0.62 ? 1 : Math.max(0, 1 - (u - 0.62) / 0.18);
      const hurl = u > 0.62 ? 1 : 0;
      shLx = hurl ? -1.5 : -0.2;
      shRx = hurl ? -1.5 : -0.2;
      shLz = hurl ? 0.35 : 2.35 * lift;
      shRz = hurl ? -0.35 : -2.35 * lift;
      elLx = hurl ? -0.2 : -0.3;
      elRx = hurl ? -0.2 : -0.3;
      torsoX = hurl ? -0.2 : 0.12;
      headX = hurl ? 0 : -0.3;
      hipsY = 1.02 - 0.08 * lift;
      modelY = hurl ? 0 : Math.sin(t * 18) * 0.02;
      hipLz = 0.2; hipRz = -0.2;
    } else if (state === "dash") {
      torsoX = -0.3;
      hipLx = -0.5; hipRx = 0.4;
      kneeLx = 0.6; kneeRx = 0.7;
      shLx = 0.3; shRx = 0.3;
      shLz = 0.5; shRz = -0.5;
      hipsY = 0.98;
    } else if (state === "ko") {
      const settle = Math.min(1, t / 0.65);
      modelRotX = (-Math.PI / 2 + 0.12) * settle;
      modelRotZ = this.koSide * 0.14 * settle;
      modelY = 0.1 * settle;
      shLx = -0.2; shLz = 0.9;
      shRx = -0.2; shRz = -0.9;
      elLx = -0.3; elRx = -0.3;
      hipLx = -0.05; hipRx = 0.2;
      kneeLx = 0.3; kneeRx = 0.15;
      hipsY = 0.4;
      headX = -0.2; headY = 0.3;
    } else if (state === "win") {
      const bounce = Math.abs(Math.sin(t * 4.2));
      this.winTimer += dt;
      shLx = -0.1; shRx = -0.1;
      shLz = 2.5 + Math.sin(t * 5) * 0.15;
      shRz = -2.5 - Math.sin(t * 5 + 1) * 0.15;
      elLx = -0.25; elRx = -0.25;
      hipsY = 1.02 + bounce * 0.06;
      torsoX = 0.05; torsoY = Math.sin(t * 5) * 0.1;
      headX = -0.25;
      modelY = bounce * 0.12;
      hipLz = 0.1; hipRz = -0.1;
    }

    this.setJoint(this.armL, shLx, shLy, shLz, blend);
    this.setJoint(this.armR, shRx, shRy, shRz, blend);
    this.setJoint(this.elbowL, elLx, 0, elLz, blend);
    this.setJoint(this.elbowR, elRx, 0, elRz, blend);
    this.setJoint(this.legL, hipLx, 0, hipLz, blend);
    this.setJoint(this.legR, hipRx, 0, hipRz, blend);
    this.setJoint(this.kneeL, kneeLx, 0, 0, blend);
    this.setJoint(this.kneeR, kneeRx, 0, 0, blend);

    this.torso.rotation.x += (torsoX - this.torso.rotation.x) * blend;
    this.torso.rotation.y += (torsoY - this.torso.rotation.y) * blend;
    this.torso.rotation.z += (torsoZ - this.torso.rotation.z) * blend;
    this.head.rotation.x += (headX - this.head.rotation.x) * blend;
    this.head.rotation.y += (headY - this.head.rotation.y) * blend;
    this.head.rotation.z += (headZ - this.head.rotation.z) * blend;
    this.hips.position.y += (hipsY - this.hips.position.y) * blend;
    this.model.position.y += (modelY - this.model.position.y) * blend;
    this.model.rotation.x += (modelRotX - this.model.rotation.x) * (state === "ko" ? 1 - Math.exp(-10 * dt) : blend);
    this.model.rotation.z += (modelRotZ - this.model.rotation.z) * blend;
  }

  dispose() {
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else if (obj.material !== outlineMat) obj.material.dispose();
      }
    });
  }
}

export function createFighter(def: Fighter): FighterRig {
  return new FighterRig(def);
}
