// Ember Isle — the game itself: the loop, the screens, the night's wolves, and
// the win and loss. Run by the browser from index.html; ?shot=day|night|craft|
// wolves stages a screenshot scene instead of the title screen.
import { SEED, VIEW_H, VIEW_W, WOLF_SPEED } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createPlayer, createWolf, separateWolves, stepPlayer, stepWolf } from './entities.js';
import { drawGameOver, drawHud, drawPause, drawTitle, drawWin } from './hud.js';
import { renderScene, updateCamera } from './render.js';
import { advanceClock, createWorld, darkness, hasWon, isNight, tickWorld } from './world.js';
import { stageShot } from './shots.js';
import { distance } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const camera = { x: 0, y: 0 };

/** A whole fresh run: a new island, a new forager, no wolves yet. */
function createGame() {
  const game = {
    world: createWorld(SEED),
    player: createPlayer(),
    wolves: [],
    screen: 'title', // title | play | pause | win | over
    nightHowled: false,
    over: false,
    won: false,
    time: 0,
    reset() {
      this.world = createWorld(SEED);
      this.player = createPlayer();
      this.wolves = [];
      this.screen = 'play';
      this.nightHowled = false;
      this.over = false;
      this.won = false;
      this.time = 0;
    },
  };
  return game;
}

const game = createGame();

/** Spawn the night's wolves at the dark edge of the world. */
function spawnNightWolves() {
  const count = 1 + game.world.day;
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 520 + Math.random() * 200;
    game.wolves.push(createWolf(
      game.player.x + Math.cos(angle) * radius,
      game.player.y + Math.sin(angle) * radius,
    ));
  }
}

/** Play the sounds for what happened this step. */
function playEvents(events) {
  for (const event of events) {
    if (event.type === 'chop') audio.chop();
    else if (event.type === 'whiff') audio.whiff();
    else if (event.type === 'pickup' || event.type === 'feed') audio.pickup();
    else if (event.type === 'eat') audio.eat();
    else if (event.type === 'build') audio.build();
    else if (event.type === 'bite') audio.hurt();
    else if (event.type === 'hitWolf') audio.chop();
  }
}

/**
 * One simulation step: the clock, the player, the wolves, and the day's end.
 * Pure enough for the screenshot scenes to drive it with a scripted input.
 */
export function updateGame(game, input, dt) {
  const events = [];
  const wasNight = isNight(game.world);
  const dawned = advanceClock(game.world, dt);
  tickWorld(game.world, dt);
  if (dawned && game.world.day > 1) {
    // Dawn breaks: the wolves melt back into the trees.
    game.wolves = [];
    game.nightHowled = false;
  }
  if (!wasNight && isNight(game.world)) {
    spawnNightWolves();
    if (!game.nightHowled) {
      game.nightHowled = true;
      audio.howl();
    }
  }
  stepPlayer(game.player, game.world, game.wolves, input, camera, dt, events);
  for (let i = game.wolves.length - 1; i >= 0; i -= 1) {
    const result = stepWolf(game.wolves[i], game.world, game.player, dt, events);
    if (result === 'dead') game.wolves.splice(i, 1);
  }
  separateWolves(game.wolves);
  playEvents(events);
  if (game.player.hp <= 0) {
    game.over = true;
    game.screen = 'over';
    audio.lose();
  } else if (hasWon(game.world)) {
    game.won = true;
    game.screen = 'win';
    audio.win();
  }
  updateCamera(camera, game.player);
}

/** Draw the current screen. */
function draw() {
  if (game.screen === 'title') {
    renderScene(ctx, game.world, game.player, game.wolves, camera, game.time);
    drawHud(ctx, game.world, game.player, game.time);
    drawTitle(ctx);
    return;
  }
  renderScene(ctx, game.world, game.player, game.wolves, camera, game.time);
  drawHud(ctx, game.world, game.player, game.time);
  if (game.screen === 'pause') drawPause(ctx);
  else if (game.screen === 'win') drawWin(ctx, game.world, game.player);
  else if (game.screen === 'over') drawGameOver(ctx, game.world, game.player);
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;

  if (game.screen === 'title') {
    updateCamera(camera, game.player);
    if (input.wasPressed('confirm') || input.mouseClicked()) {
      audio.unlock();
      game.screen = 'play';
    }
  } else if (game.screen === 'play') {
    if (input.wasPressed('pause')) {
      game.screen = 'pause';
    } else {
      updateGame(game, input, dt);
    }
  } else if (game.screen === 'pause') {
    if (input.wasPressed('pause')) game.screen = 'play';
  } else if (game.screen === 'win' || game.screen === 'over') {
    if (input.wasPressed('restart')) game.reset();
  }
  if (input.wasPressed('mute')) audio.toggleMute();

  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

// A ?shot= URL stages one screenshot scene and holds its frame.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageShot(shot, game, updateGame);
  updateCamera(camera, game.player);
  draw();
  document.title = `Ember Isle — shot ${shot}`;
} else {
  updateCamera(camera, game.player);
  requestAnimationFrame(frame);
}
