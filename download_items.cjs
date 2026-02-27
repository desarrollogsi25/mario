const fs = require('fs');
const https = require('https');

https.get('https://raw.githubusercontent.com/meth-meth-method/super-mario/master/public/img/items.png', res => {
    res.pipe(fs.createWriteStream('public/img/items.png'));
    console.log('Downloaded items.png');
});

https.get('https://raw.githubusercontent.com/meth-meth-method/super-mario/master/public/sprites/items.json', res => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => console.log(data));
});
