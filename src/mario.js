import { Physics } from './physics.js';
import { getCharacterSkin } from './player.js';
import { drawSpriteObj } from './sprites.js';
export class Mario {
    constructor(x, y, characterName = 'mario') {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.vx = 0;
        this.vy = 0;
        this.speed = 400;
        this.jumpForce = -450;
        this.isBig = false;
        this.isFire = false;
        this.isInvincible = false;
        this.invincibilityTimer = 0;
        this.isGrounded = false;
        this.keys = { left: false, right: false, jump: false, shoot: false };
        this.direction = 1;
        this.characterName = characterName;
        this.skin = getCharacterSkin(characterName);
        this.lives = 3;
    }

    update(dt, level) {
        // Horizontal movement with acceleration and skidding
        const maxSpeed = 350;
        const accel = 1200 * dt;
        const skidAccel = 2400 * dt;

        if (this.keys.left) {
            // Skidding (pressing opposite to movement)
            if (this.vx > 0) {
                this.vx -= skidAccel;
            } else {
                this.vx -= accel;
            }
            if (this.vx < -maxSpeed) this.vx = -maxSpeed;
            this.direction = -1;
        } else if (this.keys.right) {
            // Skidding
            if (this.vx < 0) {
                this.vx += skidAccel;
            } else {
                this.vx += accel;
            }
            if (this.vx > maxSpeed) this.vx = maxSpeed;
            this.direction = 1;
            // Friction when letting go
            if (this.isGrounded) {
                this.vx *= Physics.friction;
            } else {
                this.vx *= 0.95; // Less friction in the air
            }
            if (Math.abs(this.vx) < 10) this.vx = 0;
        }

        // Jump physics (variable jump height based on hold)
        if (this.keys.jump) {
            if (this.isGrounded) {
                this.vy = this.jumpForce;
                this.isGrounded = false;
                this.jumpTimer = 0.25; // can hold jump for 0.25s
            } else if (this.jumpTimer > 0) {
                // Counter gravity while holding jump for a floaty feel
                this.vy -= Physics.gravity * dt * 0.9;
                this.jumpTimer -= dt;
            }
        } else {
            this.jumpTimer = 0; // stop boosting
        }

        // Gravity
        this.vy += Physics.gravity * dt;
        if (this.vy > Physics.maxVelocityY) this.vy = Physics.maxVelocityY;

        // Invincibility timer
        if (this.invincibilityTimer > 0) {
            this.invincibilityTimer -= dt;
            if (this.invincibilityTimer <= 0) {
                this.isInvincible = false;
            }
        }

        // Apply velocities
        const nextX = this.x + this.vx * dt;
        const nextY = this.y + this.vy * dt;

        // Collision logic
        let onGround = false;

        // Horizontal collision
        const leftSide = nextX;
        const rightSide = nextX + this.width;
        const topSide = this.y;
        const bottomSide = this.y + this.height - 2;

        if (level.getTileAt(leftSide, topSide) || level.getTileAt(leftSide, bottomSide)) {
            this.vx = 0;
            this.x = (Math.floor(leftSide / level.tileSize) + 1) * level.tileSize;
        } else if (level.getTileAt(rightSide, topSide) || level.getTileAt(rightSide, bottomSide)) {
            this.vx = 0;
            this.x = (Math.floor(rightSide / level.tileSize)) * level.tileSize - this.width;
        } else {
            this.x = nextX;
        }

        // Vertical collision
        const hLeftSide = this.x + 2;
        const hRightSide = this.x + this.width - 2;
        const vTopSide = nextY;
        const vBottomSide = nextY + this.height;

        if (this.vy < 0) {
            const tile = level.getTileAt(hLeftSide, vTopSide) || level.getTileAt(hRightSide, vTopSide);
            if (tile) {
                this.vy = 0;
                this.y = (Math.floor(vTopSide / level.tileSize) + 1) * level.tileSize;
                const hitX = (level.getTileAt(hLeftSide, vTopSide)) ? hLeftSide : hRightSide;
                level.hitTile(hitX, vTopSide, this);
            } else {
                this.y = nextY;
            }
        } else {
            const tileBelow = level.getTileAt(hLeftSide, vBottomSide) || level.getTileAt(hRightSide, vBottomSide);
            if (tileBelow) {
                if (tileBelow === 9) { // Spike / Trap
                    this.takeDamage();
                }
                this.vy = 0;
                this.y = (Math.floor(vBottomSide / level.tileSize)) * level.tileSize - this.height;
                onGround = true;
            } else {
                this.y = nextY;
            }
        }

        this.isGrounded = onGround;
        // Removed hard limits to allow screen wrapping in main.js
    }

    grow() {
        if (!this.isBig) {
            this.isBig = true;
            this.height = 60;
            this.y -= 30;
        }
    }

    shrink() {
        if (this.isFire) {
            this.isFire = false;
        } else if (this.isBig) {
            this.isBig = false;
            this.height = 30;
        }
        this.isInvincible = true;
        this.invincibilityTimer = 2; // 2 seconds of recovery invincibility
    }

    takeDamage() {
        if (this.isInvincible) return;

        if (this.isFire) {
            this.isFire = false;
            this.isInvincible = true;
            this.invincibilityTimer = 2; // 2 seconds of recovery
        } else if (this.isBig) {
            this.isBig = false;
            this.height = 30;
            this.isInvincible = true;
            this.invincibilityTimer = 2;
        } else {
            // Apply 1 heart damage
            this.lives--;
            window.dispatchEvent(new CustomEvent('heartsUpdated', { detail: { lives: this.lives } }));

            if (this.lives <= 0) {
                window.dispatchEvent(new CustomEvent('marioDie'));
            } else {
                // Temporary invincibility on getting hit
                this.isInvincible = true;
                this.invincibilityTimer = 2;
                // Add physical pushback
                this.vy = -300;
                this.vx = (this.direction === 1 ? -200 : 200);
            }
        }
    }

    becomeFire() {
        this.grow();
        this.isFire = true;
    }

    becomeInvincible() {
        this.isInvincible = true;
        this.invincibilityTimer = 10; // Star lasts 10 seconds
    }

    shoot() {
        if (!this.isFire) return;
        window.dispatchEvent(new CustomEvent('shootFireball', {
            detail: { x: this.x + (this.direction === 1 ? this.width : -10), y: this.y + 20, dir: this.direction }
        }));
    }

    render(ctx) {
        if (this.isInvincible && Math.floor(Date.now() / 100) % 2 === 0) return; // Blinking

        let charBase = this.characterName;
        let spriteName;
        // Fallbacks since only mario and luigi have full sprite sheets currently mapped
        if (!['mario', 'luigi'].includes(charBase)) {
            // For peach, toad, yoshi we just have one big sprite for now
            spriteName = charBase;
            if (!this.isGrounded) spriteName += '_jump';
            else spriteName += '_large';
            this.height = Math.max(this.height, 24); // Override rendering height
        } else {
            spriteName = charBase;
            if (this.isBig || this.isFire) spriteName += '_large';

            if (!this.isGrounded) {
                spriteName += '_jump';
            } else if (Math.abs(this.vx) > 10) {
                const frame = Math.floor(Date.now() / 100) % 3 + 1;
                spriteName += `_run_${frame}`;
            }
        }

        const flip = this.direction === -1;
        drawSpriteObj(ctx, spriteName, this.x, this.y, this.width, this.height, flip);

        if (this.isInvincible && this.invincibilityTimer > 2) {
            // Rainbow effect for star
            const colors = ['#f1c40f', '#e67e22', '#e74c3c', '#9b59b6', '#3498db', '#2ecc71'];
            ctx.strokeStyle = colors[Math.floor(Date.now() / 100) % colors.length];
            ctx.lineWidth = 4;
            ctx.strokeRect(this.x - 2, this.y - 2, this.width + 4, this.height + 4);
        }

        // Name tag for multiplayer
        ctx.fillStyle = '#fff';
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 2;
        ctx.fillText(this.skin.label, this.x + this.width / 2, this.y - 8);
        ctx.shadowBlur = 0;
    }
}
