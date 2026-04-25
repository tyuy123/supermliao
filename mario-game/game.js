const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const coinsElement = document.getElementById('coins');
const timeElement = document.getElementById('time');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const winScreen = document.getElementById('winScreen');
const finalScoreElement = document.getElementById('finalScore');
const winScoreElement = document.getElementById('winScore');

const TILE_SIZE = 32;
const GRAVITY = 0.5;
const JUMP_FORCE = -12;
const MOVE_SPEED = 4;
const RUN_SPEED = 6;
const ENEMY_SPEED = 1.5;

const GameState = {
    START: 'start',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAMEOVER: 'gameover',
    WIN: 'win'
};

let gameState = GameState.START;
let score = 0;
let coins = 0;
let gameTime = 400;
let lastTime = 0;
let timeAccumulator = 0;
let camera = { x: 0, y: 0 };

const keys = {};

let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(frequency, duration, type = 'square', volume = 0.3) {
    if (!audioCtx) return;
    
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + duration);
}

function playJumpSound() {
    playSound(600, 0.1, 'square', 0.2);
    setTimeout(() => playSound(800, 0.1, 'square', 0.2), 50);
}

function playCoinSound() {
    playSound(988, 0.1, 'square', 0.2);
    setTimeout(() => playSound(1318, 0.15, 'square', 0.2), 50);
}

function playStompSound() {
    playSound(200, 0.1, 'square', 0.3);
    setTimeout(() => playSound(100, 0.15, 'square', 0.3), 50);
}

function playPowerUpSound() {
    playSound(400, 0.1, 'square', 0.2);
    setTimeout(() => playSound(500, 0.1, 'square', 0.2), 50);
    setTimeout(() => playSound(600, 0.1, 'square', 0.2), 100);
    setTimeout(() => playSound(800, 0.15, 'square', 0.2), 150);
}

function playGameOverSound() {
    playSound(400, 0.2, 'square', 0.3);
    setTimeout(() => playSound(300, 0.2, 'square', 0.3), 200);
    setTimeout(() => playSound(200, 0.3, 'square', 0.3), 400);
}

function playWinSound() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
        setTimeout(() => playSound(freq, 0.2, 'square', 0.2), i * 150);
    });
}

function playBumpSound() {
    playSound(150, 0.1, 'square', 0.2);
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 28;
        this.height = 32;
        this.velX = 0;
        this.velY = 0;
        this.onGround = false;
        this.facingRight = true;
        this.big = false;
        this.canShoot = false;
        this.invincible = false;
        this.invincibleTime = 0;
        this.shootCooldown = 0;
    }

    update() {
        const speed = keys['ShiftLeft'] || keys['ShiftRight'] ? RUN_SPEED : MOVE_SPEED;
        
        if (keys['ArrowLeft'] || keys['KeyA']) {
            this.velX = -speed;
            this.facingRight = false;
        } else if (keys['ArrowRight'] || keys['KeyD']) {
            this.velX = speed;
            this.facingRight = true;
        } else {
            this.velX = 0;
        }

        if ((keys['ArrowUp'] || keys['KeyW'] || keys['Space']) && this.onGround) {
            this.velY = JUMP_FORCE;
            this.onGround = false;
            playJumpSound();
        }

        if (this.shootCooldown > 0) {
            this.shootCooldown--;
        }
        
        if ((keys['KeyX'] || keys['KeyZ']) && this.shootCooldown <= 0) {
            this.shoot();
            this.shootCooldown = 15;
        }

        this.velY += GRAVITY;
        
        if (this.velY > 15) {
            this.velY = 15;
        }

        this.x += this.velX;
        this.handleHorizontalCollision();
        
        this.y += this.velY;
        this.handleVerticalCollision();

        if (this.x < 0) this.x = 0;
        
        if (this.y > canvas.height + 100) {
            this.die();
        }

        if (this.invincible) {
            this.invincibleTime -= 16;
            if (this.invincibleTime <= 0) {
                this.invincible = false;
            }
        }

        this.updateCamera();
    }

    handleHorizontalCollision() {
        const tiles = this.getCollidingTiles();
        for (const tile of tiles) {
            if (!tile || !tile.solid) continue;
            
            if (this.velX > 0) {
                this.x = tile.x - this.width;
                this.velX = 0;
            } else if (this.velX < 0) {
                this.x = tile.x + TILE_SIZE;
                this.velX = 0;
            }
        }
    }

    handleVerticalCollision() {
        const tiles = this.getCollidingTiles();
        this.onGround = false;
        
        for (const tile of tiles) {
            if (!tile || !tile.solid) continue;
            
            if (this.velY > 0) {
                this.y = tile.y - this.height;
                this.velY = 0;
                this.onGround = true;
            } else if (this.velY < 0) {
                this.y = tile.y + TILE_SIZE;
                this.velY = 0;
                this.hitBlock(tile);
            }
        }
    }

    getCollidingTiles() {
        const tiles = [];
        const left = Math.floor(this.x / TILE_SIZE);
        const right = Math.floor((this.x + this.width - 1) / TILE_SIZE);
        const top = Math.floor(this.y / TILE_SIZE);
        const bottom = Math.floor((this.y + this.height - 1) / TILE_SIZE);
        
        for (let y = top; y <= bottom; y++) {
            for (let x = left; x <= right; x++) {
                if (y >= 0 && y < level.length && x >= 0 && x < level[0].length) {
                    tiles.push(tilesMap[level[y][x]] ? 
                        { ...tilesMap[level[y][x]], x: x * TILE_SIZE, y: y * TILE_SIZE, gridX: x, gridY: y } : null);
                }
            }
        }
        return tiles;
    }

    hitBlock(tile) {
        if (tile.type === 'question') {
            this.activateQuestionBlock(tile.gridX, tile.gridY);
        } else if (tile.type === 'brick') {
            const questionGridY = tile.gridY - 1;
            if (questionGridY >= 0 && level[questionGridY][tile.gridX] === 3) {
                this.activateQuestionBlock(tile.gridX, questionGridY);
            }
            
            if (this.big) {
                level[tile.gridY][tile.gridX] = 0;
                addScore(50);
                playBumpSound();
            } else {
                playBumpSound();
            }
        }
    }

    activateQuestionBlock(gridX, gridY) {
        level[gridY][gridX] = 0;
        const tileX = gridX * TILE_SIZE;
        const tileY = gridY * TILE_SIZE;
        
        const rand = Math.random();
        if (rand < 0.6) {
            createCoin(tileX + 4, tileY - TILE_SIZE);
            addScore(100);
            addCoin();
            playCoinSound();
        } else if (rand < 0.8) {
            createMushroom(tileX, tileY - TILE_SIZE);
            addScore(1000);
            playPowerUpSound();
        } else {
            if (this.big) {
                createFlower(tileX, tileY - TILE_SIZE);
                addScore(1000);
                playPowerUpSound();
            } else {
                createMushroom(tileX, tileY - TILE_SIZE);
                addScore(1000);
                playPowerUpSound();
            }
        }
    }

    grow() {
        if (!this.big) {
            this.big = true;
            this.height = 48;
            this.y -= 16;
        }
    }

    getFlower() {
        this.canShoot = true;
    }

    shoot() {
        if (this.canShoot) {
            const direction = this.facingRight ? 1 : -1;
            fireballs.push(new Fireball(this.x + (this.facingRight ? this.width : 0), this.y + this.height / 2, direction));
        }
    }

    die() {
        if (this.invincible) return;
        
        if (this.big) {
            this.big = false;
            this.canShoot = false;
            this.invincible = true;
            this.invincibleTime = 2000;
            this.height = 32;
            this.y += 16;
        } else {
            gameOver();
        }
    }

    updateCamera() {
        const targetX = this.x - canvas.width / 2 + this.width / 2;
        camera.x = Math.max(0, Math.min(targetX, level[0].length * TILE_SIZE - canvas.width));
    }

    draw() {
        if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) return;
        
        const x = this.x - camera.x;
        const y = this.y;
        
        ctx.save();
        if (!this.facingRight) {
            ctx.translate(x + this.width, y);
            ctx.scale(-1, 1);
        } else {
            ctx.translate(x, y);
        }
        
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(4, 0, 20, 8);
        ctx.fillRect(0, 8, 28, 4);
        
        ctx.fillStyle = '#FFE0C0';
        ctx.fillRect(4, 12, 20, 8);
        ctx.fillRect(4, 20, 4, 8);
        ctx.fillRect(20, 20, 4, 8);
        
        ctx.fillStyle = '#0000FF';
        ctx.fillRect(8, 20, 12, 8);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(16, 14, 4, 4);
        
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(16, 20, 8, 4);
        
        ctx.restore();
    }
}

class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 28;
        this.height = 28;
        this.velX = -ENEMY_SPEED;
        this.velY = 0;
        this.dead = false;
        this.type = 'goomba';
    }

    update() {
        if (this.dead) return;
        
        this.velY += GRAVITY;
        if (this.velY > 15) this.velY = 15;
        
        this.x += this.velX;
        this.y += this.velY;
        
        this.handleCollisions();
    }

    handleCollisions() {
        const bottom = Math.floor((this.y + this.height) / TILE_SIZE);
        const left = Math.floor(this.x / TILE_SIZE);
        const right = Math.floor((this.x + this.width - 1) / TILE_SIZE);
        const top = Math.floor(this.y / TILE_SIZE);
        
        for (let x = left; x <= right; x++) {
            if (bottom >= 0 && bottom < level.length && x >= 0 && x < level[0].length) {
                const tile = tilesMap[level[bottom][x]];
                if (tile && tile.solid) {
                    this.y = bottom * TILE_SIZE - this.height;
                    this.velY = 0;
                }
            }
        }
        
        for (let y = top; y <= bottom; y++) {
            if (y >= 0 && y < level.length) {
                const leftTile = tilesMap[level[y][left]];
                const rightTile = tilesMap[level[y][right]];
                
                if (leftTile && leftTile.solid) {
                    this.x = (left + 1) * TILE_SIZE;
                    this.velX = -this.velX;
                }
                if (rightTile && rightTile.solid) {
                    this.x = right * TILE_SIZE - this.width;
                    this.velX = -this.velX;
                }
            }
        }
        
        if (this.x < 0 || this.x > level[0].length * TILE_SIZE - this.width) {
            this.velX = -this.velX;
        }
    }

    die() {
        this.dead = true;
        addScore(200);
        playStompSound();
    }

    draw() {
        if (this.dead) return;
        
        const x = this.x - camera.x;
        const y = this.y;
        
        if (x < -this.width || x > canvas.width) return;
        
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.ellipse(x + 14, y + 14, 14, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#F5DEB3';
        ctx.fillRect(x + 4, y + 16, 20, 12);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 6, y + 8, 6, 8);
        ctx.fillRect(x + 16, y + 8, 6, 8);
        
        ctx.fillStyle = '#FFF';
        ctx.fillRect(x + 8, y + 10, 2, 2);
        ctx.fillRect(x + 18, y + 10, 2, 2);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 4, y + 24, 8, 4);
        ctx.fillRect(x + 16, y + 24, 8, 4);
    }
}

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 24;
        this.height = 24;
        this.velY = -8;
        this.collected = false;
        this.animFrame = 0;
    }

    update() {
        this.velY += 0.4;
        this.y += this.velY;
        this.animFrame++;
    }

    draw() {
        const x = this.x - camera.x + 4;
        const y = this.y;
        
        if (x < -this.width || x > canvas.width) return;
        
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.ellipse(x + 12, y + 12, 10, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFA500';
        ctx.fillRect(x + 6, y + 6, 12, 12);
    }
}

class Mushroom {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 28;
        this.height = 28;
        this.velX = 2;
        this.velY = 0;
        this.collected = false;
    }

    update() {
        this.velY += GRAVITY;
        if (this.velY > 15) this.velY = 15;
        
        this.x += this.velX;
        this.y += this.velY;
        
        this.handleCollisions();
    }

    handleCollisions() {
        const bottom = Math.floor((this.y + this.height) / TILE_SIZE);
        const left = Math.floor(this.x / TILE_SIZE);
        const right = Math.floor((this.x + this.width - 1) / TILE_SIZE);
        const top = Math.floor(this.y / TILE_SIZE);
        
        for (let x = left; x <= right; x++) {
            if (bottom >= 0 && bottom < level.length && x >= 0 && x < level[0].length) {
                const tile = tilesMap[level[bottom][x]];
                if (tile && tile.solid) {
                    this.y = bottom * TILE_SIZE - this.height;
                    this.velY = 0;
                }
            }
        }
        
        for (let y = top; y <= bottom; y++) {
            if (y >= 0 && y < level.length) {
                const leftTile = tilesMap[level[y][left]];
                const rightTile = tilesMap[level[y][right]];
                
                if (leftTile && leftTile.solid) {
                    this.x = (left + 1) * TILE_SIZE;
                    this.velX = -this.velX;
                }
                if (rightTile && rightTile.solid) {
                    this.x = right * TILE_SIZE - this.width;
                    this.velX = -this.velX;
                }
            }
        }
    }

    draw() {
        const x = this.x - camera.x;
        const y = this.y;
        
        if (x < -this.width || x > canvas.width) return;
        
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.arc(x + 14, y + 14, 14, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 6, y + 6, 6, 6);
        ctx.fillRect(x + 16, y + 6, 6, 6);
        ctx.fillRect(x + 11, y + 16, 6, 6);
    }
}

class Flower {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 28;
        this.height = 28;
        this.collected = false;
        this.animFrame = 0;
    }

    update() {
        this.animFrame++;
    }

    draw() {
        const x = this.x - camera.x;
        const y = this.y;
        
        if (x < -this.width || x > canvas.width) return;
        
        ctx.fillStyle = '#00FF00';
        ctx.fillRect(x + 10, y + 16, 8, 12);
        
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.arc(x + 14, y + 10, 10, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 10, y + 6, 8, 8);
    }
}

class Fireball {
    constructor(x, y, direction) {
        this.x = x;
        this.y = y;
        this.width = 12;
        this.height = 12;
        this.velX = direction * 8;
        this.velY = -4;
        this.active = true;
        this.animFrame = 0;
    }

    update() {
        this.velY += GRAVITY * 0.5;
        this.x += this.velX;
        this.y += this.velY;
        this.animFrame++;
        
        this.handleCollisions();
        
        if (this.x < 0 || this.x > level[0].length * TILE_SIZE || this.y > canvas.height) {
            this.active = false;
        }
    }

    handleCollisions() {
        const gridX = Math.floor((this.x + this.width / 2) / TILE_SIZE);
        const gridY = Math.floor((this.y + this.height / 2) / TILE_SIZE);
        
        if (gridY >= 0 && gridY < level.length && gridX >= 0 && gridX < level[0].length) {
            const tile = tilesMap[level[gridY][gridX]];
            if (tile && tile.solid) {
                this.active = false;
            }
        }
    }

    draw() {
        const x = this.x - camera.x;
        const y = this.y;
        
        if (x < -this.width || x > canvas.width) return;
        
        const colors = ['#FF0000', '#FF6600', '#FFCC00'];
        const colorIndex = Math.floor(this.animFrame / 5) % colors.length;
        ctx.fillStyle = colors[colorIndex];
        ctx.beginPath();
        ctx.arc(x + 6, y + 6, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFFF00';
        ctx.beginPath();
        ctx.arc(x + 6, y + 6, 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Flag {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 320;
        this.flagY = y;
        this.flagMoving = false;
    }

    update() {
        if (this.flagMoving && this.flagY < this.y + 200) {
            this.flagY += 5;
        }
    }

    draw() {
        const x = this.x - camera.x;
        const y = this.y;
        
        if (x < -this.width || x > canvas.width) return;
        
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(x + 2, y, 4, this.height);
        
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.moveTo(x + 6, this.flagY);
        ctx.lineTo(x + 36, this.flagY + 16);
        ctx.lineTo(x + 6, this.flagY + 32);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(x + 4, y, 8, 0, Math.PI * 2);
        ctx.fill();
    }
}

const tilesMap = {
    0: null,
    1: { type: 'ground', solid: true, color: '#8B4513' },
    2: { type: 'brick', solid: true, color: '#FFB852' },
    3: { type: 'question', solid: true, color: '#FFD800' },
    4: { type: 'pipe-top', solid: true, color: '#00AA00' },
    5: { type: 'pipe-body', solid: true, color: '#00AA00' },
    6: { type: 'cloud', solid: false, color: '#FFFFFF' },
    7: { type: 'bush', solid: false, color: '#00AA00' }
};

const level = [
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,6,6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,6,6,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,0,0,0,6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,0,0,0,6,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,3,3,3,0,0,0,0,0,0,0,0,0,0,0,3,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,2,2,2,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
];

let player;
let enemies = [];
let collectibles = [];
let fireballs = [];
let flag;

function initGame() {
    player = new Player(64, 400);
    
    enemies = [];
    enemies.push(new Enemy(800, 448));
    enemies.push(new Enemy(1200, 448));
    enemies.push(new Enemy(1600, 448));
    enemies.push(new Enemy(2000, 448));
    enemies.push(new Enemy(2400, 448));
    enemies.push(new Enemy(2800, 448));
    enemies.push(new Enemy(3200, 448));
    enemies.push(new Enemy(3600, 448));
    enemies.push(new Enemy(4000, 448));
    enemies.push(new Enemy(4400, 448));
    
    collectibles = [];
    fireballs = [];
    
    flag = new Flag(2900, 192);
    
    score = 0;
    coins = 0;
    gameTime = 400;
    camera = { x: 0, y: 0 };
    timeAccumulator = 0;
    
    updateUI();
}

function createCoin(x, y) {
    collectibles.push(new Coin(x, y));
}

function createMushroom(x, y) {
    collectibles.push(new Mushroom(x, y));
}

function createFlower(x, y) {
    collectibles.push(new Flower(x, y));
}

function addScore(points) {
    score += points;
    updateUI();
}

function addCoin() {
    coins++;
    updateUI();
}

function updateUI() {
    scoreElement.textContent = score;
    coinsElement.textContent = coins;
    timeElement.textContent = gameTime;
}

function update(deltaTime) {
    if (gameState !== GameState.PLAYING) return;
    
    timeAccumulator += deltaTime;
    if (timeAccumulator >= 1000) {
        gameTime--;
        timeAccumulator = 0;
        if (gameTime <= 0) {
            gameOver();
        }
        updateUI();
    }
    
    player.update();
    
    for (const enemy of enemies) {
        enemy.update();
    }
    
    for (let i = collectibles.length - 1; i >= 0; i--) {
        collectibles[i].update();
        if (collectibles[i].y > canvas.height) {
            collectibles.splice(i, 1);
        }
    }
    
    for (let i = fireballs.length - 1; i >= 0; i--) {
        fireballs[i].update();
        if (!fireballs[i].active) {
            fireballs.splice(i, 1);
        }
    }
    
    checkCollectibleCollisions();
    checkEnemyCollisions();
    checkFireballCollisions();
    checkFlagCollision();
}

function checkCollectibleCollisions() {
    for (let i = collectibles.length - 1; i >= 0; i--) {
        const item = collectibles[i];
        
        if (player.x < item.x + item.width &&
            player.x + player.width > item.x &&
            player.y < item.y + item.height &&
            player.y + player.height > item.y) {
            
            if (item instanceof Coin) {
                addScore(100);
                addCoin();
                playCoinSound();
                collectibles.splice(i, 1);
            } else if (item instanceof Mushroom) {
                player.grow();
                addScore(1000);
                playPowerUpSound();
                collectibles.splice(i, 1);
            } else if (item instanceof Flower) {
                player.getFlower();
                addScore(1000);
                playPowerUpSound();
                collectibles.splice(i, 1);
            }
        }
    }
}

function checkFireballCollisions() {
    for (let i = fireballs.length - 1; i >= 0; i--) {
        const fireball = fireballs[i];
        
        for (const enemy of enemies) {
            if (enemy.dead) continue;
            
            if (fireball.x < enemy.x + enemy.width &&
                fireball.x + fireball.width > enemy.x &&
                fireball.y < enemy.y + enemy.height &&
                fireball.y + fireball.height > enemy.y) {
                
                enemy.die();
                fireball.active = false;
                break;
            }
        }
    }
}

function checkEnemyCollisions() {
    for (const enemy of enemies) {
        if (enemy.dead) continue;
        
        if (player.x < enemy.x + enemy.width &&
            player.x + player.width > enemy.x &&
            player.y < enemy.y + enemy.height &&
            player.y + player.height > enemy.y) {
            
            if (player.velY > 0 && player.y + player.height - 10 < enemy.y + enemy.height / 2) {
                enemy.die();
                player.velY = -8;
            } else {
                player.die();
            }
        }
    }
}

function checkFlagCollision() {
    if (player.x + player.width > flag.x &&
        player.x < flag.x + flag.width &&
        player.y + player.height > flag.y) {
        
        if (!flag.flagMoving) {
            flag.flagMoving = true;
            addScore(1000);
            playWinSound();
            setTimeout(() => {
                winGame();
            }, 3000);
        }
    }
}

function draw() {
    ctx.fillStyle = '#5C94FC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    drawLevel();
    
    if (gameState !== GameState.PLAYING) return;
    
    for (const collectible of collectibles) {
        collectible.draw();
    }
    
    if (flag) {
        flag.draw();
    }
    
    for (const enemy of enemies) {
        enemy.draw();
    }
    
    for (const fireball of fireballs) {
        fireball.draw();
    }
    
    if (player) {
        player.draw();
    }
}

function drawLevel() {
    const startX = Math.floor(camera.x / TILE_SIZE);
    const endX = Math.ceil((camera.x + canvas.width) / TILE_SIZE);
    
    for (let y = 0; y < level.length; y++) {
        for (let x = startX; x <= endX; x++) {
            if (x >= 0 && x < level[0].length) {
                const tile = tilesMap[level[y][x]];
                if (tile) {
                    drawTile(tile, x, y);
                }
            }
        }
    }
}

function drawTile(tile, gridX, gridY) {
    const x = gridX * TILE_SIZE - camera.x;
    const y = gridY * TILE_SIZE;
    
    if (x < -TILE_SIZE || x > canvas.width) return;
    
    switch (tile.type) {
        case 'ground':
            ctx.fillStyle = tile.color;
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = '#5D4037';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
            break;
            
        case 'brick':
            ctx.fillStyle = tile.color;
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = '#8B4513';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, y + TILE_SIZE / 2);
            ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE / 2);
            ctx.moveTo(x + TILE_SIZE / 2, y);
            ctx.lineTo(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
            ctx.moveTo(x + TILE_SIZE / 4, y + TILE_SIZE / 2);
            ctx.lineTo(x + TILE_SIZE / 4, y + TILE_SIZE);
            ctx.moveTo(x + TILE_SIZE * 3 / 4, y + TILE_SIZE / 2);
            ctx.lineTo(x + TILE_SIZE * 3 / 4, y + TILE_SIZE);
            ctx.stroke();
            break;
            
        case 'question':
            ctx.fillStyle = tile.color;
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = '#FF8C00';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#FFF';
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
            break;
            
        case 'pipe-top':
            ctx.fillStyle = tile.color;
            ctx.fillRect(x - 4, y, TILE_SIZE + 8, TILE_SIZE / 2);
            ctx.fillRect(x, y + TILE_SIZE / 2, TILE_SIZE, TILE_SIZE / 2);
            ctx.fillStyle = '#00CC00';
            ctx.fillRect(x - 2, y + 2, TILE_SIZE + 4, TILE_SIZE / 2 - 4);
            ctx.fillRect(x + 2, y + TILE_SIZE / 2 + 2, TILE_SIZE - 4, TILE_SIZE / 2 - 4);
            break;
            
        case 'pipe-body':
            ctx.fillStyle = tile.color;
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#00CC00';
            ctx.fillRect(x + 2, y, TILE_SIZE - 4, TILE_SIZE);
            ctx.fillStyle = '#008800';
            ctx.fillRect(x + 6, y, 2, TILE_SIZE);
            ctx.fillRect(x + TILE_SIZE - 8, y, 2, TILE_SIZE);
            break;
            
        case 'cloud':
            ctx.fillStyle = tile.color;
            ctx.beginPath();
            ctx.arc(x + 8, y + 20, 12, 0, Math.PI * 2);
            ctx.arc(x + 16, y + 16, 16, 0, Math.PI * 2);
            ctx.arc(x + 24, y + 20, 12, 0, Math.PI * 2);
            ctx.fill();
            break;
    }
}

function gameLoop(timestamp) {
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    
    update(deltaTime);
    draw();
    
    requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameState = GameState.GAMEOVER;
    finalScoreElement.textContent = score;
    gameOverScreen.classList.remove('hidden');
    playGameOverSound();
}

function winGame() {
    gameState = GameState.WIN;
    winScoreElement.textContent = score;
    winScreen.classList.remove('hidden');
    playWinSound();
}

function startGame() {
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    winScreen.classList.add('hidden');
    initAudio();
    initGame();
    gameState = GameState.PLAYING;
}

document.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    
    if (gameState === GameState.START || 
        gameState === GameState.GAMEOVER || 
        gameState === GameState.WIN) {
        startGame();
    }
    
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

requestAnimationFrame(gameLoop);