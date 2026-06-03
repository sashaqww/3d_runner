import * as THREE from "three";
import { fitToHeight } from "../core/AssetLoader.js";
import { LANES_X, START_LANE, PLAYER, ANIM, JETPACK, COLORS } from "../config.js";

export class Player {
  constructor(scene, assets) {
    this.group = new THREE.Group();
    scene.add(this.group);

    this.pivot = new THREE.Group();
    this.group.add(this.pivot);

    const gltf = assets.getGLTF("robot");
    const model = gltf.scene;
    model.traverse((node) => {
      if (node.isMesh) node.castShadow = true;
    });
    const { holder } = fitToHeight(model, PLAYER.targetHeight);
    holder.rotation.y = Math.PI;
    this.pivot.add(holder);

    this.mixer = new THREE.AnimationMixer(model);
    this.clips = {};
    for (const clip of gltf.animations) this.clips[clip.name] = clip;
    this.actions = {};
    this.current = null;

    this.lane = START_LANE;
    this.vy = 0;
    this.airborne = false;
    this.flying = false;
    this.groundY = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.slideBlend = 0;
    this._flame = 0;

    this._center = new THREE.Vector3();
    this._half = new THREE.Vector3();

    this._buildGear();
    this.reset();
  }

  _buildGear() {
    this.jetpack = new THREE.Group();
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.4, metalness: 0.6 });
    const tankGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.72, 12);
    for (const x of [-0.26, 0.26]) {
      const tank = new THREE.Mesh(tankGeo, tankMat);
      tank.position.set(x, 1.02, 0.34);
      tank.castShadow = true;
      this.jetpack.add(tank);
    }
    this.flameMat = new THREE.MeshBasicMaterial({ color: COLORS.jetpack, transparent: true, opacity: 0.9, toneMapped: false });
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 10), this.flameMat);
    this.flame.rotation.x = Math.PI;
    this.flame.position.set(0, 0.5, 0.34);
    this.jetpack.add(this.flame);
    this.jetpack.visible = false;
    this.group.add(this.jetpack);

    const boardMat = new THREE.MeshStandardMaterial({
      color: COLORS.hover,
      emissive: COLORS.hover,
      emissiveIntensity: 0.4,
      roughness: 0.4,
      metalness: 0.3,
    });
    this.board = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 1.5), boardMat);
    this.board.position.y = 0.07;
    this.board.castShadow = true;
    this.board.visible = false;
    this.group.add(this.board);
  }

  setFlying(on) {
    if (on) {
      this.flying = true;
      this.sliding = false;
      this.slideTimer = 0;
      this.jetpack.visible = true;
      this.setRunning();
    } else if (this.flying) {
      this.flying = false;
      this.jetpack.visible = false;
      this.airborne = true;
      this.vy = 0;
    }
  }

  setBoard(on) {
    this.board.visible = on;
  }

  _action(name) {
    if (!this.actions[name]) {
      const clip = this.clips[name] || this.clips.Idle;
      this.actions[name] = this.mixer.clipAction(clip);
    }
    return this.actions[name];
  }

  play(name, { once = false, fade = 0.15 } = {}) {
    const action = this._action(name);
    if (this.current === action) return;
    action.reset();
    action.enabled = true;
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1);
    action.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    action.clampWhenFinished = once;
    action.fadeIn(fade);
    if (this.current) this.current.fadeOut(fade);
    action.play();
    this.current = action;
  }

  setRunning() {
    this.play(ANIM.run);
  }

  setIdle() {
    this.play(ANIM.idle);
  }

  reset() {
    this.lane = START_LANE;
    this.group.position.set(LANES_X[this.lane], 0, 0);
    this.vy = 0;
    this.airborne = false;
    this.groundY = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.slideBlend = 0;
    this.flying = false;
    this.jetpack.visible = false;
    this.board.visible = false;
    this.pivot.rotation.x = 0;
    this.pivot.position.y = 0;
    this.current = null;
    this.mixer.stopAllAction();
    this.setIdle();
  }

  moveLeft() {
    this.lane = Math.max(0, this.lane - 1);
  }

  moveRight() {
    this.lane = Math.min(LANES_X.length - 1, this.lane + 1);
  }

  jump() {
    if (this.airborne || this.flying) return;
    if (this.sliding) this._endSlide();
    this.airborne = true;
    this.vy = PLAYER.jumpVelocity;
    this.groundY = 0;
    this.play(ANIM.jump, { once: true, fade: 0.08 });
  }

  slide() {
    if (this.sliding || this.airborne || this.flying) return;
    this.sliding = true;
    this.slideTimer = PLAYER.slideDuration;
    this.play(ANIM.slide, { once: true, fade: 0.08 });
  }

  _endSlide() {
    this.sliding = false;
    this.slideTimer = 0;
    if (!this.airborne) this.setRunning();
  }

  landOn(topY) {
    this.airborne = false;
    this.vy = 0;
    this.groundY = topY;
    this.group.position.y = topY;
    if (!this.sliding) this.setRunning();
  }

  standOn(topY) {
    this.groundY = topY;
    if (!this.airborne) this.group.position.y = topY;
  }

  leaveSupport() {
    this.groundY = 0;
    if (!this.airborne) {
      this.airborne = true;
      this.vy = 0;
    }
  }

  update(dt) {
    const targetX = LANES_X[this.lane];
    const t = Math.min(1, PLAYER.laneLerp * dt);
    this.group.position.x += (targetX - this.group.position.x) * t;

    if (this.flying) {
      this.group.position.y += (JETPACK.flyHeight - this.group.position.y) * Math.min(1, JETPACK.riseLerp * dt);
      this.vy = 0;
      this.airborne = false;
      this.groundY = 0;
      this._flame += dt;
      this.flame.scale.set(1, 0.8 + Math.sin(this._flame * 32) * 0.3, 1);
    } else if (this.airborne) {
      this.vy -= PLAYER.gravity * dt;
      this.group.position.y += this.vy * dt;
      if (this.group.position.y <= this.groundY) {
        this.group.position.y = this.groundY;
        this.vy = 0;
        this.airborne = false;
        if (!this.sliding) this.setRunning();
      }
    } else {
      this.group.position.y = this.groundY;
    }

    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this._endSlide();
    }

    const target = this.sliding ? 1 : 0;
    this.slideBlend += (target - this.slideBlend) * Math.min(1, 14 * dt);
    this.pivot.rotation.x = -0.95 * this.slideBlend;
    this.pivot.position.y = -0.15 * this.slideBlend;

    this.mixer.update(dt);
  }

  getCollider() {
    const halfY = this.sliding ? PLAYER.slideHalfHeight : PLAYER.standHalfHeight;
    this._half.set(PLAYER.halfWidth, halfY, PLAYER.halfDepth);
    this._center.set(
      this.group.position.x,
      this.group.position.y + halfY,
      this.group.position.z
    );
    return { center: this._center, half: this._half };
  }

  get feetY() {
    return this.group.position.y;
  }
}
