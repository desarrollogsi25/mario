import { drawSpriteObj } from './sprites.js';

export class Level {
    constructor() {
        this.tileSize = 40;
        this.tiles = [];
        this.clouds = [];
        this.generateLevel();
        this.generateClouds();
    }

    generateClouds() {
        // Simple clouds could be added later
    }

    generateLevel() {
        this.rows = 12;
        this.cols = 220; // Classic World 1-1 length

        // Helper functions
        const addPipe = (col, height) => {
            const floor = 10;
            const top = floor - height;
            this.tiles[top][col] = 5; this.tiles[top][col + 1] = 6;
            for (let r = top + 1; r < floor; r++) {
                this.tiles[r][col] = 7; this.tiles[r][col + 1] = 8;
            }
        };

        const addStairs = (startCol, height, dir) => {
            for (let i = 0; i < height; i++) {
                const cols = dir === 1 ? i + 1 : height - i;
                for (let c = 0; c < cols; c++) {
                    const row = 9 - i;
                    const col = startCol + (dir === 1 ? c : i + c);
                    this.tiles[row][col] = 1; // Solid block for stair
                }
            }
        };

        const addSpikes = (startCol, width) => {
            for (let c = 0; c < width; c++) {
                this.tiles[9][startCol + c] = 9; // Spike tile right above the floor
            }
        };

        for (let row = 0; row < this.rows; row++) {
            this.tiles[row] = [];
            for (let col = 0; col < this.cols; col++) {
                this.tiles[row][col] = 0; // Air

                // Floor (bottom 2 rows), with some pits
                if (row >= 10) {
                    const isPit = (col > 69 && col <= 71) ||
                        (col > 86 && col <= 89) ||
                        (col > 153 && col <= 155);
                    if (!isPit) {
                        this.tiles[row][col] = 1; // Ground 
                    }
                }
            }
        }

        // --- Build full level map (approximate 1-1 layout) ---
        // Section 1 (Shifted closer to start so user sees it instantly)
        this.tiles[6][8] = 3; // First mystery block
        this.tiles[6][12] = 2; this.tiles[6][13] = 3; this.tiles[6][14] = 2; this.tiles[6][15] = 3; this.tiles[6][16] = 2;
        this.tiles[3][14] = 3; // High block

        // Pipes
        addPipe(20, 2);
        addPipe(30, 3);
        addPipe(38, 4);
        addPipe(49, 4);

        // Add some traps (spikes) instead of just pits
        addSpikes(54, 3); // Spike trap area

        // Mid section
        this.tiles[6][69] = 2; this.tiles[6][70] = 3; this.tiles[6][71] = 2;
        this.tiles[3][72] = 2; this.tiles[3][73] = 2; this.tiles[3][74] = 2;
        this.tiles[3][75] = 2; this.tiles[3][76] = 2; this.tiles[3][77] = 2;

        this.tiles[6][86] = 2; this.tiles[6][87] = 2;
        this.tiles[6][92] = 3;
        this.tiles[6][98] = 2; this.tiles[6][99] = 2;
        this.tiles[6][101] = 3; this.tiles[6][104] = 3;

        addStairs(126, 4, 1);
        addStairs(132, 4, -1);
        addStairs(140, 4, 1);
        addStairs(147, 4, -1); // After pit

        addPipe(155, 2);

        this.tiles[6][160] = 2; this.tiles[6][161] = 2; this.tiles[6][162] = 3;

        // More spikes
        addSpikes(167, 4);

        // Final stair to flagpole
        addStairs(173, 8, 1);
    }

    render(ctx, camera) {
        // Sky background
        ctx.fillStyle = '#5c94fc';
        ctx.fillRect(camera.x, camera.y, 640, 480);

        const startCol = Math.max(0, Math.floor(camera.x / this.tileSize));
        const endCol = Math.min(this.cols, startCol + 18); // 640/40 = 16 cols

        for (let row = 0; row < this.rows; row++) {
            for (let col = startCol; col < endCol; col++) {
                const tile = this.tiles[row][col];
                if (tile === 0) continue;

                const x = col * this.tileSize;
                const y = row * this.tileSize;

                if (tile === 1) drawSpriteObj(ctx, 'ground', x, y, this.tileSize, this.tileSize);
                else if (tile === 2) drawSpriteObj(ctx, 'bricks', x, y, this.tileSize, this.tileSize);
                else if (tile === 3) drawSpriteObj(ctx, 'chance', x, y, this.tileSize, this.tileSize);
                else if (tile === 4) drawSpriteObj(ctx, 'used', x, y, this.tileSize, this.tileSize);
                else if (tile === 5) drawSpriteObj(ctx, 'pipe_top_left', x, y, this.tileSize, this.tileSize);
                else if (tile === 6) drawSpriteObj(ctx, 'pipe_top_right', x, y, this.tileSize, this.tileSize);
                else if (tile === 7) drawSpriteObj(ctx, 'pipe_vert_left', x, y, this.tileSize, this.tileSize);
                else if (tile === 8) drawSpriteObj(ctx, 'pipe_vert_right', x, y, this.tileSize, this.tileSize);
                else if (tile === 9) drawSpriteObj(ctx, 'spike', x, y, this.tileSize, this.tileSize);
            }
        }
    }

    getTileAt(x, y) {
        const col = Math.floor(x / this.tileSize);
        const row = Math.floor(y / this.tileSize);
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            return 0;
        }
        return this.tiles[row][col];
    }

    hitTile(x, y, mario) {
        const col = Math.floor(x / this.tileSize);
        const row = Math.floor(y / this.tileSize);
        if (row < 0 || row >= this.tiles.length || col < 0 || col >= this.tiles[0].length) return;

        const tile = this.tiles[row][col];
        if (tile === 3) { // Mystery Block
            this.tiles[row][col] = 4; // Used Block
            window.dispatchEvent(new CustomEvent('tileHit', {
                detail: { type: 'mystery', x: col * this.tileSize, y: (row - 1) * this.tileSize, col, row, newTileType: 4 }
            }));
        } else if (tile === 2) { // Brick
            if (mario.isBig) {
                this.tiles[row][col] = 0; // Destroy brick
                window.dispatchEvent(new CustomEvent('tileHit', {
                    detail: { type: 'brick', x: col * this.tileSize, y: row * this.tileSize, col, row, newTileType: 0 }
                }));
            }
        }
    }
}
