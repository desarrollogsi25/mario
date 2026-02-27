// Character color palettes
import { drawSpriteObj } from './sprites.js';
const CHARACTER_SKINS = {
    mario: { body: '#e74c3c', hat: '#ff0000', detail: '#c0392b', label: 'Mario' },
    luigi: { body: '#27ae60', hat: '#2ecc71', detail: '#1e8449', label: 'Luigi' },
    yoshi: { body: '#2ecc71', hat: '#a3e048', detail: '#1abc9c', label: 'Yoshi' },
    peach: { body: '#ff69b4', hat: '#ffb6c1', detail: '#e91e90', label: 'Peach' },
    toad: { body: '#3498db', hat: '#fff', detail: '#2980b9', label: 'Toad' }
};

export function getCharacterSkin(characterName) {
    return CHARACTER_SKINS[characterName] || CHARACTER_SKINS.mario;
}

export function getCharacterList() {
    return Object.keys(CHARACTER_SKINS).map(key => ({
        id: key,
        ...CHARACTER_SKINS[key]
    }));
}

/**
 * RemotePlayer: represents another player on screen.
 * Updated via network data. Smoothly interpolates position.
 */
export class RemotePlayer {
    constructor(connectionId, character, name) {
        this.connectionId = connectionId;
        this.character = character;
        this.name = name;
        this.skin = getCharacterSkin(character);

        // Rendered position (interpolated)
        this.x = 100;
        this.y = 300;
        // Target position (from network)
        this.targetX = 100;
        this.targetY = 300;
        this.vx = 0;
        this.vy = 0;

        this.isBig = false;
        this.isFire = false;
        this.isInvincible = false;
        this.direction = 1;
        this.isAlive = true;
    }

    updateFromNetwork(data) {
        this.targetX = data.x;
        this.targetY = data.y;
        this.vx = data.vx;
        this.vy = data.vy;
        this.direction = data.direction;
        this.isAlive = data.isAlive;
        this.isFire = data.isFire;
        this.isInvincible = data.isInvincible;

        if (data.isBig !== this.isBig) {
            this.isBig = data.isBig;
            this.height = this.isBig ? 60 : 30;
        }
    }

    update(dt) {
        // Smooth interpolation towards target
        const lerpSpeed = 12;

        // Handle wrap-around teleport to prevent sliding across screen
        if (Math.abs(this.targetX - this.x) > 300) {
            this.x = this.targetX;
        } else {
            this.x += (this.targetX - this.x) * lerpSpeed * dt;
        }

        this.y += (this.targetY - this.y) * lerpSpeed * dt;
    }

    render(ctx) {
        if (this.isInvincible && Math.floor(Date.now() / 100) % 2 === 0) return;

        let charBase = this.character;
        let spriteName;
        if (!['mario', 'luigi'].includes(charBase)) {
            spriteName = charBase;
            if (Math.abs(this.vy) > 10) spriteName += '_jump';
            else spriteName += '_large';
            this.height = Math.max(this.height || 30, 24);
        } else {
            spriteName = charBase;
            if (this.isBig || this.isFire) spriteName += '_large';

            if (Math.abs(this.vy) > 10) {
                spriteName += '_jump';
            } else if (Math.abs(this.vx) > 10) {
                const frame = Math.floor(Date.now() / 100) % 3 + 1;
                spriteName += `_run_${frame}`;
            }
        }

        const flip = this.direction === -1;
        drawSpriteObj(ctx, spriteName, this.x, this.y, 30, this.height || 30, flip);

        if (this.isInvincible) {
            const colors = ['#f1c40f', '#e67e22', '#e74c3c', '#9b59b6', '#3498db', '#2ecc71'];
            ctx.strokeStyle = colors[Math.floor(Date.now() / 100) % colors.length];
            ctx.lineWidth = 4;
            ctx.strokeRect(this.x - 2, this.y - 2, 30 + 4, (this.height || 30) + 4);
        }

        // Name tag
        ctx.fillStyle = '#fff';
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 2;
        ctx.fillText(this.name, this.x + 15, this.y - 8);
        ctx.shadowBlur = 0;
    }
}
