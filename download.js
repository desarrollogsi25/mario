const fs = require('fs');
const https = require('https');

const urls = {
    'characters.gif': 'https://raw.githubusercontent.com/meth-meth-method/super-mario/master/public/img/characters.gif',
    'tiles.png': 'https://raw.githubusercontent.com/meth-meth-method/super-mario/master/public/img/tiles.png',
    'enemies.png': 'https://raw.githubusercontent.com/meth-meth-method/super-mario/master/public/img/enemies.png'
};

fs.mkdirSync('./public/img', { recursive: true });

Object.entries(urls).forEach(([filename, url]) => {
    https.get(url, (res) => {
        const file = fs.createWriteStream(`./public/img/${filename}`);
        res.pipe(file);
        file.on('finish', () => {
            file.close();
            console.log(`Downloaded ${filename}`);
        });
    }).on('error', (err) => {
        console.error(`Error downloading ${filename}: ${err.message}`);
    });
});
