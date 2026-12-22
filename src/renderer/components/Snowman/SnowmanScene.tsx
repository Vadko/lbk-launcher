import { useId } from 'react';
import { t } from '@/shared/i18n/i18n';
import { useSnowmanStore } from '../../store/useSnowmanStore';
import { sceneMarkup } from '../../utils/snowmanMarkup';
import { svgIdSuffix } from '../../utils/svgIdSuffix';

export function SnowmanScene() {
  const equipped = useSnowmanStore((state) => state.equipped);
  const suffix = svgIdSuffix(useId());
  return (
    <div
      role="img"
      aria-label={t('snowman.sceneLabel')}
      className="w-full overflow-hidden rounded-2xl [&>svg]:block [&>svg]:w-full [&>svg]:h-auto"
      // The markup is built from the bundled art only, never from outside input
      dangerouslySetInnerHTML={{ __html: sceneMarkup(equipped, suffix) }}
    />
  );
}
