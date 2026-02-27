const fs = require('fs');
const https = require('https');

const urls = {
    'mario.json': 'https://raw.githubusercontent.com/meth-meth-method/super-mario/master/public/sprites/mario.json',
    'overworld.json': 'https://raw.githubusercontent.com/meth-meth-method/super-mario/master/public/sprites/overworld.json'
};

fs.mkdirSync('./public/sprites', { recursive: true });

Object.entries(urls).forEach(([filename, url]) => {
    https.get(url, (res) => {
        let content = '';
        res.on('data', chunk => content += chunk);
        res.on('end', () => {
            fs.writeFileSync(`./public/sprites/${filename}`, content);
            console.log(`Downloaded ${filename}`);
        });
    });
});
