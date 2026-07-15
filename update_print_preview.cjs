const fs = require('fs');
let code = fs.readFileSync('components/PrintPreview.tsx', 'utf8');

const newDownloadPdf = `
  const downloadPdf = async () => {
    setIsDownloading(true);
    try {
      const { jsPDF } = await import('jspdf');
      const autoTable = (await import('jspdf-autotable')).default;
      
      const doc = new jsPDF(orientation === 'landscape' ? 'l' : 'p', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      
      // Extract data for autoTable
      const tableHead = [columns.map(c => c.header)];
      const tableBody = data.map(row => 
        columns.map(col => {
          const val = col.field.includes('.') 
            ? col.field.split('.').reduce((obj, key) => obj?.[key], row)
            : row[col.field];
          // use format if exists, otherwise raw value. But format returns ReactNode, so we need plain text.
          // let's try to get string representation.
          if (col.format) {
            const formatted = col.format(val, row);
            if (typeof formatted === 'string' || typeof formatted === 'number') return formatted;
            return val;
          }
          return val;
        })
      );

      autoTable(doc, {
        head: tableHead,
        body: tableBody,
        startY: 40,
        theme: 'grid',
        styles: { fontSize: compact ? 9 : 10, cellPadding: 2, textColor: [0,0,0], lineColor: [0,0,0], lineWidth: 0.1 },
        headStyles: { fillColor: [240, 240, 240], textColor: [0,0,0], fontStyle: 'bold' },
        didDrawPage: function (dataInfo) {
          // Header
          doc.setFontSize(20);
          doc.setFont('helvetica', 'bold');
          doc.text('Iqbal Dairy Farm', pageWidth / 2, 15, { align: 'center' });
          
          doc.setFontSize(14);
          doc.setFont('helvetica', 'bold');
          doc.text('Management System Report', pageWidth / 2, 22, { align: 'center' });
          
          doc.setFontSize(10);
          doc.setFont('helvetica', 'normal');
          doc.text(\`Module Name: \${title}\`, 14, 32);
          doc.text(\`Printed Date: \${printedDate}\`, pageWidth - 14, 32, { align: 'right' });
          
          doc.line(14, 35, pageWidth - 14, 35);
          
          // Footer
          doc.line(14, pageHeight - 15, pageWidth - 14, pageHeight - 15);
          
          const str = 'Page ' + doc.internal.getNumberOfPages();
          // Total page number plugin only available in some circumstances, 
          // but we can just put "Page X" or "Page X of Y" using putTotalPages
          if (typeof doc.putTotalPages === 'function') {
            doc.text(str + ' of ' + '{total_pages_count_string}', pageWidth - 14, pageHeight - 10, { align: 'right' });
          } else {
            doc.text(str, pageWidth - 14, pageHeight - 10, { align: 'right' });
          }
        },
        margin: { top: 40, bottom: 20 }
      });
      
      // Add summary if exists
      if (summary && summary.length > 0) {
        const finalY = (doc as any).lastAutoTable.finalY || 40;
        if (finalY + 30 > pageHeight) {
          doc.addPage();
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          let currentY = 50;
          summary.forEach((item) => {
            doc.text(\`\${item.label}: \${item.value}\`, 14, currentY);
            currentY += 8;
          });
        } else {
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          let currentY = finalY + 10;
          summary.forEach((item) => {
            doc.text(\`\${item.label}: \${item.value}\`, 14, currentY);
            currentY += 8;
          });
        }
      }
      
      if (typeof doc.putTotalPages === 'function') {
        doc.putTotalPages('{total_pages_count_string}');
      }
      
      doc.save(\`\${title.replace(/\\s+/g, '_')}_Report_\${getLocalDateString().split('T')[0]}.pdf\`);
    } catch (e) {
      console.error(e);
      alert('Error generating PDF');
    } finally {
      setIsDownloading(false);
    }
  };
`;

code = code.replace(/const downloadPdf = async \(\) => {[\s\S]*?const CHUNK_SIZE = 20;/m, newDownloadPdf.trim() + '\n\n  const CHUNK_SIZE = 20;');

fs.writeFileSync('components/PrintPreview.tsx', code);
