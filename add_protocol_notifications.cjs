const fs = require('fs');
let code = fs.readFileSync('components/Dashboard.tsx', 'utf8');

const newCode = `
  const protocolNotifications = (state.protocols || []).flatMap(p => {
    const alerts = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const checkDate = (dateStr, stepName, timeStr) => {
      if (!dateStr) return;
      const d = new Date(dateStr);
      d.setHours(0, 0, 0, 0);
      const diffTime = d.getTime() - today.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        alerts.push({
          id: \`protocol-\${p.id}-\${stepName.replace(/\\s+/g, '')}\`,
          type: 'Ovsynch Protocol',
          tag: p.tagNumbers,
          days: diffDays,
          msg: \`\${stepName} for Tags: \${p.tagNumbers} tomorrow at \${timeStr}\`,
          color: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800'
        });
      } else if (diffDays === 0) {
        alerts.push({
          id: \`protocol-\${p.id}-\${stepName.replace(/\\s+/g, '')}\`,
          type: 'Ovsynch Protocol',
          tag: p.tagNumbers,
          days: diffDays,
          msg: \`\${stepName} for Tags: \${p.tagNumbers} today at \${timeStr}\`,
          color: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800'
        });
      }
    };

    checkDate(p.startDate, 'Day 0 (Receptal 5ml)', p.startTime);
    checkDate(p.day7Date, 'Day 7 (Estrumate 4ml)', p.day7Time);
    checkDate(p.day9Date, 'Day 9 (Receptal 5ml)', p.day9Time);
    checkDate(p.day10Date, 'Day 10 (A.I)', p.day10Time);

    return alerts;
  }).filter(n => n && !(state.dismissedNotifications || []).includes(n.id));

  const allNotifications = [...notifications, ...heiferNotifications, ...protocolNotifications];
`;

code = code.replace(
  /const allNotifications = \[\.\.\.notifications, \.\.\.heiferNotifications\];/,
  newCode.trim()
);

fs.writeFileSync('components/Dashboard.tsx', code);
