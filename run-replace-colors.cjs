const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        if (file === 'node_modules' || file.startsWith('.')) return;
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
            results.push(file);
        }
    });
    return results;
}

const files = walk(path.join(__dirname, 'components'));
files.push(path.join(__dirname, 'App.tsx'));

let changedFiles = 0;

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let newContent = content;

    // Pattern to find standard HTML tags or React Components that contain className="... bg-... ..."
    // We will do a generic replacement for classNames that match bg-blue, bg-white, bg-[#0a192f], bg-[#112240]
    
    // We can just find instances of `bg-white`, `bg-blue-`, `bg-[#0a192f]`, `bg-[#112240]` 
    // AND `text-white` or `text-gray-N` in the SAME className string and replace with `text-black`
    
    // An easier approach for JSX className:
    newContent = newContent.replace(/className=(["`'])(.*?)(["`'])/g, (match, prefix, classList, suffix) => {
        let isWhiteOrBlueBg = false;
        if (
            classList.includes('bg-white') ||
            classList.includes('bg-[#0a192f]') ||
            classList.includes('bg-[#112240]') ||
            /bg-blue-\d+/.test(classList) ||
            /bg-indigo-\d+/.test(classList) ||
            /bg-cyan-\d+/.test(classList) ||
            /bg-sky-\d+/.test(classList)
        ) {
            isWhiteOrBlueBg = true;
        }

        if (isWhiteOrBlueBg) {
            // Remove any other text color
            classList = classList.replace(/text-white/g, 'text-black');
            classList = classList.replace(/text-gray-\d+/g, 'text-black');
            classList = classList.replace(/text-yellow-\d+/g, 'text-black');
            classList = classList.replace(/text-blue-\d+/g, 'text-black');
            classList = classList.replace(/text-amber-\d+/g, 'text-black');
            classList = classList.replace(/text-green-\d+/g, 'text-black');
            classList = classList.replace(/text-emerald-\d+/g, 'text-black');
            classList = classList.replace(/text-red-\d+/g, 'text-black');
            classList = classList.replace(/text-orange-\d+/g, 'text-black');
            
            classList = classList.replace(/dark:text-white/g, 'dark:text-black');
            classList = classList.replace(/dark:text-gray-\d+/g, 'dark:text-black');
            classList = classList.replace(/dark:text-blue-\d+/g, 'dark:text-black');
            classList = classList.replace(/dark:text-amber-\d+/g, 'dark:text-black');
            classList = classList.replace(/dark:text-green-\d+/g, 'dark:text-black');
            classList = classList.replace(/dark:text-emerald-\d+/g, 'dark:text-black');
            classList = classList.replace(/dark:text-red-\d+/g, 'dark:text-black');
            classList = classList.replace(/dark:text-orange-\d+/g, 'dark:text-black');
            
            // Add text-black if it doesn't exist
            if (!classList.includes('text-black')) {
                classList += ' text-black';
            }
            if (!classList.includes('dark:text-black')) {
                classList += ' dark:text-black';
            }
            
            // Just to ensure normal spacing
            classList = classList.replace(/\s+/g, ' ').trim();
        }
        
        return `className=${prefix}${classList}${suffix}`;
    });

    if (content !== newContent) {
        fs.writeFileSync(file, newContent, 'utf8');
        changedFiles++;
    }
});

console.log(`Replaced text colors in ${changedFiles} files.`);
