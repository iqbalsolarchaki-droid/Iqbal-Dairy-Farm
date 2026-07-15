const fs = require('fs');

let login = fs.readFileSync('components/Login.tsx', 'utf8');

// Swap back #112240 and #0a192f so bg is #0a192f and card is #112240

// Use intermediate token
login = login.replace(/bg-\[\#112240\]/g, 'bg-[TMP111]');
login = login.replace(/bg-\[\#0a192f\]/g, 'bg-[TMP000]');

login = login.replace(/bg-\[TMP111\]/g, 'bg-[#0a192f]'); // Main bg goes to darkest
login = login.replace(/bg-\[TMP000\]/g, 'bg-[#112240]'); // Card goes to slightly lighter navy

fs.writeFileSync('components/Login.tsx', login);

console.log('done login bg swap');
