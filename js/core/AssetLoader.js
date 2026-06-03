import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export class AssetLoader {
  constructor() {
    this.loader = new GLTFLoader();
    this.gltfs = new Map();
  }

  async loadAll(manifest, onProgress) {
    const entries = Object.entries(manifest);
    let done = 0;
    await Promise.all(
      entries.map(async ([key, url]) => {
        const gltf = await this.loader.loadAsync(url);
        this.gltfs.set(key, gltf);
        done += 1;
        if (onProgress) onProgress(done / entries.length);
      })
    );
  }

  getGLTF(key) {
    const gltf = this.gltfs.get(key);
    if (!gltf) throw new Error(`Asset "${key}" was not loaded`);
    return gltf;
  }

  instance(key) {
    const model = this.getGLTF(key).scene.clone(true);
    model.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = false;
      }
    });
    return model;
  }
}

export function fitToHeight(object, targetHeight, { groundAlign = true } = {}) {
  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = targetHeight / (size.y || 1);
  const holder = new THREE.Group();
  object.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
  object.scale.setScalar(scale);
  holder.add(object);

  if (groundAlign) {
    holder.position.y = (size.y * scale) / 2;
  }
  return { holder, scaledSize: size.multiplyScalar(scale) };
}

export function fitToWidth(object, targetWidth, { stretchToHeight = null, groundAlign = true } = {}) {
  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scaleXZ = targetWidth / (size.x || 1);
  const scaleY = stretchToHeight ? stretchToHeight / (size.y || 1) : scaleXZ;

  const holder = new THREE.Group();
  object.scale.set(scaleXZ, scaleY, scaleXZ);
  object.position.set(-center.x * scaleXZ, -center.y * scaleY, -center.z * scaleXZ);
  holder.add(object);

  const scaledSize = new THREE.Vector3(size.x * scaleXZ, size.y * scaleY, size.z * scaleXZ);
  if (groundAlign) holder.position.y = scaledSize.y / 2;
  return { holder, scaledSize };
}

export function measure(object) {
  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  box.getSize(size);
  return size;
}
