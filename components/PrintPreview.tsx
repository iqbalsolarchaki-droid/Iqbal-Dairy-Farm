import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

export interface PrintColumn<T = any> {
  header: string;
  field: string;
  align?: 'left' | 'center' | 'right';
  format?: (val: any, row: T) => React.ReactNode;
}

export interface PrintSummaryItem {
  label: string;
  value: string | number;
}

export interface PrintPreviewProps {
  title: string;
  columns: PrintColumn[];
  data: any[];
  summary?: PrintSummaryItem[];
  orientation?: 'portrait' | 'landscape';
  compact?: boolean; pdfFontSize?: number;
  onClose: () => void;
}

export const PrintPreview: React.FC<PrintPreviewProps> = ({ title, columns, data, summary, orientation = 'portrait', compact = false, pdfFontSize, onClose }) => {
  const [mounted, setMounted] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  const handlePrintClick = () => {
    setShowConfirm(true);
  };

  const confirmPrint = () => {
    setShowConfirm(false);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const now = new Date();
  const printedDate = now.toLocaleDateString('en-GB'); // DD/MM/YYYY
  const printedTime = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); // HH:MM

  const [isDownloading, setIsDownloading] = useState(false);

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
        styles: { fontSize: pdfFontSize || (compact ? 9 : 10), cellPadding: 2, textColor: [0,0,0], lineColor: [0,0,0], lineWidth: 0.1 },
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
          doc.text(`Module Name: ${title}`, 14, 32);
          doc.text(`Printed Date: ${printedDate}`, pageWidth - 14, 32, { align: 'right' });
          
          doc.line(14, 35, pageWidth - 14, 35);
          
          // Footer
          doc.line(14, pageHeight - 15, pageWidth - 14, pageHeight - 15);
          
          const str = 'Page ' + (doc as any).internal.getNumberOfPages();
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
            doc.text(`${item.label}: ${item.value}`, 14, currentY);
            currentY += 8;
          });
        } else {
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          let currentY = finalY + 10;
          summary.forEach((item) => {
            doc.text(`${item.label}: ${item.value}`, 14, currentY);
            currentY += 8;
          });
        }
      }
      
      if (typeof doc.putTotalPages === 'function') {
        doc.putTotalPages('{total_pages_count_string}');
      }
      
      doc.save(`${title.replace(/\s+/g, '_')}_Report_${getLocalDateString().split('T')[0]}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Error generating PDF');
    } finally {
      setIsDownloading(false);
    }
  };

  const CHUNK_SIZE = 20;
  const pagesData = [];
  for (let i = 0; i < data.length; i += CHUNK_SIZE) {
    pagesData.push(data.slice(i, i + CHUNK_SIZE));
  }
  if (pagesData.length === 0) pagesData.push([]);

  const content = (
    <div className="fixed inset-0 z-[9999] bg-[#0a192f] bg-opacity-80 flex flex-col print-preview-overlay overflow-y-auto">
      {/* Toolbar */}
      <div className="bg-[#112240] p-4 flex flex-wrap justify-between items-center shadow-md no-print gap-2 text-white-force dark:text-white-force sticky top-0 z-[10000]">
        <h2 className="text-xl font-bold text-white-force">Print Preview - {title}</h2>
        <div className="flex gap-4">
          <button onClick={downloadPdf} disabled={isDownloading} className="bg-emerald-600 text-white-force px-6 py-2 rounded-lg font-bold hover:bg-emerald-700 disabled:opacity-50">
            {isDownloading ? 'Saving...' : 'Download PDF'}
          </button>
          <button onClick={handlePrintClick} className="bg-blue-600 text-white-force px-6 py-2 rounded-lg font-bold hover:bg-blue-700 dark:text-white-force">
            Print Report
          </button>
          <button onClick={onClose} className="bg-[#0a192f]0 text-white-force px-6 py-2 rounded-lg font-bold hover:bg-gray-600">
            Close
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black bg-opacity-50 no-print">
          <div className="bg-[#112240] p-6 rounded-xl shadow-2xl max-w-sm w-full text-center text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4 text-white-force">Confirm Print</h3>
            <p className="text-gray-600 mb-6">Do you want to print this report?</p>
            <div className="flex justify-center gap-4">
              <button 
                onClick={confirmPrint}
                className="px-6 py-2 bg-blue-600 text-white-force rounded-lg font-bold hover:bg-blue-700 dark:text-white-force"
              >
                Yes, Print
              </button>
              <button 
                onClick={() => setShowConfirm(false)}
                className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg font-bold hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Area */}
      <div className="flex-1 p-4 md:p-8 flex flex-col items-center gap-8 bg-gray-200 print:bg-white print:p-0 text-black print-container">
        {pagesData.map((pageRows, pageIndex) => (
          <div key={pageIndex} className="single-print-page bg-white shadow-2xl text-black mx-auto break-after-page" style={{ width: orientation === 'landscape' ? '297mm' : '210mm', minHeight: orientation === 'landscape' ? '210mm' : '297mm', padding: '10mm', boxSizing: 'border-box', backgroundColor: 'white' }}>
            {/* Header */}
            <div className="text-center mb-6 border-b-2 border-black pb-4 text-black">
              <h1 className="text-3xl font-bold uppercase tracking-wider mb-1 text-black" style={{ fontFamily: 'Arial' }}>Iqbal Dairy Farm</h1>
              <h2 className="text-xl font-semibold mb-2 text-black" style={{ fontFamily: 'Arial' }}>Management System Report</h2>
              <div className="flex justify-between text-base mt-4 text-black" style={{ fontFamily: 'Arial' }}>
                <div className="text-left text-black">
                  <p><strong>Module Name:</strong> {title}</p>
                </div>
                <div className="text-right text-black">
                  <p><strong>Printed Date:</strong> {printedDate}</p>
                  <p><strong>Page:</strong> {pageIndex + 1} of {pagesData.length}</p>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden w-full bg-white">
              <table className="w-full table-auto border-collapse mb-6 text-base print-table text-black bg-white" style={{ fontFamily: 'Arial', fontSize: '10pt', width: '100%' }}>
                <thead>
                  <tr className="text-black">
                    {columns.map((col, i) => (
                      <th key={i} className={`border border-black p-2 bg-gray-100 font-bold text-${col.align || 'left'} text-black ${compact ? 'text-[13px] font-bold !p-1' : ''}`}>
                        {col.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-black bg-white">
                  {pageRows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="break-inside-avoid text-black">
                      {columns.map((col, colIndex) => {
                        const val = col.field.includes('.') 
                          ? col.field.split('.').reduce((obj, key) => obj?.[key], row)
                          : row[col.field];
                        return (
                          <td key={colIndex} className={`border border-black p-2 text-${col.align || 'left'} text-black ${compact ? 'text-[13px] font-bold !p-1' : ''}`}>
                            {col.format ? col.format(val, row) : val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer Summary - Only on last page */}
            {pageIndex === pagesData.length - 1 && summary && summary.length > 0 && (
              <div className="mt-8 border-t-2 border-black pt-4 break-inside-avoid text-black" style={{ fontFamily: 'Arial' }}>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-black">
                  {summary.map((item, i) => (
                    <div key={i} className="text-base text-black" style={{ fontSize: '12pt' }}>
                      <strong>{item.label}:</strong> {item.value}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  if (!mounted) return null;
  return createPortal(content, document.body);
};
