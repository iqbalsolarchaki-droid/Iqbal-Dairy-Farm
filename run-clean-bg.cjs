const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'components');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
    const p = path.join(dir, file);
    let c = fs.readFileSync(p, 'utf8');
    c = c.replace(/bg-\[\#0a192f\]/g, 'bg-white');
    c = c.replace(/bg-\[\#112240\]/g, 'bg-gray-50');
    c = c.replace(/bg-blue-800\/50/g, 'border-gray-200');
    c = c.replace(/dark:bg-gray-[0-9]+/g, '');
    c = c.replace(/dark:border-gray-[0-9]+/g, '');
    c = c.replace(/dark:text-white/g, '');
    c = c.replace(/dark:text-gray-[0-9]+/g, '');
    c = c.replace(/text-white/g, 'text-black');
    c = c.replace(/text-gray-500/g, 'text-black');
    c = c.replace(/text-gray-400/g, 'text-black');
    c = c.replace(/text-gray-300/g, 'text-black');
    fs.writeFileSync(p, c);
}
console.log("Done");
