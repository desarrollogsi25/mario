const fs = require('fs');
const https = require('https');

const urls = {
    'sprites.png': 'https://raw.githubusercontent.com/meth-meth-method/super-mario/master/public/img/sprites.png',
    'tiles.png': 'https://raw.githubusercontent.com/meth-meth-method/super-mario/master/public/img/tiles.png'
};

Object.entries(urls).forEach(([filename, url]) => {
    https.get(url, (res) => {
        if (res.statusCode === 200) {
            res.pipe(fs.createWriteStream(`public/img/${filename}`));
            console.log(`Downloaded ${filename} successfully.`);
        } else {
            console.log(`Failed to download ${filename}: ${res.statusCode}`);
        }
    });
});
