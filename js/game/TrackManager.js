import * as THREE from "three";
import { fitToHeight } from "../core/AssetLoader.js";
import { TRACK, LANES_X, COLORS, BUILDINGS } from "../config.js";

const SLEEPER_SPACING = 1.25;
const RAIL_GAUGE = 1.0;

export class TrackManager {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.segments = [];
    this.totalLength = TRACK.segmentCount * TRACK.segmentLength;

    this._floorGeo = new THREE.PlaneGeometry(TRACK.floorWidth, TRACK.segmentLength);
    this._floorMat = new THREE.MeshStandardMaterial({
      color: COLORS.railBed,
      roughness: 1,
      metalness: 0,
    });

    this._sleeperGeo = new THREE.BoxGeometry(TRACK.floorWidth - 1.5, 0.16, 0.5);
    this._sleeperMat = new THREE.MeshStandardMaterial({
      color: COLORS.sleeper,
      roughness: 1,
    });
    this._railGeo = new THREE.BoxGeometry(0.14, 0.16, TRACK.segmentLength);
    this._railMat = new THREE.MeshStandardMaterial({
      color: COLORS.rail,
      roughness: 0.35,
      metalness: 0.7,
    });

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 900),
      new THREE.MeshStandardMaterial({ color: COLORS.grass, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.06, -250);
    ground.receiveShadow = true;
    scene.add(ground);

    this._addHills(scene);

    for (let i = 0; i < TRACK.segmentCount; i += 1) {
      const seg = this._buildSegment();
      seg.position.z = -i * TRACK.segmentLength;
      this.segments.push(seg);
      scene.add(seg);
    }
  }

  _addHills(scene) {
    const geo = new THREE.SphereGeometry(1, 14, 10);
    const mat = new THREE.MeshStandardMaterial({ color: COLORS.grassDark, roughness: 1 });
    const innerEdge = TRACK.floorWidth / 2 + 12;
    for (let i = 0; i < 14; i += 1) {
      const hill = new THREE.Mesh(geo, mat);
      const side = i % 2 === 0 ? -1 : 1;
      const rx = 14 + Math.random() * 22;
      const rz = 14 + Math.random() * 22;
      hill.scale.set(rx, 5 + Math.random() * 8, rz);
      hill.position.set(
        side * (innerEdge + rx + Math.random() * 40),
        -2 - Math.random() * 4,
        -40 - Math.random() * 360
      );
      hill.receiveShadow = true;
      scene.add(hill);
    }
  }

  _buildSegment() {
    const group = new THREE.Group();

    const floor = new THREE.Mesh(this._floorGeo, this._floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const half = TRACK.segmentLength / 2;
    for (let z = -half + SLEEPER_SPACING / 2; z < half; z += SLEEPER_SPACING) {
      const sleeper = new THREE.Mesh(this._sleeperGeo, this._sleeperMat);
      sleeper.position.set(0, 0.05, z);
      sleeper.receiveShadow = true;
      group.add(sleeper);
    }

    for (const laneX of LANES_X) {
      for (const off of [-RAIL_GAUGE / 2, RAIL_GAUGE / 2]) {
        const rail = new THREE.Mesh(this._railGeo, this._railMat);
        rail.position.set(laneX + off, 0.13, 0);
        rail.castShadow = true;
        rail.receiveShadow = true;
        group.add(rail);
      }
    }

    this._decorateSide(group, -1);
    this._decorateSide(group, 1);

    return group;
  }

  _decorateSide(group, side) {
    const edge = TRACK.floorWidth / 2;
    const count = 1 + Math.floor(this._rand() * 2);
    for (let i = 0; i < count; i += 1) {
      const useTrees = this._rand() < 0.55;
      const key = useTrees ? "trees" : BUILDINGS[Math.floor(this._rand() * BUILDINGS.length)];
      const model = this.assets.instance(key);
      const height = useTrees ? 2.4 + this._rand() * 1.2 : 5 + this._rand() * 4;
      const { holder, scaledSize } = fitToHeight(model, height);
      holder.rotation.y = useTrees ? this._rand() * Math.PI * 2 : this._rand() < 0.5 ? 0 : Math.PI;
      const margin = useTrees ? 0.8 : 1.4;
      holder.position.x = side * (edge + margin + scaledSize.x / 2);
      holder.position.z = (this._rand() - 0.5) * TRACK.segmentLength * 0.9;
      holder.traverse((node) => {
        if (node.isMesh) node.castShadow = true;
      });
      group.add(holder);
    }
  }

  _rand() {
    return Math.random();
  }

  advance(deltaZ) {
    for (const seg of this.segments) {
      seg.position.z += deltaZ;
      if (seg.position.z > TRACK.recycleAhead) {
        seg.position.z -= this.totalLength;
      }
    }
  }

  reset() {
    for (let i = 0; i < this.segments.length; i += 1) {
      this.segments[i].position.z = -i * TRACK.segmentLength;
    }
  }
}
