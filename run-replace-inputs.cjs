const fs = require('fs');
const file = 'components/MilkSaleRecord.tsx';
let content = fs.readFileSync(file, 'utf8');

// replace text color in inputs to be explicitly black and background to be white in dark mode too so it's readable with black text, or just text-black
content = content.replace(/dark:text-black/g, 'dark:text-black text-black');
// also make sure bg is light so black text is readable
content = content.replace(/dark:bg-gray-700/g, 'dark:bg-white dark:text-black text-black');

fs.writeFileSync(file, content);
