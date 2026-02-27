const assets = {};

export function loadAssets() {
    return Promise.all([
        loadImage('sprites', '/img/sprites.png'),
        loadImage('tiles', '/img/tiles.png'),
        loadImage('enemies', '/img/enemies.png'),
        loadImage('characters', '/img/characters.gif')
    ]);
}

function loadImage(name, src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            assets[name] = img;
            resolve(img);
        };
        img.src = src;
    });
}

export function getAsset(name) {
    return assets[name];
}
