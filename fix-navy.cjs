const fs = require('fs');
const path = require('path');

const componentsDir = 'components';
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  const filePath = path.join(componentsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Replace dark browns with navy blue
  content = content.replace(/bg-\[\#3e2723\]/g, 'bg-[#0a192f]');
  content = content.replace(/bg-\[\#4e342e\]/g, 'bg-[#112240]');
  content = content.replace(/border-\[\#5d4037\]/g, 'border-[#233554]');
  content = content.replace(/hover:bg-\[\#5d4037\]/g, 'hover:bg-[#233554]');
  
  // Login interface specifics (maybe it wasn't affected by fix-bg.cjs)
  // Let's replace remaining white/gray backgrounds that might exist
  // We'll target ones that look like main containers
  if (file === 'Login.tsx') {
    content = content.replace(/bg-white/g, 'bg-[#112240]');
    content = content.replace(/bg-gray-50/g, 'bg-[#0a192f]');
    content = content.replace(/border-blue-800\/50/g, 'border-[#233554]');
    content = content.replace(/border-gray-100/g, 'border-[#233554]');
    content = content.replace(/text-black dark:text-black/g, 'text-white-force');
    content = content.replace(/text-black/g, 'text-white-force');
  }

  // Also catch other gray components
  if (file === 'Layout.tsx' || file === 'Dashboard.tsx') {
    // Already mostly covered by the dark brown, but let's be sure
  }
  
  fs.writeFileSync(filePath, content);
}

// Update index.html main bg
let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/bg-\[\#3e2723\]/g, 'bg-[#0a192f]');
fs.writeFileSync('index.html', html);

console.log('done');
