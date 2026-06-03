import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { COLORS, TRACK, SUN } from "../config.js";

export class SceneManager {
  constructor(container) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COLORS.sky);
    this.scene.fog = new THREE.Fog(COLORS.fog, 80, 190);

    this.camera = new THREE.PerspectiveCamera(60, this._aspect(), 0.1, 600000);
    this.camera.position.set(0, 5.2, 8.5);
    this.camera.lookAt(0, 1.4, -10);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.72;
    container.appendChild(this.renderer.domElement);

    this.sunDirection = new THREE.Vector3();
    this._computeSun();
    this._addSky();
    this._addLights();
    this._addClouds();

    this._onResize = this._onResize.bind(this);
    window.addEventListener("resize", this._onResize);
  }

  _computeSun() {
    const phi = THREE.MathUtils.degToRad(90 - SUN.elevation);
    const theta = THREE.MathUtils.degToRad(SUN.azimuth);
    this.sunDirection.setFromSphericalCoords(1, phi, theta);
  }

  _addSky() {
    const sky = new Sky();
    sky.scale.setScalar(450000);
    const u = sky.material.uniforms;
    u.turbidity.value = 4;
    u.rayleigh.value = 2.2;
    u.mieCoefficient.value = 0.005;
    u.mieDirectionalG.value = 0.8;
    u.sunPosition.value.copy(this.sunDirection);
    this.scene.add(sky);
  }

  _addLights() {
    const hemi = new THREE.HemisphereLight(0xcfe8ff, COLORS.grass, 1.05);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4dd, 2.5);
    sun.position.copy(this.sunDirection).multiplyScalar(60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const span = TRACK.floorWidth;
    sun.shadow.camera.left = -span;
    sun.shadow.camera.right = span;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -34;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0005;
    this.sun = sun;
    this.scene.add(sun);
    this.scene.add(sun.target);

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  }

  _addClouds() {
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false });
    const group = new THREE.Group();
    const puff = new THREE.SphereGeometry(1, 12, 8);
    for (let i = 0; i < 18; i += 1) {
      const cloud = new THREE.Group();
      const blobs = 4 + Math.floor(Math.random() * 4);
      for (let b = 0; b < blobs; b += 1) {
        const m = new THREE.Mesh(puff, cloudMat);
        m.position.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 6);
        m.scale.set(3 + Math.random() * 4, 2 + Math.random() * 1.5, 3 + Math.random() * 3);
        cloud.add(m);
      }
      cloud.position.set(
        (Math.random() - 0.5) * 300,
        55 + Math.random() * 40,
        -50 - Math.random() * 340
      );
      group.add(cloud);
    }
    this.scene.add(group);
  }

  _aspect() {
    return window.innerWidth / window.innerHeight;
  }

  _onResize() {
    this.camera.aspect = this._aspect();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
