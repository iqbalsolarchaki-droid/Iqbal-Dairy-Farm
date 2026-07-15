const fs = require('fs');

let code = fs.readFileSync('components/ProtocolManagement.tsx', 'utf8');

// 1. Add updateAnimal prop
code = code.replace(
  'deleteProtocol: (id: string) => void;',
  'deleteProtocol: (id: string) => void;\n  updateAnimal?: (id: string, updates: any) => void;'
);
code = code.replace(
  'export const ProtocolManagement: React.FC<Props> = ({ state, addProtocol, updateProtocol, deleteProtocol }) => {',
  'export const ProtocolManagement: React.FC<Props> = ({ state, addProtocol, updateProtocol, deleteProtocol, updateAnimal }) => {'
);

// 2. Fix the font color in the table (text-black)
code = code.replace(/<tr className="dark:text-white-force"/g, '<tr className="text-black dark:text-white-force"');
code = code.replace(/<tr className="dark:text-white-force bg-amber-50 dark:bg-amber-900\/10"/g, '<tr className="text-black dark:text-white-force bg-amber-50 dark:bg-amber-900/10"');

fs.writeFileSync('components/ProtocolManagement.tsx', code);
