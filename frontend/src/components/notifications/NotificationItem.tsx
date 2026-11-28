import React from 'react';
import { useNavigate } from 'react-router-dom';
import { NotificationDto } from '../../types/notification.types';
import { isSafeInternalUrl } from '../../utils/urlValidation';
import {
  Bell,
  Receipt,
  CreditCard,
  MessageSquareWarning,
  AlertTriangle,
  Check,
  ExternalLink,
} from 'lucide-react';

interface Props {
  notification: NotificationDto;
  onMarkAsRead: (id: number) => void;
}

export const NotificationItem: React.FC<Props> = ({ notification, onMarkAsRead }) => {
  const navigate = useNavigate();

  const formattedDate = new Date(notification.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const getIcon = () => {
    switch (notification.type) {
      case 'RENT_DUE':
        return <Receipt className="w-5 h-5 text-amber-600" />;
      case 'PAYMENT_RECEIVED':
        return <CreditCard className="w-5 h-5 text-emerald-600" />;
      case 'NEW_COMPLAINT':
        return <MessageSquareWarning className="w-5 h-5 text-indigo-600" />;
      case 'MAINTENANCE_ALERT':
        return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case 'GENERAL':
      default:
        return <Bell className="w-5 h-5 text-sky-600" />;
    }
  };

  const getIconBg = () => {
    switch (notification.type) {
      case 'RENT_DUE':
        return 'bg-amber-50 border-amber-200';
      case 'PAYMENT_RECEIVED':
        return 'bg-emerald-50 border-emerald-200';
      case 'NEW_COMPLAINT':
        return 'bg-indigo-50 border-indigo-200';
      case 'MAINTENANCE_ALERT':
        return 'bg-red-50 border-red-200';
      case 'GENERAL':
      default:
        return 'bg-sky-50 border-sky-200';
    }
  };

  const hasSafeActionUrl = isSafeInternalUrl(notification.actionUrl);

  const handleActionClick = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
    if (hasSafeActionUrl && notification.actionUrl) {
      navigate(notification.actionUrl);
    }
  };

  return (
    <div
      className={`p-4 rounded-xl border transition-all ${
        notification.isRead
          ? 'bg-white border-slate-200 text-slate-700'
          : 'bg-sky-50/40 border-sky-200 text-slate-900 shadow-sm'
      }`}
    >
      <div className="flex items-start gap-3.5">
        {/* Icon */}
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${getIconBg()}`}
        >
          {getIcon()}
        </div>

        {/* Text Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h4
              className={`text-sm font-bold truncate ${
                notification.isRead ? 'text-slate-800' : 'text-slate-900'
              }`}
            >
              {notification.title}
            </h4>
            <span className="text-[11px] text-slate-400 flex-shrink-0">
              {formattedDate}
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed mb-3">
            {notification.message}
          </p>

          {/* Action Row */}
          <div className="flex items-center gap-3">
            {hasSafeActionUrl && (
              <button
                type="button"
                onClick={handleActionClick}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
              >
                <span>View Details</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}

            {!notification.isRead && (
              <button
                type="button"
                onClick={() => onMarkAsRead(notification.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Mark as read</span>
              </button>
            )}
          </div>
        </div>

        {/* Unread indicator dot */}
        {!notification.isRead && (
          <div
            className="w-2.5 h-2.5 rounded-full bg-sky-500 flex-shrink-0 mt-1"
            title="Unread notification"
          />
        )}
      </div>
    </div>
  );
};
