const fs = require('fs');
let code = fs.readFileSync('components/ProtocolManagement.tsx', 'utf8');

code = code.replace(
  'if (!formState.startDate) return;',
  'if (!formState.startDate || !formState.tagNumbers) {\n      alert(state.language === "ur" ? "براہ کرم ضروری معلومات درج کریں" : "Please fill in the required fields.");\n      return;\n    }'
);

fs.writeFileSync('components/ProtocolManagement.tsx', code);
