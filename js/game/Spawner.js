import * as THREE from "three";
import { fitToHeight, fitToWidth } from "../core/AssetLoader.js";
import {
  LANES_X,
  SPAWN,
  TRAIN,
  POWERUP,
  COLORS,
  JUMP_CARS,
  TALL_VEHICLES,
  LOW_OBSTACLES,
  RIDEABLE_TRAINS,
  TALL_TRAINS,
  MOVING_TRAINS,
} from "../config.js";

const POWERUP_TYPES = ["magnet", "boost", "jetpack", "hover"];

const TRAIN_SPECS = {
  trainLow1: { manifest: "trainCarLow", cars: 1, mode: "platform", ramp: true },
  trainLow2: { manifest: "trainCarLow", cars: 2, mode: "platform", ramp: true },
  trainLow3: { manifest: "trainCarLow", cars: 3, mode: "platform", ramp: true },
  trainTall: { manifest: "trainCarTall", cars: 1, mode: "aabb", tall: true },
  trainMoving: { manifest: "trainCarMid", cars: 1, mode: "aabb", moving: true },
};

const SMASH_GRAVITY = 20;

export class Spawner {
  constructor(scene, assets) {
    this.assets = assets;
    this.root = new THREE.Group();
    scene.add(this.root);

    this.entities = [];
    this.pools = new Map();
    this.sinceSpawn = 0;
    this.sinceTrain = 0;
    this.laneBlockRows = [0, 0, 0];

    this._coinMat = new THREE.MeshStandardMaterial({
      color: COLORS.coin,
      metalness: 0.4,
      roughness: 0.3,
      emissive: COLORS.coin,
      emissiveIntensity: 0.25,
    });
    this._barrierMat = new THREE.MeshStandardMaterial({ color: 0xd23c4a, roughness: 0.7 });
    this._postMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.7 });
    this._rampMat = new THREE.MeshStandardMaterial({ color: 0xc7912f, roughness: 0.8, metalness: 0.1 });
    this._coinGeo = new THREE.TorusGeometry(0.46, 0.17, 12, 22);
  }

  _create(key) {
    if (TRAIN_SPECS[key]) return this._createTrain(key);
    if (JUMP_CARS.includes(key)) return this._createCar(key);
    if (TALL_VEHICLES.includes(key)) return this._createTall(key);
    if (LOW_OBSTACLES.includes(key)) return this._createLow(key);
    if (key === "barrier") return this._createBarrier();
    if (key === "coin") return this._createCoin();
    return this._createPowerup(key);
  }

  _createRamp(width, length, height) {
    const W = width / 2;
    const v = [
      [-W, 0, 0], [W, 0, 0], [-W, 0, -length], [W, 0, -length],
      [-W, height, -length], [W, height, -length],
    ];
    const tri = (a, b, c) => [...v[a], ...v[b], ...v[c]];
    const pos = [
      ...tri(0, 1, 5), ...tri(0, 5, 4),
      ...tri(0, 4, 2),
      ...tri(1, 3, 5),
      ...tri(2, 5, 3), ...tri(2, 4, 5),
      ...tri(0, 2, 3), ...tri(0, 3, 1),
    ];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, this._rampMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  _createTrain(key) {
    const spec = TRAIN_SPECS[key];
    const stretch = spec.tall ? TRAIN.tallHeight : null;
    const group = new THREE.Group();
    this.root.add(group);

    let carLen = 0;
    let topY = 0;
    let carHalfX = 0;
    const holders = [];
    for (let i = 0; i < spec.cars; i += 1) {
      const { holder, scaledSize } = fitToWidth(
        this.assets.instance(spec.manifest),
        TRAIN.carWidth,
        { stretchToHeight: stretch }
      );
      holder.rotation.y = Math.PI;
      holder.traverse((node) => {
        if (node.isMesh) node.castShadow = true;
      });
      group.add(holder);
      holders.push(holder);
      carLen = scaledSize.z;
      topY = scaledSize.y;
      carHalfX = scaledSize.x / 2;
    }

    const bodyLen = spec.cars * carLen + (spec.cars - 1) * TRAIN.carGap;
    const rampLen = spec.ramp ? TRAIN.rampLen : 0;
    const totalLen = bodyLen + rampLen;
    const halfZ = totalLen / 2;

    for (let i = 0; i < holders.length; i += 1) {
      holders[i].position.z = -halfZ + carLen / 2 + i * (carLen + TRAIN.carGap);
    }

    if (spec.ramp) {
      const ramp = this._createRamp(TRAIN.carWidth, rampLen, topY);
      ramp.position.z = halfZ;
      group.add(ramp);
    }

    const solid = spec.mode === "aabb";
    return {
      key,
      kind: "train",
      mode: spec.mode,
      object: group,
      baseY: 0,
      topY,
      yCenter: topY / 2,
      half: new THREE.Vector3(carHalfX, solid ? topY / 2 : 0.5, halfZ),
      baseRotY: 0,
      smashable: false,
      isMoving: !!spec.moving,
      trainVz: spec.moving ? TRAIN.oncomingSpeed : 0,
      tall: !!spec.tall,
      hasRamp: !!spec.ramp,
      rampLen,
      rampTopY: topY,
      warned: false,
    };
  }

  _createCar(key) {
    const { holder, scaledSize } = fitToHeight(this.assets.instance(key), 1.9);
    holder.rotation.y = Math.PI;
    this.root.add(holder);
    return {
      key,
      kind: "obstacle",
      mode: "platform",
      object: holder,
      baseY: holder.position.y,
      topY: scaledSize.y,
      half: new THREE.Vector3(scaledSize.x / 2, 0, scaledSize.z / 2),
      baseRotY: Math.PI,
    };
  }

  _createTall(key) {
    const { holder, scaledSize } = fitToHeight(this.assets.instance(key), 3.2);
    holder.rotation.y = Math.PI;
    this.root.add(holder);
    return {
      key,
      kind: "obstacle",
      mode: "aabb",
      object: holder,
      baseY: holder.position.y,
      yCenter: scaledSize.y / 2,
      half: new THREE.Vector3(scaledSize.x / 2, scaledSize.y / 2, scaledSize.z / 2),
      baseRotY: Math.PI,
    };
  }

  _createLow(key) {
    const { holder, scaledSize } = fitToHeight(this.assets.instance(key), 1.0);
    this.root.add(holder);
    return {
      key,
      kind: "obstacle",
      mode: "platform",
      object: holder,
      baseY: holder.position.y,
      topY: scaledSize.y,
      half: new THREE.Vector3(scaledSize.x / 2, 0, scaledSize.z / 2),
      baseRotY: 0,
    };
  }

  _createBarrier() {
    const group = new THREE.Group();
    for (const x of [-0.9, 0.9]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.55, 0.16), this._postMat);
      post.position.set(x, 1.275, 0);
      post.castShadow = true;
      group.add(post);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.5, 0.3), this._barrierMat);
    bar.position.set(0, 2.1, 0);
    bar.castShadow = true;
    group.add(bar);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 0.06), this._postMat);
    sign.position.set(0, 1.55, 0.05);
    group.add(sign);
    this.root.add(group);
    return {
      key: "barrier",
      kind: "obstacle",
      mode: "aabb",
      object: group,
      baseY: 0,
      yCenter: 1.85,
      half: new THREE.Vector3(0.95, 0.72, 0.35),
      baseRotY: 0,
    };
  }

  _createCoin() {
    const mesh = new THREE.Mesh(this._coinGeo, this._coinMat);
    mesh.castShadow = true;
    this.root.add(mesh);
    return { key: "coin", kind: "coin", mode: "collect", object: mesh, radius: 0.85, baseY: 1.2, rotates: true };
  }

  _createPowerup(key) {
    const color = COLORS[key] || COLORS.boost;
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.3,
    });
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 0), mat);
    mesh.castShadow = true;
    this.root.add(mesh);
    return {
      key,
      kind: "powerup",
      otype: key,
      mode: "collect",
      object: mesh,
      radius: 1.0,
      baseY: 1.3,
      rotates: true,
    };
  }

  _acquire(key) {
    const pool = this.pools.get(key);
    const rec = pool && pool.length ? pool.pop() : this._create(key);
    rec.object.visible = true;
    rec.object.scale.setScalar(1);
    rec.object.rotation.set(0, rec.baseRotY || 0, 0);
    rec.smashed = false;
    rec.smashVy = 0;
    rec.needsHeight = false;
    rec.warned = false;
    return rec;
  }

  _release(rec) {
    rec.object.visible = false;
    const pool = this.pools.get(rec.key) || [];
    pool.push(rec);
    this.pools.set(rec.key, pool);
  }

  _place(key, lane, z) {
    const rec = this._acquire(key);
    rec.lane = lane;
    rec.object.position.x = LANES_X[lane];
    rec.object.position.z = z;
    rec.object.position.y = rec.baseY;
    this.entities.push(rec);
    return rec;
  }

  _placeCoinAt(lane, z, y) {
    const rec = this._acquire("coin");
    rec.lane = lane;
    rec.object.position.set(LANES_X[lane], y, z);
    rec.needsHeight = y > 1.7;
    this.entities.push(rec);
    return rec;
  }

  _placeTrain(key, lane) {
    const rec = this._acquire(key);
    rec.lane = lane;
    rec.object.position.set(LANES_X[lane], 0, SPAWN.far - rec.half.z);
    this.entities.push(rec);
    return rec;
  }

  _emitTrain() {
    const lane = Math.floor(Math.random() * LANES_X.length);
    const roll = Math.random();
    let key;
    if (roll < 0.52) key = RIDEABLE_TRAINS[Math.floor(Math.random() * RIDEABLE_TRAINS.length)];
    else if (roll < 0.8) key = TALL_TRAINS[Math.floor(Math.random() * TALL_TRAINS.length)];
    else key = MOVING_TRAINS[Math.floor(Math.random() * MOVING_TRAINS.length)];

    const rec = this._placeTrain(key, lane);
    const rows = Math.ceil(rec.half.z * 2 / SPAWN.gap) + 1;
    this.laneBlockRows[lane] = Math.max(this.laneBlockRows[lane], rows);
    if (rec.hasRamp) this._dressRideable(rec, lane);
  }

  _dressRideable(rec, lane) {
    const frontZ = rec.object.position.z + rec.half.z;
    const rampBackZ = frontZ - rec.rampLen;
    const arc = 5;
    for (let k = 0; k < arc; k += 1) {
      const t = k / (arc - 1);
      this._placeCoinAt(lane, frontZ - t * rec.rampLen, 0.7 + t * rec.topY);
    }
    const roofY = rec.topY + 0.7;
    const tailZ = rec.object.position.z - rec.half.z + 0.5;
    for (let z = rampBackZ - 0.5; z > tailZ; z -= SPAWN.coinSpacing) {
      this._placeCoinAt(lane, z, roofY);
    }
  }

  _chooseObstacle() {
    const t = Math.random();
    if (t < 0.3) return JUMP_CARS[Math.floor(Math.random() * JUMP_CARS.length)];
    if (t < 0.5) return LOW_OBSTACLES[Math.floor(Math.random() * LOW_OBSTACLES.length)];
    if (t < 0.72) return "barrier";
    return TALL_VEHICLES[Math.floor(Math.random() * TALL_VEHICLES.length)];
  }

  _spawnRow(z) {
    const lanes = [0, 1, 2].filter((l) => this.laneBlockRows[l] <= 0);
    for (let l = 0; l < 3; l += 1) {
      if (this.laneBlockRows[l] > 0) this.laneBlockRows[l] -= 1;
    }
    if (lanes.length === 0) return;

    for (let i = lanes.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    const r = Math.random();
    let numBlocked;
    if (lanes.length === 1) numBlocked = 0;
    else if (lanes.length === 2) numBlocked = r < 0.4 ? 0 : 1;
    else numBlocked = r < 0.08 ? 0 : r < 0.62 ? 1 : 2;
    const blocked = lanes.slice(0, numBlocked);
    const free = lanes.slice(numBlocked);

    for (const lane of blocked) this._place(this._chooseObstacle(), lane, z);

    let coinLanes = free;
    if (free.length && Math.random() < POWERUP.chance) {
      const lane = free[Math.floor(Math.random() * free.length)];
      this._place(POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)], lane, z);
      coinLanes = free.filter((l) => l !== lane);
    }

    if (coinLanes.length && Math.random() < 0.8) {
      const lane = coinLanes[Math.floor(Math.random() * coinLanes.length)];
      for (let k = 0; k < SPAWN.coinRun; k += 1) {
        this._place("coin", lane, z - k * SPAWN.coinSpacing);
      }
    }
  }

  prefill() {
    for (let z = SPAWN.prefillNear; z >= SPAWN.far; z -= SPAWN.gap) this._spawnRow(z);
    this.sinceSpawn = 0;
    this.sinceTrain = 0;
  }

  smash(rec) {
    rec.smashed = true;
    rec.smashVy = 6 + Math.random() * 3;
    rec.smashVx = (Math.random() - 0.5) * 6;
    rec.spin = (Math.random() - 0.5) * 12;
  }

  update(deltaZ, dt, canSpawn) {
    for (let i = this.entities.length - 1; i >= 0; i -= 1) {
      const rec = this.entities[i];
      const obj = rec.object;

      if (rec.smashed) {
        rec.smashVy -= SMASH_GRAVITY * dt;
        obj.position.y += rec.smashVy * dt;
        obj.position.x += rec.smashVx * dt;
        obj.position.z += deltaZ;
        obj.rotation.x += rec.spin * dt;
        obj.rotation.z += rec.spin * 0.6 * dt;
        obj.scale.multiplyScalar(Math.max(0, 1 - 3 * dt));
        if (obj.scale.x < 0.15 || obj.position.z > SPAWN.recycleBehind) {
          this._release(rec);
          this.entities.splice(i, 1);
        }
        continue;
      }

      obj.position.z += deltaZ;
      if (rec.isMoving) obj.position.z += rec.trainVz * dt;
      if (rec.rotates) obj.rotation.y += deltaZ * 0.5 + 0.05;

      const tail = rec.kind === "train" ? obj.position.z - rec.half.z : obj.position.z;
      if (tail > SPAWN.recycleBehind) {
        this._release(rec);
        this.entities.splice(i, 1);
      }
    }

    if (canSpawn) {
      this.sinceTrain += deltaZ;
      if (this.sinceTrain >= TRAIN.minGapZ) {
        this.sinceTrain -= TRAIN.minGapZ;
        if (Math.random() < TRAIN.spawnChance) this._emitTrain();
      }

      this.sinceSpawn += deltaZ;
      if (this.sinceSpawn >= SPAWN.gap) {
        this.sinceSpawn -= SPAWN.gap;
        this._spawnRow(SPAWN.far);
      }
    }
  }

  remove(rec) {
    const idx = this.entities.indexOf(rec);
    if (idx !== -1) {
      this._release(rec);
      this.entities.splice(idx, 1);
    }
  }

  reset() {
    for (const rec of this.entities) this._release(rec);
    this.entities.length = 0;
    this.sinceSpawn = 0;
    this.sinceTrain = 0;
    this.laneBlockRows = [0, 0, 0];
  }
}
