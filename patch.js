const fs = require('fs');
const file = 'components/MilkSaleRecord.tsx';
let code = fs.readFileSync(file, 'utf8');

const helper = `
const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};
`;

if (!code.includes('getLocalDateString')) {
    code = code.replace("import React, { useState, useMemo, useRef, useEffect } from 'react';", "import React, { useState, useMemo, useRef, useEffect } from 'react';\n" + helper);
}

code = code.replace(/new Date\(\)\.toISOString\(\)/g, "getLocalDateString()");

fs.writeFileSync(file, code);
