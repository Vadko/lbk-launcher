import { t } from '@/shared/i18n/i18n';
import { REQUEST_ROW_STYLE } from './requestRowStyle';

export function RequestsColumnHeader() {
  return (
    <div
      className={`${REQUEST_ROW_STYLE} hidden border border-transparent px-4 text-xs font-semibold text-text-muted @4xl:grid`}
    >
      <span>{t('translationRequests.column.game')}</span>
      <span>{t('translationRequests.column.status')}</span>
      <span>{t('translationRequests.column.progress')}</span>
      <span>{t('translationRequests.column.votes')}</span>
    </div>
  );
}
