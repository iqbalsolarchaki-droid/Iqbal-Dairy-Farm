const fs = require('fs');

let code = fs.readFileSync('components/HealthBreeding.tsx', 'utf8');

code = code.replace(/milkStop\.toISOString\(\)\.split\('T'\)\[0\]/g, "isNaN(milkStop.getTime()) ? '-' : milkStop.toISOString().split('T')[0]");
code = code.replace(/closeUp\.toISOString\(\)\.split\('T'\)\[0\]/g, "isNaN(closeUp.getTime()) ? '-' : closeUp.toISOString().split('T')[0]");
code = code.replace(/closeDate\.toISOString\(\)\.split\('T'\)\[0\]/g, "isNaN(closeDate.getTime()) ? '-' : closeDate.toISOString().split('T')[0]");
code = code.replace(/expCalving\.toISOString\(\)\.split\('T'\)\[0\]/g, "isNaN(expCalving.getTime()) ? '-' : expCalving.toISOString().split('T')[0]");
code = code.replace(/calving\.toISOString\(\)\.split\('T'\)\[0\]/g, "isNaN(calving.getTime()) ? '-' : calving.toISOString().split('T')[0]");

fs.writeFileSync('components/HealthBreeding.tsx', code);
