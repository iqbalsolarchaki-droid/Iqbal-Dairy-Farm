const fs = require('fs');
const file = 'components/MilkSaleRecord.tsx';
let content = fs.readFileSync(file, 'utf8');

// Apply inline styling to make absolutely sure text is black and bg is white on all text/number inputs
content = content.replace(/<input(.*?)className="(.*?bg-white text-black.*?)"/g, '<input$1className="$2" style={{ color: "black", backgroundColor: "white" }}');

fs.writeFileSync(file, content);
