const fs = require('fs');
let code = fs.readFileSync('components/ProtocolManagement.tsx', 'utf8');

code = code.replace("import 'jspdf-autotable';", "import autoTable from 'jspdf-autotable';");

code = code.replace(/\(doc as any\)\.autoTable\({/g, 'autoTable(doc, {');

fs.writeFileSync('components/ProtocolManagement.tsx', code);
