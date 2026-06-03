import * as THREE from "three";
import { Player } from "./Player.js";
import { TrackManager } from "./TrackManager.js";
import { Spawner } from "./Spawner.js";
import { Pursuer } from "./Pursuer.js";
import { aabbOverlap } from "./Collision.js";
import { SPEED, POWERUP, PLAYER, TRAIN, JETPACK, PURSUER } from "../config.js";

const BEST_KEY = "metro-dash-best";

export class Game {
  constructor(sceneManager, assets, hud) {
    this.sceneManager = sceneManager;
    this.camera = sceneManager.camera;
    this.hud = hud;

    this.player = new Player(sceneManager.scene, assets);
    this.track = new TrackManager(sceneManager.scene, assets);
    this.spawner = new Spawner(sceneManager.scene, assets);
    this.pursuer = new Pursuer(sceneManager.scene, assets);

    this.state = "menu";
    this.score = 0;
    this.coins = 0;
    this.distance = 0;
    this.speed = SPEED.base;
    this.magnetTimer = 0;
    this.boostTimer = 0;
    this.jetpackTimer = 0;
    this.hoverTimer = 0;
    this.invulnTimer = 0;
    this.stumbleTimer = 0;
    this.danger = false;
    this.recoverTimer = 0;
    this.jetCoinAccum = 0;
    this.best = Number(localStorage.getItem(BEST_KEY) || 0);

    this.support = null;
    this._entityCenter = new THREE.Vector3();
  }

  start() {
    this.score = 0;
    this.coins = 0;
    this.distance = 0;
    this.speed = SPEED.base;
    this.magnetTimer = 0;
    this.boostTimer = 0;
    this.jetpackTimer = 0;
    this.hoverTimer = 0;
    this.invulnTimer = 0;
    this.stumbleTimer = 0;
    this.danger = false;
    this.recoverTimer = 0;
    this.jetCoinAccum = 0;

    this.support = null;
    this.player.reset();
    this.player.setRunning();
    this.track.reset();
    this.spawner.reset();
    this.spawner.prefill();
    this.pursuer.reset();

    this.hud.hideOverlays();
    this.hud.update(0, 0);
    this.hud.setPowerup(null);
    this.hud.setWarning(-1);
    this.hud.setDanger(false);
    this.state = "playing";
  }

  gameOver() {
    this.state = "over";
    this.support = null;
    this.player.setIdle();
    if (this.score > this.best) {
      this.best = this.score;
      localStorage.setItem(BEST_KEY, String(this.best));
    }
    this.hud.setPowerup(null);
    this.hud.setWarning(-1);
    this.hud.setDanger(false);
    this.hud.showGameOver(this.score, this.coins, this.best);
  }

  handleAction(action) {
    if (this.state === "playing") {
      if (action === "left") this.player.moveLeft();
      else if (action === "right") this.player.moveRight();
      else if (action === "jump") this.player.jump();
      else if (action === "slide") this.player.slide();
    } else if (action === "jump" || action === "confirm" || action === "tap") {
      this.start();
    }
  }

  update(dt) {
    this.player.update(dt);

    if (this.state !== "playing") return;

    this.distance += this.speed * dt;
    this.speed = Math.min(SPEED.max, SPEED.base + this.distance * SPEED.ramp);

    let effSpeed = this.boostTimer > 0 ? this.speed * SPEED.boostMultiplier : this.speed;
    if (this.stumbleTimer > 0) effSpeed *= PURSUER.stumbleFactor;
    const deltaZ = effSpeed * dt;

    this.track.advance(deltaZ);
    this.spawner.update(deltaZ, dt, true);

    this._updatePowerups(dt, deltaZ);
    this._resolve();
    this._updatePursuer(dt);

    this.score = Math.floor(this.distance) + this.coins * 5;
    this.hud.update(this.score, this.coins);
    this._updateWarnings();

    const targetCamX = this.player.group.position.x * 0.32;
    this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(1, 6 * dt);

    const targetCamY = 5.2 + this.player.group.position.y * 0.45;
    this.camera.position.y += (targetCamY - this.camera.position.y) * Math.min(1, 4 * dt);
  }

  _updatePursuer(dt) {
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.danger) {
      this.recoverTimer -= dt;
      if (this.recoverTimer <= 0) {
        this.danger = false;
        this.pursuer.recede();
        this.hud.setDanger(false);
      }
    }
    this.pursuer.update(dt, this.player.group.position.x);
  }

  _updatePowerups(dt, deltaZ) {
    let changed = false;
    if (this.magnetTimer > 0) {
      this.magnetTimer -= dt;
      this._applyMagnet(dt);
      if (this.magnetTimer <= 0) changed = true;
    }
    if (this.boostTimer > 0) {
      this.boostTimer -= dt;
      if (this.boostTimer <= 0) changed = true;
    }
    if (this.jetpackTimer > 0) {
      this.jetpackTimer -= dt;
      this._streamJetCoins(deltaZ);
      if (this.jetpackTimer <= 0) {
        this.player.setFlying(false);
        changed = true;
      }
    }
    if (this.hoverTimer > 0) {
      this.hoverTimer -= dt;
      if (this.hoverTimer <= 0) {
        this.player.setBoard(false);
        changed = true;
      }
    }
    if (changed || this.magnetTimer > 0 || this.boostTimer > 0 || this.jetpackTimer > 0 || this.hoverTimer > 0) {
      this._refreshBanner();
    }
  }

  _streamJetCoins(deltaZ) {
    this.jetCoinAccum += deltaZ;
    while (this.jetCoinAccum >= JETPACK.coinSpacing) {
      this.jetCoinAccum -= JETPACK.coinSpacing;
      this.spawner._placeCoinAt(this.player.lane, -150, JETPACK.flyHeight);
    }
  }

  _refreshBanner() {
    const parts = [];
    if (this.jetpackTimer > 0) parts.push("ДЖЕТПАК");
    if (this.hoverTimer > 0) parts.push("ХОВЕРБОРД");
    if (this.boostTimer > 0) parts.push("УСКОРЕНИЕ");
    if (this.magnetTimer > 0) parts.push("МАГНИТ");
    this.hud.setPowerup(parts.length ? parts.join(" + ") : null);
  }

  _applyMagnet(dt) {
    const px = this.player.group.position.x;
    const pull = Math.min(1, 12 * dt);
    for (const rec of this.spawner.entities) {
      if (rec.kind !== "coin") continue;
      const dx = px - rec.object.position.x;
      const dz = -rec.object.position.z;
      if (dx * dx + dz * dz > POWERUP.magnetRadius * POWERUP.magnetRadius) continue;
      rec.object.position.x += dx * pull;
      rec.object.position.z += dz * pull;
    }
  }

  _resolve() {
    const P = this.player;
    const px = P.group.position.x;
    const pz = P.group.position.z;
    const feet = P.feetY;
    const pHalfX = PLAYER.halfWidth;
    const pHalfZ = PLAYER.halfDepth;
    const pc = P.getCollider();

    if (this.support) {
      const r = this.support;
      const overX = Math.abs(r.object.position.x - px) < r.half.x + pHalfX;
      const overZ = Math.abs(r.object.position.z - pz) < r.half.z + pHalfZ;
      if (P.airborne || r.smashed || !overX || !overZ) {
        this.support = null;
        P.leaveSupport();
      } else {
        P.standOn(this._supportY(r, pz));
      }
    }

    for (let i = this.spawner.entities.length - 1; i >= 0; i -= 1) {
      const rec = this.spawner.entities[i];
      if (rec.smashed || rec === this.support) continue;
      const obj = rec.object;

      if (rec.mode === "collect") {
        const dx = obj.position.x - px;
        const dz = obj.position.z - pz;
        if (dx * dx + dz * dz <= rec.radius * rec.radius) {
          if (rec.needsHeight && this.magnetTimer <= 0 && feet < obj.position.y - 1.4) continue;
          if (rec.kind === "coin") this.coins += 1;
          else this._activatePowerup(rec.otype);
          this.spawner.remove(rec);
        }
        continue;
      }

      const overX = Math.abs(obj.position.x - px) < rec.half.x + pHalfX;
      const overZ = Math.abs(obj.position.z - pz) < rec.half.z + pHalfZ;
      if (!overX || !overZ) continue;

      const smashable = this.boostTimer > 0 && rec.smashable !== false;

      if (rec.mode === "platform") {
        const standY = this._supportY(rec, pz);
        const onTop = P.vy <= 0 && feet >= standY - PLAYER.landTolerance && feet <= standY + 0.12;
        if (onTop) {
          if (smashable) {
            this.spawner.smash(rec);
          } else {
            this.support = rec;
            P.landOn(standY);
          }
        } else if (feet < standY - PLAYER.landTolerance) {
          if (smashable) this.spawner.smash(rec);
          else if (this._crash(rec)) return;
        }
        continue;
      }

      this._entityCenter.set(obj.position.x, rec.yCenter, obj.position.z);
      if (aabbOverlap(pc.center, pc.half, this._entityCenter, rec.half)) {
        if (smashable) this.spawner.smash(rec);
        else if (this._crash(rec)) return;
      }
    }
  }

  _updateWarnings() {
    let warnLane = -1;
    let nearest = Infinity;
    for (const rec of this.spawner.entities) {
      if (!rec.isMoving) continue;
      const front = rec.object.position.z + rec.half.z;
      if (front > TRAIN.warnZ && front < 2 && front < nearest) {
        nearest = front;
        warnLane = rec.lane;
      }
    }
    this.hud.setWarning(warnLane);
  }

  _supportY(rec, pz) {
    if (!rec.hasRamp) return rec.topY;
    const frontZ = rec.object.position.z + rec.half.z;
    if (pz < frontZ - rec.rampLen) return rec.topY;
    return THREE.MathUtils.clamp((frontZ - pz) / rec.rampLen, 0, 1) * rec.rampTopY;
  }

  _activatePowerup(type) {
    if (type === "magnet") this.magnetTimer = POWERUP.magnetDuration;
    else if (type === "boost") this.boostTimer = POWERUP.boostDuration;
    else if (type === "jetpack") {
      this.jetpackTimer = POWERUP.jetpackDuration;
      this.jetCoinAccum = 0;
      this.player.setFlying(true);
    } else if (type === "hover") {
      this.hoverTimer = POWERUP.hoverDuration;
      this.player.setBoard(true);
    }
    this._refreshBanner();
  }

  _crash(rec) {
    if (this.invulnTimer > 0) {
      this.spawner.smash(rec);
      return false;
    }
    if (this.hoverTimer > 0) {
      this.hoverTimer = 0;
      this.player.setBoard(false);
      this.spawner.smash(rec);
      this.invulnTimer = PURSUER.graceTime;
      this._refreshBanner();
      return false;
    }
    if (this.danger) {
      this.pursuer.grab();
      this.gameOver();
      return true;
    }
    this.danger = true;
    this.recoverTimer = PURSUER.recoverTime;
    this.invulnTimer = PURSUER.graceTime;
    this.stumbleTimer = PURSUER.stumbleTime;
    this.pursuer.lunge();
    this.hud.setDanger(true);
    this.spawner.smash(rec);
    return false;
  }
}
