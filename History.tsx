

import React from 'react';
import { ReportHistoryItem } from '../types';
import { Download, FileText, Printer } from 'lucide-react';

interface HistoryProps {
    items: ReportHistoryItem[];
    onDownload: (item: ReportHistoryItem) => void;
    currentUser: any; // Added currentUser prop
}

const History: React.FC<HistoryProps> = ({ items, onDownload, currentUser }) => {
  
  const handlePdf = (item: ReportHistoryItem) => {
    if (!item.content) return;
    const printWindow = window.open('', '', 'height=800,width=800');
    if (printWindow) {
        printWindow.document.write('<html><head><title>' + item.title + '</title>');
        printWindow.document.write('<style>body { font-family: "Courier New", Courier, monospace; padding: 40px; color: #000; } h1 { text-decoration: underline; text-transform: uppercase; } .header { margin-bottom: 30px; border-bottom: 2px solid #000; padding-bottom: 10px; } </style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(`<div class="header"><h1>${item.title}</h1><p><strong>DATE:</strong> ${item.date}</p></div>`);
        printWindow.document.write(`<pre style="white-space: pre-wrap; font-family: inherit;">${item.content}</pre>`);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.print();
    }
  };

  // Filter items by current user's ID
  const userReports = items.filter(item => currentUser && item.userId === currentUser.id);

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <div className="bg-calibrex-surface border border-calibrex-surface-light rounded-lg p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-bold text-calibrex-gold mb-4 sm:mb-6 flex items-center gap-2">
          📋 Report History
        </h2>

        {userReports.length === 0 ? (
            <div className="text-center py-8 sm:py-12 text-calibrex-muted border border-dashed border-calibrex-surface-light rounded">
                <p className="text-sm">No reports generated in this session.</p>
                <p className="text-xs mt-2 opacity-70">Go to Dashboard or Report Generator to create intelligence briefs.</p>
            </div>
        ) : (
            <div className="space-y-3">
            {userReports.map((item) => (
                <div key={item.id} className="bg-calibrex-surface-light p-3 sm:p-4 rounded flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4 border border-transparent hover:border-calibrex-teal/30 transition-colors">
                <div className="flex items-center gap-3">
                    <div className="p-1.5 sm:p-2 bg-calibrex-navy rounded text-calibrex-teal">
                        <FileText size={18} sm:size={20} />
                    </div>
                    <div>
                        <p className="text-calibrex-text font-bold text-sm mb-1">{item.title}</p>
                        <p className="text-calibrex-muted text-[10px] uppercase tracking-wider">
                            Generated: {item.date} | Format: {item.format}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2 shrink-0">
                     <button 
                        onClick={() => handlePdf(item)}
                        className="flex items-center gap-2 bg-transparent border border-calibrex-teal text-calibrex-teal hover:bg-calibrex-teal/10 px-3 py-1.5 sm:px-4 sm:py-2 rounded text-[10px] font-bold uppercase tracking-wide transition-colors whitespace-nowrap"
                        title="Print as PDF"
                    >
                        <Printer size={12} sm:size={14} />
                        PDF
                    </button>
                    <button 
                        onClick={() => onDownload(item)}
                        className="flex items-center gap-2 bg-transparent border border-calibrex-teal text-calibrex-teal hover:bg-calibrex-teal/10 px-3 py-1.5 sm:px-4 sm:py-2 rounded text-[10px] font-bold uppercase tracking-wide transition-colors whitespace-nowrap"
                        title="Download Text File"
                    >
                        <Download size={12} sm:size={14} />
                        TXT
                    </button>
                </div>
                </div>
            ))}
            </div>
        )}
      </div>
    </div>
  );
};

export default History;
