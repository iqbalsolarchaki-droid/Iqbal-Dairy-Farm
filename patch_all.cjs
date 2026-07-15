const fs = require('fs');
const path = require('path');

const helper = `
const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};
`;

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            if (!file.includes('node_modules') && !file.includes('dist')) {
                results = results.concat(walk(file));
            }
        } else { 
            if (file.endsWith('.tsx') || file.endsWith('.ts')) {
                results.push(file);
            }
        }
    });
    return results;
}

const files = walk('./components').concat(walk('.').filter(f => !f.includes('/') && f.endsWith('.tsx')));

files.forEach(file => {
    let code = fs.readFileSync(file, 'utf8');
    let changed = false;
    
    if (code.includes('new Date().toISOString()')) {
        if (!code.includes('getLocalDateString')) {
            // Find the last import
            const lastImportIndex = code.lastIndexOf('import ');
            if (lastImportIndex !== -1) {
                const endOfImport = code.indexOf('\n', lastImportIndex);
                code = code.slice(0, endOfImport + 1) + helper + code.slice(endOfImport + 1);
            } else {
                code = helper + code;
            }
        }
        code = code.replace(/new Date\(\)\.toISOString\(\)/g, "getLocalDateString()");
        changed = true;
    }
    
    if (changed) {
        fs.writeFileSync(file, code);
        console.log(`Patched ${file}`);
    }
});
