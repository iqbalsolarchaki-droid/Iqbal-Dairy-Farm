const fs = require('fs');
let code = fs.readFileSync('components/ProtocolManagement.tsx', 'utf8');

const submitReplacement = `
  const handleSubmit = (e: React.FormEvent, shouldPrint: boolean = false) => {
    e.preventDefault();
    if (!formState.startDate) return;

    const protocolData: OvsynchProtocol = {
      id: editingId || uuidv4(),
      tagNumbers: formState.tagNumbers || '',
      startDate: formState.startDate,
      startTime: formState.startTime || 'PM',
      day7Date: calculateDate(formState.startDate, 7),
      day7Time: formState.day7Time || 'PM',
      day9Date: calculateDate(formState.startDate, 9),
      day9Time: formState.day9Time || 'PM',
      day10Date: calculateDate(formState.startDate, 10),
      day10Time: formState.day10Time || 'AM',
      createdAt: new Date().toISOString()
    };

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
      updateProtocol(editingId, protocolData);
    } else {
      addProtocol(protocolData);
    }

    if (shouldPrint) {
      printProtocol(protocolData);
    }

    setShowForm(false);
    setEditingId(null);
    setFormState({
      tagNumbers: '',
      startDate: new Date().toISOString().split('T')[0],
      startTime: '04:00 PM',
      day7Time: '04:00 PM',
      day9Time: '04:00 PM',
      day10Time: '08:00 AM'
    });
  };
`;

code = code.replace(
  /const handleSubmit = \(e: React\.FormEvent\) => {[\s\S]*?    setFormState\({[\s\S]*?day10Time: '08:00 AM'[\s\S]*?}\);\n  };/,
  submitReplacement.trim()
);

const printProtocolFn = `
  const printProtocol = (p: OvsynchProtocol) => {
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text('Ovsynch Protocol Schedule', 14, 22);
    
    const numAnimals = p.tagNumbers.split(',').filter(t => t.trim() !== '').length;
    const totalReceptal = numAnimals * 10; // 5ml on day 0 + 5ml on day 9
    const totalEstrumate = numAnimals * 4; // 4ml on day 7

    doc.setFontSize(12);
    doc.text(\`Animal Tags: \${p.tagNumbers}\`, 14, 32);
    doc.text(\`Total Animals: \${numAnimals}\`, 14, 40);
    doc.text(\`Created On: \${formatDate(p.createdAt.split('T')[0])}\`, 14, 48);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(\`Total Receptal Required: \${totalReceptal} ml\`, 120, 32);
    doc.text(\`Total Estrumate Required: \${totalEstrumate} ml\`, 120, 40);
    doc.setTextColor(0);

    const tableData = [
      ['Day 0', formatDate(p.startDate), p.startTime, 'Receptal (5ml/animal)', ''],
      ['Day 7', formatDate(p.day7Date), p.day7Time, 'Estrumate (4ml/animal)', ''],
      ['Day 9', formatDate(p.day9Date), p.day9Time, 'Receptal (5ml/animal)', ''],
      ['Day 10', formatDate(p.day10Date), p.day10Time, 'A.I (Artificial Insemination)', '']
    ];

    (doc as any).autoTable({
      startY: 55,
      head: [['Day', 'Date', 'Time', 'Action / Hormone', 'Completed (✓)']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [41, 128, 185] },
      styles: { fontSize: 11, cellPadding: 5 }
    });

    doc.save(\`protocol_\${p.tagNumbers.replace(/[^a-zA-Z0-9]/g, '_')}_\${p.startDate}.pdf\`);
  };
`;

code = code.replace(/const printProtocol = [\s\S]*?  };\n/g, '');
code = code.replace('const handleSubmit =', printProtocolFn + '\n  const handleSubmit =');


const buttonsHTML = `
          <div className="flex justify-end pt-4 gap-4">
            <button type="button" onClick={(e) => handleSubmit(e as any, true)} className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition font-medium shadow-sm">
              {state.language === 'ur' ? 'محفوظ کریں اور پرنٹ کریں' : 'Save & Print PDF'}
            </button>
            <button type="button" onClick={(e) => handleSubmit(e as any, false)} className="px-6 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition font-medium shadow-sm">
              {editingId ? (state.language === 'ur' ? 'پروٹوکول اپ ڈیٹ کریں' : 'Update Protocol') : (state.language === 'ur' ? 'پروٹوکول محفوظ کریں' : 'Save Protocol')}
            </button>
          </div>
`;

code = code.replace(
  /<div className="flex justify-end pt-4">[\s\S]*?<\/div>/,
  buttonsHTML.trim()
);

// Update print button text in the list
const printBtnHtml = `
                <button onClick={() => printProtocol(p)} className="p-2 px-3 flex items-center gap-1 text-sm text-blue-600 bg-blue-50 hover:bg-blue-100 dark:text-blue-400 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 rounded-lg transition" title="Print PDF">
                  🖨️ <span className="hidden sm:inline">{state.language === 'ur' ? 'پی ڈی ایف' : 'PDF'}</span>
                </button>
`;

code = code.replace(
  /<button onClick=\{\(\) => printProtocol\(p\)\}[\s\S]*?<\/button>/,
  printBtnHtml.trim()
);

fs.writeFileSync('components/ProtocolManagement.tsx', code);
