const fs = require('fs');
const file = 'components/MilkSaleRecord.tsx';
let content = fs.readFileSync(file, 'utf8');

// clean up the messy inputs
content = content.replace(/dark:bg-white dark:text-black text-black dark:border-gray-600 dark:text-black text-black/g, 'bg-white text-black');
content = content.replace(/dark:bg-white dark:text-black text-black/g, 'bg-white text-black');
content = content.replace(/dark:text-black text-black/g, 'text-black');

// Make all table inputs explicitly text-black bg-white
content = content.replace(/className="w-full p-1 border rounded[^"]*"/g, 'className="w-full p-1 border rounded bg-white text-black"');
content = content.replace(/className="w-full p-2 border rounded-lg[^"]*"/g, 'className="w-full p-2 border rounded-lg bg-white text-black"');
content = content.replace(/className="w-32 p-2 border rounded-lg[^"]*"/g, 'className="w-32 p-2 border rounded-lg bg-white text-black"');
content = content.replace(/className="p-2 border rounded-lg[^"]*"/g, 'className="p-2 border rounded-lg bg-white text-black"');
content = content.replace(/className="flex-1 md:w-48 p-2 border rounded-lg[^"]*"/g, 'className="flex-1 md:w-48 p-2 border rounded-lg bg-white text-black"');
content = content.replace(/className="w-40 p-2 border rounded-lg[^"]*"/g, 'className="w-40 p-2 border rounded-lg bg-white text-black"');


fs.writeFileSync(file, content);
