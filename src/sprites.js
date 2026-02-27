import { getAsset } from './assets.js';

export const SPRITES = {
    mario: { image: 'sprites', rect: [0, 88, 16, 16] },
    mario_run_1: { image: 'sprites', rect: [16, 88, 16, 16] },
    mario_run_2: { image: 'sprites', rect: [32, 88, 16, 16] },
    mario_run_3: { image: 'sprites', rect: [48, 88, 16, 16] },
    mario_jump: { image: 'sprites', rect: [80, 88, 16, 16] },

    mario_large: { image: 'sprites', rect: [112, 88, 16, 32] },
    mario_large_run_1: { image: 'sprites', rect: [128, 88, 16, 32] },
    mario_large_run_2: { image: 'sprites', rect: [144, 88, 16, 32] },
    mario_large_run_3: { image: 'sprites', rect: [160, 88, 16, 32] },
    mario_large_jump: { image: 'sprites', rect: [192, 88, 16, 32] },

    // Luigi
    luigi: { image: 'sprites', rect: [0, 216, 16, 16] },
    luigi_run_1: { image: 'sprites', rect: [16, 216, 16, 16] },
    luigi_run_2: { image: 'sprites', rect: [32, 216, 16, 16] },
    luigi_run_3: { image: 'sprites', rect: [48, 216, 16, 16] },
    luigi_jump: { image: 'sprites', rect: [80, 216, 16, 16] },

    luigi_large: { image: 'sprites', rect: [112, 216, 16, 32] },
    luigi_large_run_1: { image: 'sprites', rect: [128, 216, 16, 32] },
    luigi_large_run_2: { image: 'sprites', rect: [144, 216, 16, 32] },
    luigi_large_run_3: { image: 'sprites', rect: [160, 216, 16, 32] },
    luigi_large_jump: { image: 'sprites', rect: [192, 216, 16, 32] },
    peach: { image: 'characters', rect: [390, 8, 16, 24] },
    peach_large: { image: 'characters', rect: [390, 8, 16, 24] },
    peach_jump: { image: 'characters', rect: [444, 8, 16, 24] },

    toad: { image: 'characters', rect: [390, 48, 16, 24] },
    toad_large: { image: 'characters', rect: [390, 48, 16, 24] },
    toad_jump: { image: 'characters', rect: [444, 48, 16, 24] },

    yoshi: { image: 'characters', rect: [390, 88, 16, 24] },
    yoshi_large: { image: 'characters', rect: [390, 88, 16, 24] },
    yoshi_jump: { image: 'characters', rect: [444, 88, 16, 24] },

    // Enemies
    goomba_1: { image: 'enemies', rect: [0, 0, 16, 16] },
    goomba_2: { image: 'enemies', rect: [16, 0, 16, 16] },
    goomba_dead: { image: 'enemies', rect: [32, 0, 16, 16] },

    koopa_1: { image: 'enemies', rect: [96, 0, 16, 24] },
    koopa_2: { image: 'enemies', rect: [112, 0, 16, 24] },
    koopa_shell: { image: 'enemies', rect: [160, 8, 16, 16] },

    piranha_1: { image: 'enemies', rect: [192, 8, 16, 24] },
    piranha_2: { image: 'enemies', rect: [208, 8, 16, 24] },

    // Tiles (tiles.png)
    ground: { image: 'tiles', rect: [0, 0, 16, 16] },
    bricks: { image: 'tiles', rect: [16, 0, 16, 16] },
    chance: { image: 'tiles', rect: [64, 0, 16, 16] },
    used: { image: 'tiles', rect: [48, 0, 16, 16] },
    pipe_top_left: { image: 'tiles', rect: [0, 64, 16, 16] },
    pipe_top_right: { image: 'tiles', rect: [16, 64, 16, 16] },
    pipe_vert_left: { image: 'tiles', rect: [0, 80, 16, 16] },
    pipe_vert_right: { image: 'tiles', rect: [16, 80, 16, 16] },
    spike: { image: 'tiles', rect: [32, 112, 16, 16] }, // Or another sharp looking tile from tiles.png, using a likely spike coordinate
    sky: { image: 'tiles', rect: [224, 112, 16, 16] },

    // Items
    mushroom: { image: 'sprites', rect: [0, 112, 16, 16] },
    flower: { image: 'sprites', rect: [32, 112, 16, 16] }, // Approximate guess for flower next to mushroom
    star: { image: 'sprites', rect: [48, 112, 16, 16] } // Approximate
};

export function drawSpriteObj(ctx, spriteName, x, y, width, height, flipX = false) {
    const sprite = SPRITES[spriteName];
    if (!sprite) return;

    const img = getAsset(sprite.image);
    if (!img) return; // not loaded yet

    const [sx, sy, sw, sh] = sprite.rect;

    ctx.save();
    if (flipX) {
        ctx.translate(x + width, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
    } else {
        ctx.drawImage(img, sx, sy, sw, sh, x, y, width, height);
    }
    ctx.restore();
}

// Keep the old signature temporarily so it doesn't crash before we update all
export function drawSprite(ctx, pattern, palette, x, y, width, height, flipX = false) {
    // If pattern is a string, it means it's one of the new sprite names
    if (typeof pattern === 'string') {
        drawSpriteObj(ctx, pattern, x, y, width, height, flipX);
    }
}
