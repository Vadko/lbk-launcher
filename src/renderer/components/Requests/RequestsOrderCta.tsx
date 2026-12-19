import { PlusIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import { Button } from '../ui/Button';

interface RequestsOrderCtaProps {
  onOrder: () => void;
}

export function RequestsOrderCta({ onOrder }: RequestsOrderCtaProps) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-border bg-glass p-10">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 className="font-head text-[22px] font-bold text-text-main">
          {t('translationRequests.order.title')}
        </h2>
        <p className="text-text-muted">{t('translationRequests.order.text')}</p>
      </div>
      <Button
        variant="gradient"
        width="narrow"
        className="min-h-12! from-color-main! to-color-mixed! px-5! py-2! font-bold"
        icon={<PlusIcon size={20} />}
        data-gamepad-action
        onClick={onOrder}
      >
        {t('translationRequests.order.action')}
      </Button>
    </section>
  );
}
