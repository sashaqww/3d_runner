export const LANE_WIDTH = 2.3;
export const LANES_X = [-LANE_WIDTH, 0, LANE_WIDTH];
export const START_LANE = 1;

export const PLAYER = {
  targetHeight: 1.85,
  laneLerp: 12,
  jumpVelocity: 11.2,
  gravity: 28,
  slideDuration: 0.62,
  halfWidth: 0.42,
  standHalfHeight: 0.9,
  slideHalfHeight: 0.45,
  halfDepth: 0.42,
  landTolerance: 0.35,
};

export const SPEED = {
  base: 16,
  max: 34,
  ramp: 0.0016,
  boostMultiplier: 1.5,
};

export const TRACK = {
  segmentLength: 24,
  segmentCount: 8,
  floorWidth: 11,
  recycleAhead: 30,
};

export const SPAWN = {
  far: -150,
  recycleBehind: 16,
  gap: 12,
  startClear: 6,
  prefillNear: -28,
  coinSpacing: 2.2,
  coinRun: 5,
};

export const TRAIN = {
  carWidth: 1.7,
  carGap: 0.5,
  tallHeight: 3.6,
  rampLen: 4.2,
  oncomingSpeed: 14,
  warnZ: -95,
  spawnChance: 0.55,
  minGapZ: 40,
};

export const POWERUP = {
  magnetDuration: 7,
  boostDuration: 5,
  jetpackDuration: 6,
  hoverDuration: 22,
  magnetRadius: 7,
  chance: 0.16,
};

export const JETPACK = {
  flyHeight: 6,
  riseLerp: 4,
  coinSpacing: 3,
};

export const PURSUER = {
  safeZ: 12,
  closeZ: 1.0,
  grabZ: 0.4,
  sideOffset: 1.75,
  heightScale: 0.78,
  recoverTime: 4.5,
  lerp: 2.4,
  stumbleTime: 1.0,
  stumbleFactor: 0.5,
  graceTime: 0.85,
};

export const ANIM = {
  run: "Running",
  jump: "Jump",
  slide: "Sitting",
  idle: "Idle",
};

export const COLORS = {
  fog: 0xcfe6f5,
  sky: 0x88c2ec,
  ground: 0x4a4f5a,
  grass: 0x6cb24f,
  grassDark: 0x4f9a3c,
  laneLine: 0xf2f4f8,
  railBed: 0x5b5048,
  sleeper: 0x4a3a2c,
  rail: 0x9aa0a6,
  coin: 0xffd34e,
  magnet: 0xff5d73,
  boost: 0x4ec0ff,
  jetpack: 0xff8a3d,
  hover: 0x9b6bff,
  inspector: 0xd23c4a,
};

export const SUN = {
  elevation: 46,
  azimuth: 148,
};

export const MANIFEST = {
  robot: "assets/models/character/robot.glb",
  sedan: "assets/models/cars/sedan.glb",
  taxi: "assets/models/cars/taxi.glb",
  truck: "assets/models/cars/truck.glb",
  police: "assets/models/cars/police.glb",
  ambulance: "assets/models/cars/ambulance.glb",
  van: "assets/models/cars/van.glb",
  box: "assets/models/cars/box.glb",
  cone: "assets/models/cars/cone.glb",
  buildingA: "assets/models/city/building-small-a.glb",
  buildingB: "assets/models/city/building-small-b.glb",
  buildingC: "assets/models/city/building-small-c.glb",
  garage: "assets/models/city/building-garage.glb",
  trees: "assets/models/city/grass-trees.glb",
  lightpost: "assets/models/city/road-straight-lightposts.glb",
  trainCarLow: "assets/models/trains/train-electric-subway-a.glb",
  trainCarMid: "assets/models/trains/train-electric-bullet-a.glb",
  trainCarTall: "assets/models/trains/train-locomotive-a.glb",
};

export const JUMP_CARS = ["sedan", "taxi", "police", "van"];
export const TALL_VEHICLES = ["truck", "ambulance"];
export const LOW_OBSTACLES = ["box", "cone"];
export const BUILDINGS = ["buildingA", "buildingB", "buildingC", "garage"];

export const RIDEABLE_TRAINS = ["trainLow1", "trainLow2", "trainLow3"];
export const TALL_TRAINS = ["trainTall"];
export const MOVING_TRAINS = ["trainMoving"];
