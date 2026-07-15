const fs = require('fs');
let layout = fs.readFileSync('components/Layout.tsx', 'utf8');
layout = layout.replace(/bg-gray-50/g, 'bg-[#4e342e]');
layout = layout.replace(/border-blue-800\/50/g, 'border-[#5d4037]');
layout = layout.replace(/text-black dark:text-black/g, 'text-white-force');
layout = layout.replace(/text-black/g, 'text-white-force');
layout = layout.replace(/hover:bg-\[\#1a365d\]/g, 'hover:bg-[#5d4037]');
fs.writeFileSync('components/Layout.tsx', layout);
console.log('done');
