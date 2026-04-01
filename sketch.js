// Space Invaders - sketch.js
// Implementazione semplice: giocatore, proiettili, gruppo di nemici, collisioni,
// punteggio, vite, livello, suoni base con p5.Oscillator.

let player;
let bullets = [];
let aliens = [];
let alienCols = 10;
let alienRows = 4;
let alienDirection = 1; // 1 = right, -1 = left
let alienMoveTimer = 0;
let alienMoveInterval = 60; // frames between horizontal moves (will shrink)
let alienDropAmount = 20;

let alienShootTimer = 0;
let alienShootInterval = 120; // frames between alien shots

let score = 0;
let lives = 3;
let level = 1;

let gameState = 'start'; // 'start', 'playing', 'gameover'

// Sounds
let shotOsc, explOsc, invaderOsc;

function setup() {
  createCanvas(windowWidth, windowHeight);
  rectMode(CENTER);
  noStroke();

  initGame();

  // simple oscillators for sounds
  shotOsc = new p5.Oscillator('sine');
  shotOsc.amp(0);
  shotOsc.start();

  explOsc = new p5.Oscillator('triangle');
  explOsc.amp(0);
  explOsc.start();

  invaderOsc = new p5.Oscillator('sawtooth');
  invaderOsc.amp(0);
  invaderOsc.start();
}

function initGame() {
  player = new Player(width / 2, height - 40);
  bullets = [];
  aliens = [];
  alienCols = 10;
  alienRows = 4 + level - 1; // grow rows with level
  alienDirection = 1;
  alienMoveInterval = max(12, 60 - (level - 1) * 6);
  alienMoveTimer = 0;
  alienShootTimer = 0;
  score = 0;
  lives = 3;
  createAlienGrid();
}

function nextLevel() {
  level++;
  // recreate aliens and keep score and lives
  bullets = bullets.filter(b => b.owner === 'player');
  createAlienGrid();
  alienMoveInterval = max(8, alienMoveInterval - 6);
}

function draw() {
  background(12);

  if (gameState === 'start') {
    drawStartScreen();
    return;
  }

  if (gameState === 'gameover') {
    drawGameOver();
    return;
  }

  // playing
  player.update();
  player.show();

  // update bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    let b = bullets[i];
    b.update();
    b.show();
    if (b.offscreen()) bullets.splice(i, 1);
  }

  // aliens movement timer
  alienMoveTimer++;
  if (alienMoveTimer >= alienMoveInterval) {
    moveAliens();
    alienMoveTimer = 0;
    // invader sound ping
    let aliveCount = aliens.filter(a => a.alive).length;
    let freq = map(aliveCount, 0, alienCols * alienRows, 800, 200);
    invaderOsc.freq(max(120, freq));
    invaderOsc.amp(0.08, 0.02);
    invaderOsc.amp(0, 0.08);
  }

  // alien shooting
  alienShootTimer++;
  if (alienShootTimer >= alienShootInterval) {
    alienShoot();
    alienShootTimer = 0;
    // make interval vary a bit
    alienShootInterval = max(40, 120 - level * 6 + int(random(-20, 20)));
  }

  // show aliens
  for (let a of aliens) {
    a.show();
  }

  // collisions: player bullets -> aliens
  for (let i = bullets.length - 1; i >= 0; i--) {
    let b = bullets[i];
    if (b.owner !== 'player') continue;
    for (let j = 0; j < aliens.length; j++) {
      let a = aliens[j];
      if (!a.alive) continue;
      if (a.hits(b)) {
        a.alive = false;
        bullets.splice(i, 1);
        score += 10;
        playExplosion();
        break;
      }
    }
  }

  // collisions: alien bullets -> player
  for (let i = bullets.length - 1; i >= 0; i--) {
    let b = bullets[i];
    if (b.owner !== 'alien') continue;
    if (player.hits(b)) {
      bullets.splice(i, 1);
      lives--;
      playExplosion();
      if (lives <= 0) {
        gameState = 'gameover';
      }
    }
  }

  // check aliens reaching bottom or hitting player
  for (let a of aliens) {
    if (!a.alive) continue;
    if (a.y + a.h / 2 >= player.y - player.h / 2) {
      gameState = 'gameover';
    }
  }

  // remove dead aliens from logic but keep for display
  let aliveCount = aliens.filter(a => a.alive).length;
  if (aliveCount === 0) {
    level++;
    // recreate aliens for next level
    alienRows = min(6, alienRows + 1);
    createAlienGrid();
    alienMoveInterval = max(8, alienMoveInterval - 6);
  }

  // draw HUD
  drawHUD();
}

function drawStartScreen() {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(36);
  text('SPACE INVADERS', width / 2, height / 2 - 60);
  textSize(16);
  text('Premi SPACE per sparare, frecce / A D per muovere', width / 2, height / 2 - 20);
  text('Clicca o premi ENTER per iniziare', width / 2, height / 2 + 10);
  textSize(14);
  text('Score: ' + score + '   Lives: ' + lives + '   Level: ' + level, width / 2, height / 2 + 60);
}

function drawGameOver() {
  fill(255, 40, 40);
  textAlign(CENTER, CENTER);
  textSize(48);
  text('GAME OVER', width / 2, height / 2 - 20);
  textSize(20);
  text('Punteggio: ' + score, width / 2, height / 2 + 20);
  textSize(14);
  text('Clicca per ricominciare', width / 2, height / 2 + 60);
}

function drawHUD() {
  fill(255);
  textSize(14);
  textAlign(LEFT, TOP);
  text('Score: ' + score, 10, 10);
  text('Lives: ' + lives, 10, 30);
  text('Level: ' + level, 10, 50);
}

function keyPressed() {
  if (gameState === 'start' && (key === 'Enter' || key === ' ')) {
    // enable audio on browsers that require user gesture
    if (typeof userStartAudio === 'function') userStartAudio();
    gameState = 'playing';
    return;
  }

  if (gameState === 'gameover') {
    if (key === ' ' || key === 'Enter') {
      level = 1;
      initGame();
      if (typeof userStartAudio === 'function') userStartAudio();
      gameState = 'start';
    }
    return;
  }

  if (gameState === 'playing') {
    if (key === ' ' ) {
      player.shoot();
    }
  }
}

function mousePressed() {
  if (gameState === 'start') {
    if (typeof userStartAudio === 'function') userStartAudio();
    gameState = 'playing';
    return;
  }
  if (gameState === 'gameover') {
    level = 1;
    initGame();
    if (typeof userStartAudio === 'function') userStartAudio();
    gameState = 'start';
  }
}

function moveAliens() {
  // determine if any alien is at edge
  let leftMost = Infinity;
  let rightMost = -Infinity;
  for (let a of aliens) {
    if (!a.alive) continue;
    leftMost = min(leftMost, a.x - a.w / 2);
    rightMost = max(rightMost, a.x + a.w / 2);
  }

  let hitEdge = false;
  if (alienDirection === 1 && rightMost + 10 >= width) hitEdge = true;
  if (alienDirection === -1 && leftMost - 10 <= 0) hitEdge = true;

  if (hitEdge) {
    for (let a of aliens) {
      a.y += alienDropAmount;
    }
    alienDirection *= -1;
  } else {
    for (let a of aliens) {
      a.x += alienDirection * 12;
    }
  }
}

function alienShoot() {
  // pick a random alive alien from the bottom of a random column
  let cols = {};
  for (let a of aliens) {
    if (!a.alive) continue;
    if (!cols[a.c]) cols[a.c] = [];
    cols[a.c].push(a);
  }
  let available = Object.values(cols).filter(arr => arr.length > 0);
  if (available.length === 0) return;
  let arr = random(available);
  // choose bottom-most in that column
  let shooter = arr.reduce((acc, cur) => (cur.y > acc.y ? cur : acc), arr[0]);
  bullets.push(new Bullet(shooter.x, shooter.y + shooter.h / 2 + 6, 5, 'alien'));
}

function playShot() {
  shotOsc.freq(1000);
  shotOsc.amp(0.12, 0.01);
  shotOsc.amp(0, 0.12);
}

function playExplosion() {
  explOsc.freq(random(120, 300));
  explOsc.amp(0.18, 0.01);
  explOsc.amp(0, 0.2);
}

class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 40;
    this.h = 16;
    this.speed = 5.5;
    this.shootCooldown = 0;
    this.cooldownMax = 12;
  }

  update() {
    if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) {
      this.x -= this.speed;
    }
    if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) {
      this.x += this.speed;
    }
    this.x = constrain(this.x, this.w / 2, width - this.w / 2);
    if (this.shootCooldown > 0) this.shootCooldown--;
  }

  show() {
    fill(0, 180, 255);
    rect(this.x, this.y, this.w, this.h, 6);
    // turret
    fill(200);
    rect(this.x, this.y - 10, this.w / 3, 6, 3);
  }

  shoot() {
    if (this.shootCooldown > 0) return;
    bullets.push(new Bullet(this.x, this.y - this.h / 2 - 6, -8, 'player'));
    this.shootCooldown = this.cooldownMax;
    playShot();
  }

  hits(bullet) {
    return (bullet.x > this.x - this.w / 2 && bullet.x < this.x + this.w / 2 && bullet.y > this.y - this.h / 2 && bullet.y < this.y + this.h / 2);
  }
}

class Bullet {
  constructor(x, y, speed, owner) {
    this.x = x;
    this.y = y;
    this.r = 4;
    this.speed = speed; // negative = up
    this.owner = owner; // 'player' or 'alien'
  }

  update() {
    this.y += this.speed;
  }

  show() {
    if (this.owner === 'player') fill(255, 220, 0);
    else fill(255, 80, 80);
    ellipse(this.x, this.y, this.r * 2);
  }

  offscreen() {
    return this.y < -10 || this.y > height + 10;
  }
}

class Alien {
  constructor(x, y, r, c) {
    this.x = x;
    this.y = y;
    this.w = 28;
    this.h = 18;
    this.alive = true;
    this.r = r;
    this.c = c;
    this.phase = int(random(0,2));
  }

  show() {
    if (!this.alive) {
      // small wreck
      fill(80);
      rect(this.x, this.y, this.w * 0.6, this.h * 0.4);
      return;
    }
    push();
    translate(this.x, this.y);
    fill(100, 250 - this.r * 30, 150 + this.r * 10);
    // simple invader shape
    rect(0, 0, this.w, this.h, 4);
    fill(0);
    ellipse(-6, -2, 6, 6);
    ellipse(6, -2, 6, 6);
    pop();
  }

  hits(bullet) {
    if (!this.alive) return false;
    return (bullet.x > this.x - this.w / 2 && bullet.x < this.x + this.w / 2 && bullet.y > this.y - this.h / 2 && bullet.y < this.y + this.h / 2);
  }
}

// create or recreate the alien grid based on current width/height
function createAlienGrid() {
  aliens = [];
  let margin = min(80, width * 0.08);
  let gridWidth = width - margin * 2;
  let cellW = gridWidth / alienCols;
  let startX = margin + cellW / 2;
  let startY = max(48, height * 0.08);

  for (let r = 0; r < alienRows; r++) {
    for (let c = 0; c < alienCols; c++) {
      let x = startX + c * cellW;
      let y = startY + r * 36;
      aliens.push(new Alien(x, y, r, c));
    }
  }
  // reposition player near bottom center
  if (player) {
    player.x = width / 2;
    player.y = height - max(36, height * 0.07);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  // recreate or reposition game elements to fit new size
  createAlienGrid();
}

