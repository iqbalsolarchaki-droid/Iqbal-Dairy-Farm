const fs = require('fs');

let content = fs.readFileSync('components/MilkRecords.tsx', 'utf8');

// The user is asking for specific labels/content related to "Recent Logs" and "Daily Log"
// to have black text. We'll simply replace text-white-force with text-black everywhere in MilkRecords.tsx.
content = content.replace(/text-white-force/g, 'text-black');
content = content.replace(/dark:text-white-force/g, 'dark:text-black');

// For inputs, we should make sure they look alright
content = content.replace(/text-black   /g, 'text-black'); // Clean up from previous edits

fs.writeFileSync('components/MilkRecords.tsx', content);
console.log('done');
