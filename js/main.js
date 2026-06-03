import * as THREE from "three";
import { SceneManager } from "./core/SceneManager.js";
import { AssetLoader } from "./core/AssetLoader.js";
import { InputController } from "./core/InputController.js";
import { HUD } from "./ui/HUD.js";
import { Game } from "./game/Game.js";
import { MANIFEST } from "./config.js";

window.__errors = [];
window.addEventListener("error", (e) => window.__errors.push(String(e.message)));
window.addEventListener("unhandledrejection", (e) => window.__errors.push(String(e.reason)));

async function main() {
  const hud = new HUD();
  hud.showOverlay("loading");

  const sceneManager = new SceneManager(document.getElementById("game"));
  const assets = new AssetLoader();

  try {
    await assets.loadAll(MANIFEST, (f) => hud.setProgress(f));
  } catch (err) {
    document.getElementById("loading-text").textContent = "Не удалось загрузить ресурсы";
    window.__errors.push(String(err));
    throw err;
  }

  const game = new Game(sceneManager, assets, hud);

  const input = new InputController();
  input.onAction((action) => game.handleAction(action));

  document.getElementById("play-btn").addEventListener("click", () => game.start());
  document.getElementById("restart-btn").addEventListener("click", () => game.start());

  hud.showOverlay("menu");
  window.__GAME = game;
  window.__READY = true;

  const clock = new THREE.Clock();
  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta());
    game.update(dt);
    sceneManager.render();
  }
  loop();
}

main();
