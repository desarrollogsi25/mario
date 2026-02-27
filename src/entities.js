import { Physics } from './physics.js';
import { drawSpriteObj } from './sprites.js';

export class Entity {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.vx = 0;
        this.vy = 0;
        this.isAlive = true;
    }

    update(dt, level) {
        this.vy += Physics.gravity * dt;

        // Horizontal movement
        this.x += this.vx * dt;

        // Vertical movement
        const nextY = this.y + this.vy * dt;

        // Check ground collision (falling down)
        if (this.vy > 0) {
            const leftSide = this.x + 2;
            const rightSide = this.x + this.width - 2;
            const bottom = nextY + this.height;

            const tileBelow = level.getTileAt(leftSide, bottom) || level.getTileAt(rightSide, bottom);

            if (tileBelow && tileBelow !== 0) {
                this.vy = 0;
                this.y = (Math.floor(bottom / level.tileSize)) * level.tileSize - this.height;
            } else {
                this.y = nextY;
            }
        } else {
            this.y = nextY;
        }

        // Hard floor fallback (Row 11 is floor -> 440px)
        if (this.y + this.height > 440) {
            this.y = 440 - this.height;
            this.vy = 0;
        }
    }
}

export class Goomba extends Entity {
    constructor(x, y) {
        super(x, y, 32, 32);
        this.vx = -100;
        this.color = '#8b4513';
    }

    update(dt, level) {
        super.update(dt, level);

        // Bounce off walls
        const leftSide = this.x;
        const rightSide = this.x + this.width;
        if (level.getTileAt(leftSide, this.y + 16) || level.getTileAt(rightSide, this.y + 16)) {
            this.vx *= -1;
        }
    }

    collidedWithMario(mario) {
        if (mario.vy > 0 && mario.y + mario.height < this.y + 20) {
            this.isAlive = false;
            mario.vy = -300;
            return "stomped";
        } else {
            return "damaged";
        }
    }

    render(ctx) {
        const frame = Math.floor(Date.now() / 200) % 2 + 1;
        drawSpriteObj(ctx, `goomba_${frame}`, this.x, this.y, this.width, this.height, false);
    }
}

export class Mushroom extends Entity {
    constructor(x, y) {
        super(x, y + 40, 30, 30); // Start inside the block
        this.vx = 0;
        this.vy = -50;
        this.isSpawning = true;
        this.spawnTargetY = y;
    }

    update(dt, level) {
        if (this.isSpawning) {
            this.y += this.vy * dt;
            if (this.y <= this.spawnTargetY - this.height) {
                this.y = this.spawnTargetY - this.height;
                this.isSpawning = false;
                this.vx = 120;
            }
            return;
        }

        super.update(dt, level);
        // Add wall bounce similar to Goomba
        if (level.getTileAt(this.x, this.y + 15) || level.getTileAt(this.x + this.width, this.y + 15)) {
            this.vx *= -1;
        }
    }

    render(ctx) {
        drawSpriteObj(ctx, 'mushroom', this.x, this.y, this.width, this.height, false);
    }
}

export class FireFlower extends Entity {
    constructor(x, y) {
        super(x, y + 40, 30, 30);
        this.vy = -50;
        this.isSpawning = true;
        this.spawnTargetY = y;
    }

    update(dt, level) {
        if (this.isSpawning) {
            this.y += this.vy * dt;
            if (this.y <= this.spawnTargetY - this.height) {
                this.y = this.spawnTargetY - this.height;
                this.isSpawning = false;
                this.vy = 0;
            }
            return;
        }
    }

    render(ctx) {
        drawSpriteObj(ctx, 'flower', this.x, this.y, this.width, this.height, false);
    }
}

export class Star extends Entity {
    constructor(x, y) {
        super(x, y + 40, 30, 30);
        this.vx = 0;
        this.vy = -50;
        this.isSpawning = true;
        this.spawnTargetY = y;
    }

    update(dt, level) {
        if (this.isSpawning) {
            this.y += this.vy * dt;
            if (this.y <= this.spawnTargetY - this.height) {
                this.y = this.spawnTargetY - this.height;
                this.isSpawning = false;
                this.vx = 150;
                this.vy = -300; // Initial bounce
            }
            return;
        }

        super.update(dt, level);
        // Bounce on ground
        if (this.y + this.height >= 400) {
            this.vy = -400;
        }
        if (level.getTileAt(this.x, this.y + 15) || level.getTileAt(this.x + this.width, this.y + 15)) {
            this.vx *= -1;
        }
    }

    render(ctx) {
        drawSpriteObj(ctx, 'star', this.x, this.y, this.width, this.height, false);
    }
}

export class Fireball extends Entity {
    constructor(x, y, dir) {
        super(x, y, 16, 16);
        this.vx = dir * 500;
        this.vy = 200;
    }

    update(dt, level) {
        this.vy += Physics.gravity * dt * 0.5;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Bounce on ground
        if (this.y + this.height > 400) {
            this.y = 400 - this.height;
            this.vy = -300;
        }

        // Hit wall -> die
        const side = this.vx > 0 ? this.x + this.width : this.x;
        if (level.getTileAt(side, this.y + 8)) {
            this.isAlive = false;
        }
    }

    render(ctx) {
        ctx.fillStyle = '#e67e22';
        ctx.beginPath();
        ctx.arc(this.x + 8, this.y + 8, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f1c40f';
        ctx.beginPath();
        ctx.arc(this.x + 8, this.y + 8, 4, 0, Math.PI * 2);
        ctx.fill();
    }
}

export class Koopa extends Entity {
    constructor(x, y) {
        super(x, y, 32, 48); // Koopas are taller
        this.vx = -80;
        this.isShell = false;
        this.shellSpeed = 0;
    }

    update(dt, level) {
        if (!this.isShell || (this.isShell && this.shellSpeed !== 0)) {
            super.update(dt, level);

            const side = this.vx > 0 ? this.x + this.width : this.x;
            if (level.getTileAt(side, this.y + 24)) {
                this.vx *= -1;
            }
        } else {
            // Shell static on ground - just gravity
            this.vy += Physics.gravity * dt;
            this.y += this.vy * dt;
            if (this.y + this.height > 400) {
                this.y = 400 - this.height;
                this.vy = 0;
            }
        }

        // Removed hard left boundary to allow wrap-around
    }

    collidedWithMario(mario) {
        if (mario.vy > 0 && mario.y + mario.height < this.y + 20) {
            // Stomp
            if (!this.isShell) {
                this.isShell = true;
                this.height = 32;
                this.y += 16;
                this.vx = 0;
                this.shellSpeed = 0;
            } else {
                if (this.shellSpeed === 0) {
                    this.shellSpeed = 400;
                    this.vx = (mario.x + mario.width / 2 < this.x + this.width / 2) ? 400 : -400;
                } else {
                    this.shellSpeed = 0;
                    this.vx = 0;
                }
            }
            mario.vy = -300;
            return "stomped";
        } else {
            if (this.isShell && this.shellSpeed === 0) {
                // Kick shell
                this.shellSpeed = 400;
                this.vx = (mario.x + mario.width / 2 < this.x + this.width / 2) ? 400 : -400;
                return "kicked";
            } else {
                return "damaged";
            }
        }
    }

    render(ctx) {
        if (this.isShell) {
            drawSpriteObj(ctx, 'koopa_shell', this.x, this.y, this.width, this.height, false);
        } else {
            const frame = Math.floor(Date.now() / 200) % 2 + 1;
            drawSpriteObj(ctx, `koopa_${frame}`, this.x, this.y, this.width, this.height, this.vx > 0);
        }
    }
}

export class PiranhaPlant extends Entity {
    constructor(x, y) {
        super(x, y, 32, 48); // Tall like koopa
        this.baseY = y; // Resting point inside pipe
        this.vy = -30;
        this.isEmerging = true;
        this.waitTime = 0;
    }

    update(dt, level) {
        // Piranha plant ignores standard physics and just moves vertically
        if (this.waitTime > 0) {
            this.waitTime -= dt;
            return;
        }

        if (this.isEmerging) {
            this.y += this.vy * dt;
            if (this.y <= this.baseY - 48) {
                this.y = this.baseY - 48; // Fully out
                this.isEmerging = false;
                this.waitTime = 1.5; // Stay out for 1.5 seconds
                this.vy = 30; // Change direction to go back in
            }
        } else {
            this.y += this.vy * dt;
            if (this.y >= this.baseY) {
                this.y = this.baseY; // Fully in
                this.isEmerging = true;
                this.waitTime = 2.0; // Stay in for 2 seconds
                this.vy = -30;
            }
        }
    }

    collidedWithMario(mario) {
        // No stomping piranha plants
        return "damaged";
    }

    render(ctx) {
        const frame = Math.floor(Date.now() / 200) % 2 + 1;
        drawSpriteObj(ctx, `piranha_${frame}`, this.x, this.y, this.width, this.height, false);
    }
}
