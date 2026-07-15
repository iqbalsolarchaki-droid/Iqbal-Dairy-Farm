const fs = require('fs');
let content = fs.readFileSync('components/MilkRecords.tsx', 'utf8');

// Change the background to white/light for the left panel and Recent Logs panel
// so black text looks good.
// "Enter Daily Log" panel
content = content.replace(/bg-\[\#0a192f\]  p-6 rounded-2xl shadow-sm border border-blue-800\/50  h-fit text-black dark:text-black/g, 
                          'bg-white p-6 rounded-2xl shadow-sm border border-gray-200 h-fit text-black');

// "Recent Logs" panel
content = content.replace(/bg-blue-50  rounded-2xl shadow-sm border border-gray-100  overflow-hidden overflow-x-auto text-black dark:text-black/g,
                          'bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden overflow-x-auto text-black');

// Table headers "bg-[#112240]" -> "bg-gray-100"
content = content.replace(/<thead className="bg-\[\#112240\]  border-b  text-black dark:text-black">/g, 
                          '<thead className="bg-gray-100 border-b border-gray-200 text-black">');

// Table rows "hover:bg-[#112240] dark:hover:bg-[#112240] transition text-black dark:text-black" -> "hover:bg-gray-50 transition text-black"
content = content.replace(/<tr key=\{log\.id\} className="hover:bg-\[\#112240\] dark:hover:bg-\[\#112240\] transition text-black dark:text-black">/g, 
                          '<tr key={log.id} className="hover:bg-gray-50 bg-white transition text-black">');

fs.writeFileSync('components/MilkRecords.tsx', content);
console.log('done bg update');
