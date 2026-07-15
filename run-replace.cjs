const fs = require('fs');
const file = 'components/MilkSaleRecord.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/<table className="w-full text-left border-collapse text-black dark:text-black">/g, '<table className="w-full text-left border-collapse text-white dark:text-white">');

fs.writeFileSync(file, content);
