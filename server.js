const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.get('/', (req, res) => res.send('Penguin Panic Server Running'));
app.get('/health', (req, res) => res.json({ status: 'ok', players: Object.keys(gameState.players).length }));

// ─── MAZE LAYOUT ─────────────────────────────────────────────────────────────
// 0=path, 1=wall, 2=dot, 3=power pellet, 4=cherry spawn, 5=shark spawn
const MAZE_TEMPLATE = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
  [1,3,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,3,1],
  [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,2,1],
  [1,2,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,2,1],
  [1,2,2,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,2,2,1],
  [1,1,1,1,1,1,2,1,1,1,1,1,0,1,1,0,1,1,1,1,1,2,1,1,1,1,1,1],
  [1,1,1,1,1,1,2,1,1,1,1,1,0,1,1,0,1,1,1,1,1,2,1,1,1,1,1,1],
  [1,1,1,1,1,1,2,1,1,0,0,0,0,0,0,0,0,0,0,1,1,2,1,1,1,1,1,1],
  [1,1,1,1,1,1,2,1,1,0,1,1,1,5,5,1,1,1,0,1,1,2,1,1,1,1,1,1],
  [0,0,0,0,0,0,2,0,0,0,1,5,5,5,5,5,5,1,0,0,0,2,0,0,0,0,0,0],
  [1,1,1,1,1,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,1,1,1,1,1],
  [1,1,1,1,1,1,2,1,1,0,0,0,0,4,4,0,0,0,0,1,1,2,1,1,1,1,1,1],
  [1,1,1,1,1,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,1,1,1,1,1],
  [1,1,1,1,1,1,2,1,1,0,0,0,0,0,0,0,0,0,0,1,1,2,1,1,1,1,1,1],
  [1,1,1,1,1,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,1,1,1,1,1],
  [1,1,1,1,1,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,1,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
  [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
  [1,3,2,2,1,1,2,2,2,2,2,2,2,0,0,2,2,2,2,2,2,2,1,1,2,2,3,1],
  [1,1,1,2,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,2,1,1,1],
  [1,1,1,2,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,2,1,1,1],
  [1,2,2,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,2,2,1],
  [1,2,1,1,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,1,1,2,1],
  [1,2,1,1,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,1,1,2,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

const COLS = MAZE_TEMPLATE[0].length;
const ROWS = MAZE_TEMPLATE.length;
const CELL = 20;

function buildFreshMaze() {
  return MAZE_TEMPLATE.map(row => [...row]);
}

// Shark AI spawn positions (centre pen area)
const SHARK_SPAWNS = [
  { x: 12, y: 13 }, { x: 13, y: 13 }, { x: 14, y: 13 }, { x: 15, y: 13 }
];

// Player spawn positions
const PLAYER_SPAWNS = [
  { x: 1, y: 23 }, { x: 26, y: 23 }, { x: 1, y: 1 }, { x: 26, y: 1 },
  { x: 13, y: 1 }, { x: 13, y: 29 }, { x: 1, y: 15 }, { x: 26, y: 15 },
  { x: 7, y: 15 }, { x: 20, y: 15 }
];

const CHERRY_POSITIONS = [
  { x: 13, y: 15 }, { x: 14, y: 15 }
];

// ─── GAME STATE ───────────────────────────────────────────────────────────────
let gameState = {
  phase: 'lobby',    // lobby | game | results
  players: {},
  sharks: [],
  maze: buildFreshMaze(),
  dotsRemaining: 0,
  roundTimer: 120,
  roundInterval: null,
  cherryTimer: null,
  activeCherries: [],
  powerPelletTimers: {}
};

function countDots(maze) {
  let count = 0;
  maze.forEach(row => row.forEach(cell => { if (cell === 2 || cell === 3) count++; }));
  return count;
}

function resetGame() {
  clearInterval(gameState.roundInterval);
  clearTimeout(gameState.cherryTimer);
  gameState.maze = buildFreshMaze();
  gameState.dotsRemaining = countDots(gameState.maze);
  gameState.activeCherries = [];
  gameState.roundTimer = 120;
  gameState.powerPelletTimers = {};
  gameState.sharks = SHARK_SPAWNS.map((pos, i) => ({
    id: i,
    x: pos.x,
    y: pos.y,
    dir: { x: 0, y: 0 },
    scared: false,
    scaredTimer: 0
  }));

  let spawnIdx = 0;
  Object.values(gameState.players).forEach(p => {
    const spawn = PLAYER_SPAWNS[spawnIdx % PLAYER_SPAWNS.length];
    p.x = spawn.x;
    p.y = spawn.y;
    p.dir = { x: 0, y: 0 };
    p.nextDir = { x: 0, y: 0 };
    p.score = 0;
    p.alive = true;
    p.powerMode = false;
    p.powerTimer = 0;
    spawnIdx++;
  });
}

// ─── MOVEMENT ────────────────────────────────────────────────────────────────
function canMove(x, y) {
  if (x < 0) x = COLS - 1;
  if (x >= COLS) x = 0;
  if (y < 0 || y >= ROWS) return false;
  const cell = gameState.maze[y][x];
  return cell !== 1;
}

function movePlayer(player) {
  if (!player.alive) return;
  const nd = player.nextDir;
  const nx = player.x + nd.x;
  const ny = player.y + nd.y;
  if (canMove(nx, ny)) {
    player.dir = { ...nd };
  }
  const mx = player.x + player.dir.x;
  let my = player.y + player.dir.y;
  let finalX = mx;
  if (finalX < 0) finalX = COLS - 1;
  if (finalX >= COLS) finalX = 0;
  if (canMove(finalX, my)) {
    player.x = finalX;
    player.y = my;
  }
  // Collect dots
  const cell = gameState.maze[player.y][player.x];
  if (cell === 2) {
    gameState.maze[player.y][player.x] = 0;
    player.score += 10;
    gameState.dotsRemaining--;
  } else if (cell === 3) {
    gameState.maze[player.y][player.x] = 0;
    player.score += 50;
    gameState.dotsRemaining--;
    player.powerMode = true;
    player.powerTimer = 8;
    gameState.sharks.forEach(s => { s.scared = true; s.scaredTimer = 8; });
    io.emit('powerPellet', { playerId: player.id });
  }
  // Collect cherries
  gameState.activeCherries = gameState.activeCherries.filter(c => {
    if (c.x === player.x && c.y === player.y) {
      player.score += 100;
      io.emit('cherryCollected', { playerId: player.id, x: c.x, y: c.y });
      return false;
    }
    return true;
  });
}

function sharkAI(shark) {
  const dirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
  const validDirs = dirs.filter(d => {
    const nx = shark.x + d.x;
    const ny = shark.y + d.y;
    return canMove(nx, ny) && !(d.x === -shark.dir.x && d.y === -shark.dir.y);
  });
  if (validDirs.length === 0) {
    const rev = dirs.filter(d => canMove(shark.x + d.x, shark.y + d.y));
    if (rev.length > 0) shark.dir = rev[Math.floor(Math.random() * rev.length)];
  } else {
    // Chase nearest player unless scared
    const alivePlayers = Object.values(gameState.players).filter(p => p.alive);
    if (alivePlayers.length > 0 && !shark.scared) {
      const target = alivePlayers.reduce((a, b) => {
        const da = Math.abs(shark.x - a.x) + Math.abs(shark.y - a.y);
        const db = Math.abs(shark.x - b.x) + Math.abs(shark.y - b.y);
        return da < db ? a : b;
      });
      validDirs.sort((a, b) => {
        const na = Math.abs(shark.x + a.x - target.x) + Math.abs(shark.y + a.y - target.y);
        const nb = Math.abs(shark.x + b.x - target.x) + Math.abs(shark.y + b.y - target.y);
        return na - nb;
      });
      // 70% chase, 30% random
      if (Math.random() < 0.7) shark.dir = validDirs[0];
      else shark.dir = validDirs[Math.floor(Math.random() * validDirs.length)];
    } else {
      // Scared: flee
      if (alivePlayers.length > 0 && shark.scared) {
        const target = alivePlayers.reduce((a, b) => {
          const da = Math.abs(shark.x - a.x) + Math.abs(shark.y - a.y);
          const db = Math.abs(shark.x - b.x) + Math.abs(shark.y - b.y);
          return da < db ? a : b;
        });
        validDirs.sort((a, b) => {
          const na = Math.abs(shark.x + a.x - target.x) + Math.abs(shark.y + a.y - target.y);
          const nb = Math.abs(shark.x + b.x - target.x) + Math.abs(shark.y + b.y - target.y);
          return nb - na;
        });
        shark.dir = validDirs[0];
      } else {
        shark.dir = validDirs[Math.floor(Math.random() * validDirs.length)];
      }
    }
  }
  let nx = shark.x + shark.dir.x;
  let ny = shark.y + shark.dir.y;
  if (nx < 0) nx = COLS - 1;
  if (nx >= COLS) nx = 0;
  if (canMove(nx, ny)) { shark.x = nx; shark.y = ny; }
}

function checkCollisions() {
  Object.values(gameState.players).forEach(player => {
    if (!player.alive) return;
    gameState.sharks.forEach(shark => {
      if (shark.x === player.x && shark.y === player.y) {
        if (player.powerMode) {
          // Eat shark
          player.score += 200;
          shark.x = SHARK_SPAWNS[shark.id % SHARK_SPAWNS.length].x;
          shark.y = SHARK_SPAWNS[shark.id % SHARK_SPAWNS.length].y;
          shark.scared = false;
          shark.scaredTimer = 0;
          io.emit('sharkEaten', { sharkId: shark.id });
        } else {
          player.alive = false;
          io.emit('playerDied', { playerId: player.id });
        }
      }
    });
  });
}

function spawnCherry() {
  const pos = CHERRY_POSITIONS[Math.floor(Math.random() * CHERRY_POSITIONS.length)];
  gameState.activeCherries.push({ x: pos.x, y: pos.y });
  io.emit('cherrySpawned', { x: pos.x, y: pos.y });
  gameState.cherryTimer = setTimeout(() => {
    gameState.activeCherries = [];
    io.emit('cherryExpired');
    scheduleNextCherry();
  }, 10000);
}

function scheduleNextCherry() {
  const delay = 15000 + Math.random() * 15000;
  gameState.cherryTimer = setTimeout(spawnCherry, delay);
}

// ─── GAME LOOP ────────────────────────────────────────────────────────────────
let tickCount = 0;
function gameTick() {
  if (gameState.phase !== 'game') return;
  tickCount++;

  // Move players every tick
  Object.values(gameState.players).forEach(movePlayer);

  // Move sharks every 3 ticks (slower)
  if (tickCount % 3 === 0) {
    gameState.sharks.forEach(sharkAI);
  }

  // Update timers
  Object.values(gameState.players).forEach(p => {
    if (p.powerMode) {
      p.powerTimer -= 0.1;
      if (p.powerTimer <= 0) { p.powerMode = false; p.powerTimer = 0; }
    }
  });
  gameState.sharks.forEach(s => {
    if (s.scared) {
      s.scaredTimer -= 0.1;
      if (s.scaredTimer <= 0) { s.scared = false; s.scaredTimer = 0; }
    }
  });

  checkCollisions();

  // Check if all dots eaten
  if (gameState.dotsRemaining <= 0) endRound();

  // Broadcast state
  io.emit('gameState', {
    players: gameState.players,
    sharks: gameState.sharks,
    maze: gameState.maze,
    activeCherries: gameState.activeCherries,
    timer: gameState.roundTimer
  });
}

function startRound() {
  resetGame();
  gameState.phase = 'game';
  tickCount = 0;
  scheduleNextCherry();

  // Round timer (1 second intervals)
  gameState.roundInterval = setInterval(() => {
    gameState.roundTimer--;
    if (gameState.roundTimer <= 0) endRound();
  }, 1000);

  // Game loop (100ms = 10 ticks/sec)
  gameState.gameLoop = setInterval(gameTick, 100);
  io.emit('roundStart', { maze: gameState.maze, players: gameState.players, sharks: gameState.sharks });
}

function endRound() {
  clearInterval(gameState.roundInterval);
  clearInterval(gameState.gameLoop);
  clearTimeout(gameState.cherryTimer);
  gameState.phase = 'results';

  const leaderboard = Object.values(gameState.players)
    .map(p => ({ id: p.id, name: p.name, score: p.score, customisation: p.customisation }))
    .sort((a, b) => b.score - a.score);

  io.emit('roundEnd', { leaderboard });

  // Return to lobby after 10 seconds
  setTimeout(() => {
    gameState.phase = 'lobby';
    Object.values(gameState.players).forEach(p => { p.ready = false; });
    io.emit('returnToLobby', { players: gameState.players });
  }, 12000);
}

// ─── SOCKET EVENTS ────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  if (Object.keys(gameState.players).length >= 10) {
    socket.emit('serverFull');
    socket.disconnect();
    return;
  }

  console.log(`Player connected: ${socket.id}`);

  gameState.players[socket.id] = {
    id: socket.id,
    name: `Penguin${Math.floor(Math.random() * 999)}`,
    x: PLAYER_SPAWNS[0].x,
    y: PLAYER_SPAWNS[0].y,
    dir: { x: 0, y: 0 },
    nextDir: { x: 0, y: 0 },
    score: 0,
    alive: true,
    powerMode: false,
    powerTimer: 0,
    ready: false,
    customisation: { hat: 0, glasses: 0, mouth: 0 }
  };

  socket.emit('init', {
    id: socket.id,
    phase: gameState.phase,
    players: gameState.players,
    maze: gameState.maze,
    sharks: gameState.sharks
  });

  socket.broadcast.emit('playerJoined', gameState.players[socket.id]);

  socket.on('setName', ({ name }) => {
    if (gameState.players[socket.id]) {
      gameState.players[socket.id].name = name.slice(0, 16);
      io.emit('playerUpdated', gameState.players[socket.id]);
    }
  });

  socket.on('setCustomisation', (data) => {
    if (gameState.players[socket.id]) {
      gameState.players[socket.id].customisation = data;
      io.emit('playerUpdated', gameState.players[socket.id]);
    }
  });

  socket.on('setReady', ({ ready }) => {
    if (gameState.players[socket.id] && gameState.phase === 'lobby') {
      gameState.players[socket.id].ready = ready;
      io.emit('playerUpdated', gameState.players[socket.id]);

      const all = Object.values(gameState.players);
      if (all.length >= 1 && all.every(p => p.ready)) {
        setTimeout(startRound, 3000);
        io.emit('countdown', { seconds: 3 });
      }
    }
  });

  socket.on('input', ({ dir }) => {
    if (gameState.players[socket.id] && gameState.phase === 'game') {
      gameState.players[socket.id].nextDir = dir;
    }
  });

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    delete gameState.players[socket.id];
    io.emit('playerLeft', { id: socket.id });

    // If game running and all left, end it
    if (gameState.phase === 'game' && Object.keys(gameState.players).length === 0) {
      endRound();
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Penguin Panic server on port ${PORT}`));
