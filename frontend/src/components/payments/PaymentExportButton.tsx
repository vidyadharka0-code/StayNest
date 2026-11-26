import React, { useState } from 'react';
import { PaymentDto } from '../../types/payment.types';
import { FileSpreadsheet } from 'lucide-react';

interface PaymentExportButtonProps {
  payments: PaymentDto[];
  totalRecords: number;
}

/**
 * Escapes CSV field value safely
 */
function escapeCsv(val: any): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const PaymentExportButton: React.FC<PaymentExportButtonProps> = ({
  payments,
  totalRecords,
}) => {
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCsv = () => {
    if (payments.length === 0) {
      alert('No payment records to export.');
      return;
    }

    try {
      setIsExporting(true);

      const headers = [
        'Payment ID',
        'Payment Date',
        'Member Name',
        'Phone',
        'Billing Period',
        'Amount (INR)',
        'Payment Method',
        'Transaction Reference',
        'Status',
        'Is Reversed',
        'Reversal Reason',
        'Reversed At',
        'Created At',
      ];

      const rows = payments.map((p) => [
        p.id,
        p.paymentDate,
        p.member?.fullName || '',
        p.member?.phone || '',
        p.rentRecord?.billingPeriod || '',
        Number(p.amount).toFixed(2),
        p.paymentMethod,
        p.transactionReference || '',
        p.isReversed ? 'REVERSED' : 'COMPLETED',
        p.isReversed ? 'YES' : 'NO',
        p.reversalReason || '',
        p.reversedAt || '',
        p.createdAt,
      ]);

      const csvContent = [
        headers.map(escapeCsv).join(','),
        ...rows.map((r) => r.map(escapeCsv).join(',')),
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const today = new Date().toISOString().split('T')[0];
      link.href = url;
      link.setAttribute('download', `staynest-payments-${today}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert('Failed to generate payments CSV. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button
      onClick={handleExportCsv}
      disabled={isExporting || payments.length === 0}
      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg shadow-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      title={
        totalRecords > payments.length
          ? `Exports the ${payments.length} currently loaded payment records`
          : 'Export payment records to CSV'
      }
    >
      <FileSpreadsheet className="w-3.5 h-3.5 text-slate-600" />
      <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
    </button>
  );
};
