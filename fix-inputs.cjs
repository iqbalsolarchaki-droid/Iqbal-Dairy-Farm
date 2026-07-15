const fs = require('fs');
const path = require('path');

const componentsDir = 'components';
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  const filePath = path.join(componentsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Strip background/text colors from inputs and selects and textareas
  // so that the CSS rules (white bg, black text) apply nicely without Tailwind overriding them.
  content = content.replace(/className="([^"]*)bg-\[\#112240\]([^"]*)"/g, (match, p1, p2) => {
    if (match.includes('<input') || match.includes('<select') || match.includes('<textarea') || p1.includes('bg-[#') || p2.includes('text-white-force')) {
       // Wait, this regex is a bit risky because className is on the element but my regex only checks inside the string.
       // It's safer to just replace them blindly in the whole string for specific combinations:
       return match;
    }
    return match;
  });
  
  // A safer approach:
  content = content.replace(/bg-\[\#112240\] text-white-force/g, '');
  content = content.replace(/dark:text-white-force/g, '');
  // Specifically for inputs/selects
  
  fs.writeFileSync(filePath, content);
}

console.log('done');
