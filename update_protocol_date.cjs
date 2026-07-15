const fs = require('fs');
let code = fs.readFileSync('components/ProtocolManagement.tsx', 'utf8');

// Function to format date string
const formatDateCode = `
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };
`;

if (!code.includes('const formatDate =')) {
  code = code.replace(
    'const calculateDate = (startDateStr: string, daysToAdd: number) => {',
    formatDateCode + '\n  const calculateDate = (startDateStr: string, daysToAdd: number) => {'
  );
}

// 1. PDF
code = code.replace(
  "doc.text(`Created On: ${p.createdAt.split('T')[0]}`, 14, 48);",
  "doc.text(`Created On: ${formatDate(p.createdAt.split('T')[0])}`, 14, 48);"
);

code = code.replace(
  "['Day 0', p.startDate, p.startTime, 'Receptal (5ml/animal)', ''],",
  "['Day 0', formatDate(p.startDate), p.startTime, 'Receptal (5ml/animal)', ''],"
);
code = code.replace(
  "['Day 7', p.day7Date, p.day7Time, 'Estrumate (4ml/animal)', ''],",
  "['Day 7', formatDate(p.day7Date), p.day7Time, 'Estrumate (4ml/animal)', ''],"
);
code = code.replace(
  "['Day 9', p.day9Date, p.day9Time, 'Receptal (5ml/animal)', ''],",
  "['Day 9', formatDate(p.day9Date), p.day9Time, 'Receptal (5ml/animal)', ''],"
);
code = code.replace(
  "['Day 10', p.day10Date, p.day10Time, 'A.I (Artificial Insemination)', '']",
  "['Day 10', formatDate(p.day10Date), p.day10Time, 'A.I (Artificial Insemination)', '']"
);

// 2. UI List
code = code.replace(
  'Started: {p.startDate}',
  'Started: {formatDate(p.startDate)}'
);

code = code.replace(
  'Day 0 ({p.startDate}) - {p.startTime}',
  'Day 0 ({formatDate(p.startDate)}) - {p.startTime}'
);
code = code.replace(
  'Day 7 ({p.day7Date}) - {p.day7Time}',
  'Day 7 ({formatDate(p.day7Date)}) - {p.day7Time}'
);
code = code.replace(
  'Day 9 ({p.day9Date}) - {p.day9Time}',
  'Day 9 ({formatDate(p.day9Date)}) - {p.day9Time}'
);
code = code.replace(
  'Day 10 ({p.day10Date}) - {p.day10Time}',
  'Day 10 ({formatDate(p.day10Date)}) - {p.day10Time}'
);

fs.writeFileSync('components/ProtocolManagement.tsx', code);
