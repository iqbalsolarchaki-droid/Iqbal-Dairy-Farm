const fs = require('fs');
const path = require('path');

let layout = fs.readFileSync('components/Layout.tsx', 'utf8');
layout = layout.replace(/bg-white text-black/, 'bg-[#3e2723] text-white-force');
layout = layout.replace(/bg-gray-900 text-black/, 'bg-[#3e2723] text-white-force');
layout = layout.replace(/bg-\[\#0a192f\] border-blue-800\/50/, 'bg-[#4e342e] border-[#5d4037]');
layout = layout.replace(/bg-gray-800 border-gray-700/, 'bg-[#4e342e] border-[#5d4037]');
fs.writeFileSync('components/Layout.tsx', layout);

let dash = fs.readFileSync('components/Dashboard.tsx', 'utf8');
dash = dash.replace(/bg-white p-4 sm:p-6 rounded-3xl min-h-screen text-black dark:text-black/, 'bg-transparent p-4 sm:p-6 rounded-3xl min-h-screen text-white-force');
dash = dash.replace(/bg-gray-50/g, 'bg-[#4e342e]');
dash = dash.replace(/border-blue-800\/50/g, 'border-[#5d4037]');
dash = dash.replace(/text-black dark:text-black/g, 'text-white-force');
dash = dash.replace(/text-black/g, 'text-white-force');
fs.writeFileSync('components/Dashboard.tsx', dash);

let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/bg-gray-50 text-black/, 'bg-[#3e2723] text-white-force');
fs.writeFileSync('index.html', html);

console.log('done');
