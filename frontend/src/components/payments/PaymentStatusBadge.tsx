import React from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

interface PaymentStatusBadgeProps {
  isReversed: boolean;
  reversalReason?: string | null;
  className?: string;
}

export const PaymentStatusBadge: React.FC<PaymentStatusBadgeProps> = ({
  isReversed,
  reversalReason,
  className = '',
}) => {
  if (isReversed) {
    return (
      <div className={`inline-flex flex-col items-center ${className}`}>
        <span
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200"
          title={reversalReason ? `Reversal Reason: ${reversalReason}` : 'Payment Reversed'}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
          <span>REVERSED</span>
        </span>
        {reversalReason && (
          <span
            className="text-[10px] text-rose-600 mt-0.5 max-w-[140px] truncate font-medium"
            title={reversalReason}
          >
            {reversalReason}
          </span>
        )}
      </div>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}
    >
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
      <span>COMPLETED</span>
    </span>
  );
};
