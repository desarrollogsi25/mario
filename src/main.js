import '/style.css';
import { Mario } from './mario.js';
import { Level } from './level.js';
import { Physics } from './physics.js';
import { Goomba, Mushroom, Koopa, FireFlower, Star, Fireball, PiranhaPlant } from './entities.js';
import { RemotePlayer } from './player.js';
import * as Network from './network.js';
import { loadAssets } from './assets.js';

loadAssets();

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// ========= GAME STATE =========
const state = {
  mario: null,
  level: null,
  entities: [],
  remotePlayers: new Map(), // connectionId -> RemotePlayer
  camera: { x: 0, y: 0, width: 640 },
  lastTime: 0,
  isGameOver: false,
  score: 0,
  coins: 0,
  time: 400,
  selectedCharacter: 'mario',
  playerName: 'Player1',
  roomId: 'SALA1',
  networkTickTimer: 0
};

// ========= LOBBY LOGIC =========
const charCards = document.querySelectorAll('.char-card');
charCards.forEach(card => {
  card.addEventListener('click', () => {
    if (card.classList.contains('taken')) return;
    charCards.forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    state.selectedCharacter = card.dataset.char;
  });
});

document.getElementById('join-btn').addEventListener('click', async () => {
  const nameInput = document.getElementById('player-name');
  const roomInput = document.getElementById('room-code');
  const errorEl = document.getElementById('lobby-error');

  state.playerName = nameInput.value.trim() || 'Player1';
  state.roomId = roomInput.value.trim().toUpperCase() || 'SALA1';

  if (!state.roomId) {
    errorEl.textContent = 'Ingresa un código de sala.';
    return;
  }

  errorEl.textContent = '';
  document.getElementById('join-btn').disabled = true;
  document.getElementById('join-btn').textContent = 'CONECTANDO...';

  try {
    await Network.connect();
    setupNetworkCallbacks();
    await Network.joinRoom(state.roomId, state.selectedCharacter, state.playerName);
  } catch (err) {
    errorEl.textContent = 'Error de conexión: ' + err.message;
    document.getElementById('join-btn').disabled = false;
    document.getElementById('join-btn').textContent = 'UNIRSE A LA SALA';
  }
});

function setupNetworkCallbacks() {
  Network.on('joinSuccess', (connectionId, players) => {
    console.log('[Game] Joined as', connectionId);

    // Add existing players as remote
    players.forEach(p => {
      if (p.connectionId !== connectionId) {
        const remote = new RemotePlayer(p.connectionId, p.character, p.name);
        remote.x = p.x;
        remote.y = p.y;
        remote.targetX = p.x;
        remote.targetY = p.y;
        remote.isBig = p.isBig;
        remote.direction = p.direction;
        state.remotePlayers.set(p.connectionId, remote);
      }
    });

    updatePlayerList();

    // Start the game!
    document.getElementById('lobby').classList.add('hidden');
    document.getElementById('game-container').classList.remove('hidden');
    initGame();
  });

  Network.on('joinFailed', (reason) => {
    document.getElementById('lobby-error').textContent = reason;
    document.getElementById('join-btn').disabled = false;
    document.getElementById('join-btn').textContent = 'UNIRSE A LA SALA';
  });

  Network.on('playerJoined', (playerData) => {
    console.log('[Game] Player joined:', playerData.name, 'as', playerData.character);
    const remote = new RemotePlayer(playerData.connectionId, playerData.character, playerData.name);
    remote.x = playerData.x;
    remote.y = playerData.y;
    remote.targetX = playerData.x;
    remote.targetY = playerData.y;
    state.remotePlayers.set(playerData.connectionId, remote);
    updatePlayerList();
  });

  Network.on('playerMoved', (connId, data) => {
    const remote = state.remotePlayers.get(connId);
    if (remote) {
      remote.updateFromNetwork(data);
    }
  });

  Network.on('playerLeft', (connId) => {
    console.log('[Game] Player left:', connId);
    state.remotePlayers.delete(connId);
    updatePlayerList();
  });

  Network.on('tileHit', (col, row, newTileType) => {
    if (state.level && state.level.tiles[row]) {
      state.level.tiles[row][col] = newTileType;
    }
  });

  Network.on('enemyKilled', (entityIndex) => {
    if (state.entities[entityIndex]) {
      state.entities[entityIndex].isAlive = false;
    }
  });

  Network.on('fireballSpawned', (connId, x, y, direction) => {
    state.entities.push(new Fireball(x, y, direction));
  });

  Network.on('shootFireball', (x, y, direction) => {
    state.entities.push(new Fireball(x, y, direction));
  });

  Network.on('marioDie', () => {
    gameOver();
  });
}

function updatePlayerList() {
  const listEl = document.getElementById('player-list');
  if (!listEl) return;

  listEl.innerHTML = '';

  // Add local player
  const li = document.createElement('li');
  li.innerHTML = `<span class="dot" style="background:${getCharColor(state.selectedCharacter)}"></span> ${state.playerName} (${state.selectedCharacter}) — TÚ`;
  listEl.appendChild(li);

  // Add remote players
  state.remotePlayers.forEach(remote => {
    const rli = document.createElement('li');
    rli.innerHTML = `<span class="dot" style="background:${getCharColor(remote.character)}"></span> ${remote.name} (${remote.character})`;
    listEl.appendChild(rli);
  });
}

function getCharColor(char) {
  const colors = { mario: '#e74c3c', luigi: '#27ae60', yoshi: '#2ecc71', peach: '#ff69b4', toad: '#3498db' };
  return colors[char] || '#fff';
}

// ========= GAME LOGIC =========
function initGame() {
  canvas.width = 640;
  canvas.height = 480;

  state.level = new Level();
  state.mario = new Mario(60 + (state.remotePlayers.size * 40), 300, state.selectedCharacter);
  state.entities = [];
  state.isGameOver = false;
  state.score = 0;
  state.coins = 0;

  // Enemy spawner state is no longer used, we populate map here
  state.enemySpawnTimer = 0;

  // Clear previous entities and spawn some across the map (shifted left to match level layout)
  state.entities = [
    new Goomba(12 * 40, 360), // First Goomba immediately visible!
    new PiranhaPlant(20 * 40, 320), // Inside pipe 1
    new PiranhaPlant(30 * 40, 280), // Inside pipe 2
    new Goomba(32 * 40, 360),
    new PiranhaPlant(38 * 40, 240), // Inside pipe 3
    new Goomba(43 * 40, 360),
    new Goomba(45 * 40, 360),
    new PiranhaPlant(49 * 40, 240), // Inside pipe 4
    new Koopa(99 * 40, 360),
    new Goomba(106 * 40, 360),
    new Goomba(108 * 40, 360),
    new Goomba(116 * 40, 360),
    new Goomba(118 * 40, 360),
    new Koopa(158 * 40, 360),
    new Goomba(165 * 40, 360)
  ];

  // Update starting hearts HUD
  updateHearts(3);

  document.getElementById('overlay').classList.add('hidden');

  if (state.lastTime === 0) {
    requestAnimationFrame(update);
  }
}

function update(time) {
  const deltaTime = Math.min((time - state.lastTime) / 1000, 0.1);
  state.lastTime = time;

  if (!state.isGameOver) {
    // Update local Mario
    state.mario.update(deltaTime, state.level);

    // Camera scroll tracking Mario (smoothly advance)
    if (state.mario.x > state.camera.x + 320) {
      state.camera.x = state.mario.x - 320;
    }

    // Prevent Mario from moving left past the camera
    if (state.mario.x < state.camera.x) {
      state.mario.x = state.camera.x;
      if (state.mario.vx < 0) state.mario.vx = 0;
    }

    // Update entities
    state.entities.forEach((entity, idx) => {
      if (entity.isAlive) {
        entity.update(deltaTime, state.level);

        // Despawn entities that fall off or are left far behind
        if (entity.y > 600 || entity.x < state.camera.x - 100) {
          entity.isAlive = false;
        }

        // Local player collision
        if (Physics.checkCollision(state.mario, entity)) {
          // If Mario has Star invincibility (with grace period active)
          if (state.mario.isInvincible && state.mario.invincibilityTimer > 2 && entity.collidedWithMario) {
            entity.isAlive = false;
            state.score += 200;
            updateHUD();
            Network.sendEnemyKill(idx);
          } else {
            handleCollision(state.mario, entity, idx);
          }
        }

        // Projectiles vs Enemies
        if (entity instanceof Fireball || (entity instanceof Koopa && entity.isShell && entity.shellSpeed !== 0)) {
          state.entities.forEach((other, oIdx) => {
            if (other !== entity && other.isAlive && !(other instanceof Fireball) && !(other instanceof Mushroom) && !(other instanceof FireFlower) && !(other instanceof Star)) {
              if (Physics.checkCollision(entity, other)) {
                // Instakill the other enemy
                other.isAlive = false;
                state.score += 200;
                updateHUD();
                Network.sendEnemyKill(oIdx);

                // If it was a fireball, destroy the fireball too
                if (entity instanceof Fireball) {
                  entity.isAlive = false;
                }
              }
            }
          });
        }
      }
    });

    // Enemy spawning is now static map-based

    // Network tick (~20fps = every 50ms)
    state.networkTickTimer += deltaTime;
    if (state.networkTickTimer >= 0.05) {
      state.networkTickTimer = 0;
      Network.sendPosition(
        state.mario.x, state.mario.y,
        state.mario.vx, state.mario.vy,
        state.mario.isBig, state.mario.isFire, state.mario.isInvincible, state.mario.direction,
        !state.isGameOver
      );
    }
  }

  // Update remote players (interpolation)
  state.remotePlayers.forEach(remote => {
    remote.update(deltaTime);
  });

  // Render
  render();
  requestAnimationFrame(update);
}

function handleCollision(mario, entity, entityIndex) {
  if (entity.collidedWithMario) {
    const result = entity.collidedWithMario(mario);
    if (result === "damaged") {
      if (mario.isBig) {
        mario.shrink();
      } else {
        gameOver();
      }
    } else if (result === "stomped" || result === "kicked") {
      state.score += 200;
      updateHUD();
      Network.sendEnemyKill(entityIndex);
    }
    return;
  }

  if (entity instanceof Mushroom) {
    entity.isAlive = false;
    mario.grow();
    state.score += 200;
    updateHUD();
    Network.sendEnemyKill(entityIndex);
  } else if (entity instanceof FireFlower) {
    entity.isAlive = false;
    mario.becomeFire();
    state.score += 500;
    updateHUD();
    Network.sendEnemyKill(entityIndex);
  } else if (entity instanceof Star) {
    entity.isAlive = false;
    mario.becomeInvincible();
    state.score += 1000;
    updateHUD();
    Network.sendEnemyKill(entityIndex);
  }
}

function gameOver() {
  state.isGameOver = true;
  state.mario.vy = -500;
  state.mario.vx = 0;
  document.getElementById('overlay-text').innerText = 'GAME OVER';
  setTimeout(() => {
    document.getElementById('overlay').classList.remove('hidden');
  }, 1500);
}

function victory() {
  state.isGameOver = true;
  state.mario.vx = 0;
  document.getElementById('overlay-text').innerText = '¡VICTORIA!';
  document.getElementById('overlay').classList.remove('hidden');
}

function updateHUD() {
  document.getElementById('score').innerText = state.score.toString().padStart(6, '0');
  document.getElementById('coins').innerText = `x${state.coins.toString().padStart(2, '0')}`;
}

function updateHearts(lives) {
  const container = document.getElementById('hearts-container');
  if (!container) return;

  const hearts = container.querySelectorAll('.heart');
  hearts.forEach((heart, index) => {
    if (index < lives) {
      heart.classList.add('full');
    } else {
      heart.classList.remove('full');
    }
  });
}

// ========= RENDER =========
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);

  state.level.render(ctx, state.camera);

  state.entities.forEach(entity => {
    if (entity.isAlive) entity.render(ctx);
  });

  // Render remote players
  state.remotePlayers.forEach(remote => {
    remote.render(ctx);
  });

  // Render local player
  state.mario.render(ctx);

  ctx.restore();
}

// ========= INPUT =========
window.addEventListener('keydown', (e) => {
  if (!state.mario) return;
  if (e.code === 'ArrowLeft') state.mario.keys.left = true;
  if (e.code === 'ArrowRight') state.mario.keys.right = true;
  if (e.code === 'Space' || e.code === 'ArrowUp') state.mario.keys.jump = true;
  if (e.code === 'KeyX' || e.code === 'KeyS') state.mario.shoot();
});

window.addEventListener('keyup', (e) => {
  if (!state.mario) return;
  if (e.code === 'ArrowLeft') state.mario.keys.left = false;
  if (e.code === 'ArrowRight') state.mario.keys.right = false;
  if (e.code === 'Space' || e.code === 'ArrowUp') state.mario.keys.jump = false;
});

// Tile hit from local player -> sync to network
window.addEventListener('tileHit', (e) => {
  const { type, x, y, col, row, newTileType } = e.detail;
  if (type === 'mystery') {
    const rand = Math.random();
    if (rand < 0.5) state.entities.push(new Mushroom(x, y));
    else if (rand < 0.8) state.entities.push(new FireFlower(x, y));
    else state.entities.push(new Star(x, y));
  }
  // Broadcast tile change
  if (col !== undefined && row !== undefined && newTileType !== undefined) {
    Network.sendTileHit(col, row, newTileType);
  }
});

window.addEventListener('shootFireball', (e) => {
  const { x, y, dir } = e.detail;
  state.entities.push(new Fireball(x, y, dir));
  Network.sendFireball(x, y, dir);
});

window.addEventListener('marioDie', () => {
  gameOver();
});

window.addEventListener('heartsUpdated', (e) => {
  updateHearts(e.detail.lives);
});

// Restart -> back to lobby
document.getElementById('restart-btn').addEventListener('click', () => {
  location.reload();
});
