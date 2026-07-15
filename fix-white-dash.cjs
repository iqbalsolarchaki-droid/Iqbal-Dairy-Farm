const fs = require('fs');
let dash = fs.readFileSync('components/Dashboard.tsx', 'utf8');
dash = dash.replace(/bg-white\/50/g, 'bg-transparent');
dash = dash.replace(/bg-white border-b/g, 'bg-[#4e342e] border-b');
dash = dash.replace(/bg-white text-white-force/g, 'bg-[#4e342e] text-white-force');
fs.writeFileSync('components/Dashboard.tsx', dash);
console.log('done');
