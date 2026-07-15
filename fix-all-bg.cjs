const fs = require('fs');
const path = require('path');

const componentsDir = 'components';
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  const filePath = path.join(componentsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Replace background colors and text colors
  
  // Specific literal matches
  content = content.replace(/bg-gray-50/g, 'bg-[#0a192f]');
  content = content.replace(/hover:bg-gray-50/g, 'hover:bg-[#112240]');
  content = content.replace(/bg-white/g, 'bg-[#112240]');
  content = content.replace(/hover:bg-white/g, 'hover:bg-[#233554]');
  
  // Strip remaining standard dark-mode specific backgrounds that conflict
  content = content.replace(/dark:bg-gray-800/g, '');
  content = content.replace(/dark:bg-gray-900/g, '');
  content = content.replace(/dark:bg-gray-700/g, '');
  
  content = content.replace(/bg-gray-900/g, 'bg-[#0a192f]');
  content = content.replace(/bg-gray-800/g, 'bg-[#112240]');
  
  // Replace text colors to white
  content = content.replace(/text-black/g, 'text-white-force');
  content = content.replace(/dark:text-black/g, '');
  // dark:text-white might be there, it's fine.
  
  fs.writeFileSync(filePath, content);
}

console.log('done colors');
