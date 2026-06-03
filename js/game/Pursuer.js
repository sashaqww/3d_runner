import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { fitToHeight } from "../core/AssetLoader.js";
import { PLAYER, ANIM, PURSUER, COLORS } from "../config.js";

export class Pursuer {
  constructor(scene, assets) {
    this.group = new THREE.Group();
    scene.add(this.group);

    const gltf = assets.getGLTF("robot");
    const model = cloneSkinned(gltf.scene);
    model.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.material = node.material.clone();
      if (node.material.color) node.material.color.lerp(new THREE.Color(COLORS.inspector), 0.7);
      if (node.material.emissive) node.material.emissive.setHex(0x320000);
    });
    const { holder } = fitToHeight(model, PLAYER.targetHeight * PURSUER.heightScale);
    holder.rotation.y = Math.PI;
    this.group.add(holder);

    this.mixer = new THREE.AnimationMixer(model);
    const run = gltf.animations.find((c) => c.name === ANIM.run) || gltf.animations[0];
    if (run) this.mixer.clipAction(run).play();

    this._bob = 0;
    this.reset();
  }

  reset() {
    this.targetZ = PURSUER.safeZ;
    this.group.position.set(0, 0, PURSUER.safeZ);
  }

  lunge() {
    this.targetZ = PURSUER.closeZ;
  }

  recede() {
    this.targetZ = PURSUER.safeZ;
  }

  grab() {
    this.targetZ = PURSUER.grabZ;
    this.group.position.z = PURSUER.grabZ;
  }

  update(dt, playerX) {
    this.group.position.z += (this.targetZ - this.group.position.z) * Math.min(1, PURSUER.lerp * dt);
    const targetX = playerX + PURSUER.sideOffset;
    this.group.position.x += (targetX - this.group.position.x) * Math.min(1, 7 * dt);
    this._bob += dt;
    this.group.position.y = Math.abs(Math.sin(this._bob * 12)) * 0.1;
    this.mixer.update(dt);
  }
}
