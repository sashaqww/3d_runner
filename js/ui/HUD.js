export class HUD {
  constructor() {
    this.scoreEl = document.getElementById("score");
    this.coinsEl = document.getElementById("coins");
    this.finalScoreEl = document.getElementById("final-score");
    this.finalCoinsEl = document.getElementById("final-coins");
    this.bestScoreEl = document.getElementById("best-score");
    this.bannerEl = document.getElementById("powerup-banner");
    this.warnEl = document.getElementById("train-warning");
    this.dangerEl = document.getElementById("danger-vignette");
    this._warnLane = -1;
    this._danger = false;

    this.overlays = {
      loading: document.getElementById("loading"),
      menu: document.getElementById("menu"),
      gameover: document.getElementById("gameover"),
    };
    this.loadingFill = document.getElementById("loading-fill");
  }

  setProgress(fraction) {
    this.loadingFill.style.width = `${Math.round(fraction * 100)}%`;
  }

  showOverlay(name) {
    for (const [key, el] of Object.entries(this.overlays)) {
      el.classList.toggle("hidden", key !== name);
    }
  }

  hideOverlays() {
    for (const el of Object.values(this.overlays)) el.classList.add("hidden");
  }

  update(score, coins) {
    this.scoreEl.textContent = String(score);
    this.coinsEl.textContent = String(coins);
  }

  showGameOver(score, coins, best) {
    this.finalScoreEl.textContent = String(score);
    this.finalCoinsEl.textContent = String(coins);
    this.bestScoreEl.textContent = String(best);
    this.showOverlay("gameover");
  }

  setPowerup(label) {
    if (!label) {
      this.bannerEl.classList.add("hidden");
      return;
    }
    this.bannerEl.textContent = label;
    this.bannerEl.classList.remove("hidden");
  }

  setWarning(lane) {
    if (lane === this._warnLane) return;
    this._warnLane = lane;
    if (lane < 0) {
      this.warnEl.classList.add("hidden");
      return;
    }
    const side = lane === 0 ? "◄ ПОЕЗД СЛЕВА" : lane === 2 ? "ПОЕЗД СПРАВА ►" : "▲ ПОЕЗД ПО ЦЕНТРУ";
    this.warnEl.textContent = side;
    this.warnEl.classList.remove("hidden");
  }

  setDanger(on) {
    if (on === this._danger) return;
    this._danger = on;
    this.dangerEl.classList.toggle("hidden", !on);
  }
}
