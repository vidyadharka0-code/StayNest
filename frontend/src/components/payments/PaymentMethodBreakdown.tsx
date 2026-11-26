import React from 'react';
import { PaymentSummaryDto, PaymentMethod } from '../../types/payment.types';
import { formatCurrency } from '../../utils/formatters';
import {
  Banknote,
  Smartphone,
  Landmark,
  CreditCard,
  FileCheck2,
  HelpCircle,
  PieChart,
} from 'lucide-react';

interface PaymentMethodBreakdownProps {
  summary: PaymentSummaryDto | null;
  isLoading?: boolean;
}

interface MethodItem {
  key: PaymentMethod;
  label: string;
  amount: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgColor: string;
  barColor: string;
}

export const PaymentMethodBreakdown: React.FC<PaymentMethodBreakdownProps> = ({
  summary,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm animate-pulse space-y-4">
        <div className="h-5 bg-slate-200 rounded w-1/4" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-20 bg-slate-100 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const totalCollected = summary?.totalCollected || 0;

  const methods: MethodItem[] = [
    {
      key: 'UPI',
      label: 'UPI / QR',
      amount: summary?.upiCollection || 0,
      icon: Smartphone,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      barColor: 'bg-indigo-500',
    },
    {
      key: 'CASH',
      label: 'Cash',
      amount: summary?.cashCollection || 0,
      icon: Banknote,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      barColor: 'bg-emerald-500',
    },
    {
      key: 'BANK_TRANSFER',
      label: 'Bank Transfer',
      amount: summary?.bankTransferCollection || 0,
      icon: Landmark,
      color: 'text-sky-600',
      bgColor: 'bg-sky-50',
      barColor: 'bg-sky-500',
    },
    {
      key: 'CARD',
      label: 'Card / POS',
      amount: summary?.cardCollection || 0,
      icon: CreditCard,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      barColor: 'bg-amber-500',
    },
    {
      key: 'CHEQUE',
      label: 'Cheque',
      amount: summary?.chequeCollection || 0,
      icon: FileCheck2,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      barColor: 'bg-purple-500',
    },
    {
      key: 'OTHER',
      label: 'Other',
      amount: summary?.otherCollection || 0,
      icon: HelpCircle,
      color: 'text-slate-600',
      bgColor: 'bg-slate-100',
      barColor: 'bg-slate-400',
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <PieChart className="w-5 h-5 text-slate-700" />
          <h3 className="font-semibold text-slate-900 text-sm">
            Collection by Payment Method
          </h3>
        </div>
        <span className="text-xs text-slate-500">
          Total: <span className="font-semibold text-slate-800">{formatCurrency(totalCollected)}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {methods.map((m) => {
          const Icon = m.icon;
          const percentage =
            totalCollected > 0 ? ((m.amount / totalCollected) * 100).toFixed(1) : '0.0';

          return (
            <div
              key={m.key}
              className="p-3 rounded-lg border border-slate-100 hover:border-slate-200 bg-slate-50/50 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-600 truncate">
                  {m.label}
                </span>
                <div className={`p-1.5 rounded-md ${m.bgColor} ${m.color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>

              <div>
                <div className="text-sm font-bold text-slate-900">
                  {formatCurrency(m.amount)}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                  <span>{percentage}%</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1 mt-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${m.barColor}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
