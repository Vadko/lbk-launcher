import { MessageCircleIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';

export function FeedbackLink() {
  return (
    <a
      href="https://t.me/lbk_launcher_bot"
      target="_blank"
      rel="noopener noreferrer"
      data-gamepad-modal-item
      className="w-full flex items-center gap-3 p-4 rounded-xl bg-glass border border-border hover:bg-glass-hover hover:border-border-hover transition-all duration-300"
    >
      <div className="w-10 h-10 rounded-lg bg-linear-to-br/srgb from-[#0088cc] to-[#00aaff] flex items-center justify-center shrink-0">
        <MessageCircleIcon size={20} color="#ffffff" />
      </div>
      <div className="flex-1 text-left">
        <h4 className="text-sm font-semibold text-text-main">
          {t('settings.feedback.title')}
        </h4>
        <p className="text-xs text-text-muted">{t('settings.feedback.description')}</p>
      </div>
    </a>
  );
}
