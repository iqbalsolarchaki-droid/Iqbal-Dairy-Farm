const fs = require('fs');

let code = fs.readFileSync('components/ProtocolManagement.tsx', 'utf8');

// 1. Add updateAnimal prop
if (!code.includes('updateAnimal:')) {
  code = code.replace(
    'deleteProtocol: (id: string) => void;',
    'deleteProtocol: (id: string) => void;\n  updateAnimal?: (id: string, updates: any) => void;'
  );
  code = code.replace(
    'export const ProtocolManagement: React.FC<Props> = ({ state, addProtocol, updateProtocol, deleteProtocol }) => {',
    'export const ProtocolManagement: React.FC<Props> = ({ state, addProtocol, updateProtocol, deleteProtocol, updateAnimal }) => {'
  );
}

// 2. Fix the font color in the table (text-black)
code = code.split('<tr className="dark:text-white-force"').join('<tr className="text-black dark:text-white-force"');
code = code.split('<tr className="dark:text-white-force bg-amber-50 dark:bg-amber-900/10"').join('<tr className="text-black dark:text-white-force bg-amber-50 dark:bg-amber-900/10"');
code = code.split('<tr className="text-black text-black').join('<tr className="text-black'); // fix any double replaced

// 3. Calculate time logic
const calculateDay10TimeCode = `
  const calculateDay10Time = (pmTime: string) => {
    try {
      const match = pmTime.match(/(\\d+):(\\d+)\\s*(PM|AM)/i);
      if (match) {
        let hours = parseInt(match[1]);
        const mins = match[2];
        const ampm = match[3].toUpperCase();
        
        if (ampm === 'PM' && hours < 12) hours += 12;
        if (ampm === 'AM' && hours === 12) hours = 0;
        
        let totalHours = hours + 16;
        totalHours = totalHours % 24;
        
        let newAmpm = totalHours >= 12 ? 'PM' : 'AM';
        let newHours = totalHours % 12;
        if (newHours === 0) newHours = 12;
        
        return \`\${newHours.toString().padStart(2, '0')}:\${mins} \${newAmpm}\`;
      }
    } catch(e) {}
    return '08:00 AM';
  };

  const handleStartTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = e.target.value;
    setFormState({
      ...formState,
      startTime: time,
      day7Time: time,
      day9Time: time,
      day10Time: calculateDay10Time(time)
    });
  };
`;
if (!code.includes('calculateDay10Time')) {
  code = code.replace(
    'const handleDateChange =',
    calculateDay10TimeCode + '\n  const handleDateChange ='
  );
}

// 4. Use handleStartTimeChange in Day 0 Time input
code = code.replace(
  `value={formState.startTime} onChange={e => setFormState({...formState, startTime: e.target.value})}`,
  `value={formState.startTime} onChange={handleStartTimeChange}`
);

// 5. Pre-fill protocol tags if empty
const tagLogic = `
  // Get animals with Protocol status
  const protocolAnimals = state.animals.filter(a => a.status === 'Protocol' && a.gender === 'Female');
  const protocolTags = protocolAnimals.map(a => a.tagNumber).join(', ');
  
  React.useEffect(() => {
    if (showForm && !editingId && !formState.tagNumbers && protocolTags) {
      setFormState(prev => ({ ...prev, tagNumbers: protocolTags }));
    }
  }, [showForm, editingId, protocolTags]);
`;
if (!code.includes('protocolTags')) {
  code = code.replace(
    'const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);',
    'const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);\n' + tagLogic
  );
}

// 6. Update the select hint text for tag numbers
if (!code.includes('list="protocol-tags"')) {
  code = code.replace(
    `placeholder="e.g. 101, 102, 105"`,
    `placeholder="e.g. 101, 102, 105"
                list="protocol-tags"`
  );

  const datalistCode = `
              <datalist id="protocol-tags">
                <option value={protocolTags} />
              </datalist>
`;
  code = code.replace(
    `onChange={e => setFormState({...formState, tagNumbers: e.target.value})}
              />`,
    `onChange={e => setFormState({...formState, tagNumbers: e.target.value})}
              />` + datalistCode
  );
}

// 7. Auto-update animal status to 'Protocol' if not already
const saveLogic = `
    const tagsArray = (formState.tagNumbers || '').split(',').map(t => t.trim()).filter(Boolean);
    if (updateAnimal) {
      tagsArray.forEach(tag => {
        const animal = state.animals.find(a => a.tagNumber === tag);
        if (animal && animal.status !== 'Protocol') {
          updateAnimal(animal.id, { status: 'Protocol' });
        }
      });
    }

    if (editingId) {
`;

if (!code.includes('tagsArray.forEach')) {
  code = code.replace(
    `    if (editingId) {`,
    saveLogic
  );
}

fs.writeFileSync('components/ProtocolManagement.tsx', code);
