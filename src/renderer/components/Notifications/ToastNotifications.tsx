import { AnimatePresence, motion } from 'framer-motion';
import {
  BookmarkCheckIcon,
  DownloadIcon,
  LanguagesIcon,
  MessageSquareCheckIcon,
  MessageSquareIcon,
  MessageSquareXIcon,
  RefreshCwIcon,
  TrendingUpIcon,
  XIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import type { ToastNotification } from '../../store/subscriptions/types';
import { useChangelogStore } from '../../store/useChangelogStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useSnowmanStore } from '../../store/useSnowmanStore';
import { useSubscriptionsStore } from '../../store/useSubscriptionsStore';
import { gameLink } from '../../utils/gameLink';
import { notificationMessage } from '../../utils/notificationMessage';
import { SnowmanIcon } from '../Icons/SnowmanIcon';

const getToastIcon = (type: ToastNotification['type']) => {
  switch (type) {
    case 'status-change':
      return <LanguagesIcon size={20} className="text-white" />;
    case 'version-update':
      return <RefreshCwIcon size={20} className="text-white" />;
    case 'app-update':
      return <DownloadIcon size={20} className="text-white" />;
    case 'progress-change':
      return <TrendingUpIcon size={20} className="text-white" />;
    case 'first-favorite':
      return <BookmarkCheckIcon size={20} className="text-text-dark" />;
    case 'feedback-reply':
      return <MessageSquareIcon size={20} className="text-white" />;
    case 'review-rejected':
      return <MessageSquareXIcon size={20} className="text-white" />;
    case 'review-published':
      return <MessageSquareCheckIcon size={20} className="text-white" />;
    case 'snowman-part':
      return <SnowmanIcon size={20} className="text-white" />;
    default:
      return <RefreshCwIcon size={20} className="text-white" />;
  }
};

const getToastGradient = (type: ToastNotification['type']) => {
  switch (type) {
    case 'status-change':
      return 'from-green-500 to-green-600';
    case 'version-update':
      return 'from-color-accent to-color-main';
    case 'app-update':
      return 'from-color-main to-color-accent';
    case 'progress-change':
      return 'from-color-mixed to-color-mixed';
    case 'first-favorite':
      return 'from-color-mixed to-color-mixed';
    case 'feedback-reply':
      return 'from-color-main to-color-accent';
    case 'review-rejected':
      return 'from-red-500 to-red-600';
    case 'review-published':
      return 'from-green-500 to-green-600';
    case 'snowman-part':
      return 'from-color-main to-color-accent';
    default:
      return 'from-color-accent to-color-main';
  }
};

const getToastBorder = (type: ToastNotification['type']) => {
  switch (type) {
    case 'status-change':
      return 'border-green-500';
    case 'version-update':
      return 'border-color-accent';
    case 'app-update':
      return 'border-color-main';
    case 'first-favorite':
      return 'border-color-mixed';
    case 'progress-change':
      return 'border-color-mixed';
    case 'feedback-reply':
      return 'border-color-main';
    case 'review-rejected':
      return 'border-red-500';
    case 'review-published':
      return 'border-green-500';
    case 'snowman-part':
      return 'border-color-main';
    default:
      return 'border-color-accent';
  }
};

export function ToastNotifications() {
  const navigate = useNavigate();
  const toasts = useSubscriptionsStore((state) => state.toasts);
  const dismissToast = useSubscriptionsStore((state) => state.dismissToast);
  const setSpecialFilter = useSettingsStore((state) => state.setSpecialFilter);

  const handleToastClick = (toast: ToastNotification) => {
    if (toast.type === 'app-update') {
      useChangelogStore.getState().openModal();
      dismissToast(toast.id);
      return;
    }

    if (toast.type === 'snowman-part') {
      useSnowmanStore.getState().openModal();
      dismissToast(toast.id);
      return;
    }

    // For first favorite notification, apply the favorites filter
    if (toast.type === 'first-favorite') {
      setSpecialFilter('favorite-translations');
      dismissToast(toast.id);
      return;
    }

    navigate(gameLink(toast));
    dismissToast(toast.id);
  };

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-12 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className={`notification-toast border ${getToastBorder(toast.type)} rounded-xl p-4 shadow-lg min-w-[320px] max-w-[400px] pointer-events-auto cursor-pointer transition-transform`}
            onClick={() => handleToastClick(toast)}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-lg bg-linear-to-br/srgb ${getToastGradient(toast.type)} flex items-center justify-center shrink-0`}
              >
                {getToastIcon(toast.type)}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-white mb-1">
                  {t(`notificationToast.${toast.type}`)}
                </h4>
                <p className="text-xs text-text-muted">
                  {toast.gameName ? `${toast.gameName} • ` : ''}
                  {notificationMessage(toast)}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  dismissToast(toast.id);
                }}
                className="shrink-0 w-6 h-6 rounded-lg hover:bg-glass-hover transition-colors flex items-center justify-center"
              >
                <XIcon size={14} className="text-text-muted" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
