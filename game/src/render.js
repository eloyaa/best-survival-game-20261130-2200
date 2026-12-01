// Ember Isle — everything the player sees: the island, the forager, the wolves,
// the campfire light, and the night that falls over it all. Canvas 2D, drawn
// shapes only, in the same warm palette as the HUD.
import { VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { darkness } from './world.js';

const nightCanvas = document.createElement('canvas');
nightCanvas.width = VIEW_W;
nightCanvas.height = VIEW_H;
const nightCtx = nightCanvas.getContext('2d');

function drawPine(ctx, x, y, radius, sway, time) {
  const lean = Math.sin(time * 0.8 + sway) * 2;
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(x - 3, y - 6, 6, 14);
  ctx.fillStyle = '#2f6b2f';
  ctx.beginPath();
  ctx.moveTo(x + lean - radius, y - 2);
  ctx.lineTo(x + lean, y - radius * 2.1);
  ctx.lineTo(x + lean + radius, y - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a7d3a';
  ctx.beginPath();
  ctx.moveTo(x + lean - radius * 0.7, y - radius * 0.9);
  ctx.lineTo(x + lean, y - radius * 2.5);
  ctx.lineTo(x + lean + radius * 0.7, y - radius * 0.9);
  ctx.closePath();
  ctx.fill();
}

function drawOak(ctx, x, y, radius, sway, time) {
  const lean = Math.sin(time * 0.6 + sway) * 1.5;
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x - 4, y - 10, 8, 18);
  ctx.fillStyle = '#4e8a34';
  ctx.beginPath();
  ctx.arc(x + lean - radius * 0.45, y - radius * 0.9, radius * 0.62, 0, Math.PI * 2);
  ctx.arc(x + lean + radius * 0.45, y - radius * 0.9, radius * 0.62, 0, Math.PI * 2);
  ctx.arc(x + lean, y - radius * 1.35, radius * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6aa844';
  ctx.beginPath();
  ctx.arc(x + lean, y - radius * 1.1, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, x, y, radius, shade) {
  ctx.fillStyle = `rgb(${Math.round(139 * shade)},${Math.round(137 * shade)},${Math.round(133 * shade)})`;
  ctx.beginPath();
  ctx.moveTo(x - radius, y + radius * 0.4);
  ctx.lineTo(x - radius * 0.5, y - radius * 0.7);
  ctx.lineTo(x + radius * 0.4, y - radius * 0.85);
  ctx.lineTo(x + radius, y + radius * 0.1);
  ctx.lineTo(x + radius * 0.6, y + radius * 0.55);
  ctx.lineTo(x - radius * 0.5, y + radius * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x - radius * 0.5, y - radius * 0.7);
  ctx.lineTo(x + radius * 0.4, y - radius * 0.85);
  ctx.lineTo(x + radius * 0.1, y - radius * 0.2);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, x, y, radius, berries) {
  ctx.fillStyle = '#2e5d23';
  ctx.beginPath();
  ctx.arc(x - radius * 0.4, y, radius * 0.6, 0, Math.PI * 2);
  ctx.arc(x + radius * 0.4, y, radius * 0.6, 0, Math.PI * 2);
  ctx.arc(x, y - radius * 0.35, radius * 0.65, 0, Math.PI * 2);
  ctx.fill();
  if (berries > 0) {
    ctx.fillStyle = '#d23b3b';
    for (let i = 0; i < berries; i += 1) {
      const a = -0.6 + i * 0.6;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * radius * 0.45, y - radius * 0.2 + Math.sin(a) * radius * 0.3, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFire(ctx, x, y, time, fuel) {
  const lit = fuel > 0;
  ctx.fillStyle = '#7a7a7a';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 4);
  ctx.lineTo(x + 14, y - 4);
  ctx.moveTo(x + 14, y + 4);
  ctx.lineTo(x - 14, y - 4);
  ctx.stroke();
  if (!lit) return;
  const flick = 1 + Math.sin(time * 11 + x) * 0.12 + Math.sin(time * 23) * 0.08;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 90 * flick);
  glow.addColorStop(0, 'rgba(255,190,80,0.55)');
  glow.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 90 * flick, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(x - 12 * flick, y + 6);
  ctx.quadraticCurveTo(x - 14 * flick, y - 18 * flick, x, y - 26 * flick);
  ctx.quadraticCurveTo(x + 14 * flick, y - 18 * flick, x + 12 * flick, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23b';
  ctx.beginPath();
  ctx.moveTo(x - 6 * flick, y + 6);
  ctx.quadraticCurveTo(x - 7 * flick, y - 10 * flick, x, y - 16 * flick);
  ctx.quadraticCurveTo(x + 7 * flick, y - 10 * flick, x + 6 * flick, y + 6);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx, player, time) {
  const bob = Math.sin(player.steps * 10) * 1.5;
  ctx.save();
  ctx.translate(player.x, player.y + bob * 0.3);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Axe, swung out during a swing.
  const swingAngle = player.swing > 0 ? player.facing - 1.2 + (0.28 - player.swing) * 9 : player.facing;
  ctx.save();
  ctx.rotate(swingAngle);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(30, 0);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.moveTo(30, -7);
  ctx.lineTo(40, 0);
  ctx.lineTo(30, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Body: green tunic, brown hat, backpack.
  ctx.fillStyle = '#3f7d4e';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(-6, 8, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98f2e';
  ctx.beginPath();
  ctx.ellipse(0, -8, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a67c2e';
  ctx.beginPath();
  ctx.arc(0, -10, 6, Math.PI, 0);
  ctx.fill();
  ctx.restore();
  if (player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(210,40,40,${player.hurtFlash * 0.5})`;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 20, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWolf(ctx, wolf, time) {
  const run = Math.sin(wolf.phase) * 2;
  ctx.save();
  ctx.translate(wolf.x, wolf.y + run * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const angle = Math.atan2(wolf.ty - wolf.y, wolf.tx - wolf.x);
  ctx.rotate(angle);
  ctx.fillStyle = wolf.flash > 0 ? '#d8dce2' : '#6f7680';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears and snout.
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.lineTo(18, -16);
  ctx.lineTo(20, -5);
  ctx.closePath();
  ctx.moveTo(12, 8);
  ctx.lineTo(18, 16);
  ctx.lineTo(20, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#565c66';
  ctx.beginPath();
  ctx.ellipse(20, 0, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#565c66';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.quadraticCurveTo(-28, -6 + run, -30, 2 + run);
  ctx.stroke();
  // Eyes: two red dots that read at night.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(14, -4, 2.2, 0, Math.PI * 2);
  ctx.arc(14, 4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw the whole scene for the camera's view. */
export function renderScene(ctx, world, player, wolves, camera, time) {
  const { x: cx, y: cy } = camera;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-cx, -cy);

  // Ground.
  ctx.fillStyle = '#7fae56';
  ctx.fillRect(cx - 20, cy - 20, VIEW_W + 40, VIEW_H + 40);
  // Sand rim where the island meets the sea.
  ctx.fillStyle = '#e8d28a';
  ctx.fillRect(cx - 20, cy - 20, VIEW_W + 40, 26);
  ctx.fillStyle = '#5f9ea0';
  ctx.fillRect(cx - 20, cy - 20, VIEW_W + 40, 8);

  // Pond.
  ctx.fillStyle = '#4f8fc4';
  ctx.beginPath();
  ctx.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6fb0dd';
  ctx.beginPath();
  ctx.ellipse(world.pond.x - 40, world.pond.y - 20, 120, 55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowers.
  for (const flower of world.flowers) {
    if (flower.x < cx - 20 || flower.x > cx + VIEW_W + 20 || flower.y < cy - 20 || flower.y > cy + VIEW_H + 20) continue;
    ctx.fillStyle = flower.color;
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground resources, then fires, then the living things, then particles.
  for (const bush of world.bushes) drawBush(ctx, bush.x, bush.y, bush.radius, bush.berries);
  for (const shroom of world.mushrooms) {
    if (shroom.taken) continue;
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(shroom.x - 2, shroom.y - 2, 4, 8);
    ctx.fillStyle = '#d2544a';
    ctx.beginPath();
    ctx.arc(shroom.x, shroom.y - 4, 7, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(shroom.x - 4, shroom.y - 8, 2, 2);
    ctx.fillRect(shroom.x + 2, shroom.y - 6, 2, 2);
  }
  for (const rock of world.rocks) drawRock(ctx, rock.x, rock.y, rock.radius, rock.shade);
  for (const fire of world.fires) drawFire(ctx, fire.x, fire.y, time, fire.fuel);
  for (const tree of world.trees) {
    if (tree.kind === 'pine') drawPine(ctx, tree.x, tree.y, tree.radius, tree.sway, time);
    else drawOak(ctx, tree.x, tree.y, tree.radius, tree.sway, time);
  }
  // Chopped trees show a stump for a beat: draw a stump where a tree just fell.
  for (const wolf of wolves) {
    wolf.tx = player.x;
    wolf.ty = player.y;
    drawWolf(ctx, wolf, time);
  }
  drawPlayer(ctx, player, time);

  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life * 2);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;

  // Floating toasts.
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  for (const toast of world.toasts) {
    ctx.globalAlpha = Math.min(1, toast.life);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(toast.text, toast.x, toast.y - (1.6 - toast.life) * 30);
    ctx.fillText(toast.text, toast.x, toast.y - (1.6 - toast.life) * 30);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Night: a darkness layer with warm holes cut around the player and fires.
  const dark = darkness(world);
  if (dark > 0.02) {
    nightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
    nightCtx.fillStyle = `rgba(8,12,38,${0.72 * dark})`;
    nightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
    nightCtx.globalCompositeOperation = 'destination-out';
    const px = player.x - cx;
    const py = player.y - cy;
    const playerLight = nightCtx.createRadialGradient(px, py, 20, px, py, 190);
    playerLight.addColorStop(0, 'rgba(0,0,0,0.95)');
    playerLight.addColorStop(1, 'rgba(0,0,0,0)');
    nightCtx.fillStyle = playerLight;
    nightCtx.beginPath();
    nightCtx.arc(px, py, 190, 0, Math.PI * 2);
    nightCtx.fill();
    for (const fire of world.fires) {
      if (fire.fuel <= 0) continue;
      const fx = fire.x - cx;
      const fy = fire.y - cy;
      const fireLight = nightCtx.createRadialGradient(fx, fy, 10, fx, fy, 280);
      fireLight.addColorStop(0, 'rgba(0,0,0,1)');
      fireLight.addColorStop(1, 'rgba(0,0,0,0)');
      nightCtx.fillStyle = fireLight;
      nightCtx.beginPath();
      nightCtx.arc(fx, fy, 280, 0, Math.PI * 2);
      nightCtx.fill();
    }
    nightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(nightCanvas, 0, 0);
  }

  // Red flash when hurt.
  if (player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200,30,30,${player.hurtFlash * 0.28})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

/** Keep the camera centred on the player, clamped to the island. */
export function updateCamera(camera, player) {
  camera.x = Math.max(0, Math.min(WORLD_W - VIEW_W, player.x - VIEW_W / 2));
  camera.y = Math.max(0, Math.min(WORLD_H - VIEW_H, player.y - VIEW_H / 2));
}
