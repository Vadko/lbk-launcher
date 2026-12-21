import { Download } from 'lucide';
import { t } from '@/shared/i18n/i18n';
import { useActionPhase } from '../../hooks/useActionPhase';
import { useSnowmanStore } from '../../store/useSnowmanStore';
import { renderSnowmanPng } from '../../utils/renderSnowmanPng';
import { SCENE_HEIGHT, SCENE_WIDTH } from '../../utils/snowmanArt';
import { sceneMarkup } from '../../utils/snowmanMarkup';
import { AppActionIcon } from '../ui/AppActionIcon';
import { Button } from '../ui/Button';

const PNG_SCALE = 2;

export function SnowmanSaveButton() {
  const equipped = useSnowmanStore((state) => state.equipped);
  const save = useActionPhase();

  const handleSave = async () => {
    if (save.isBusy) {
      return;
    }
    const result = await save.attempt(
      () =>
        renderSnowmanPng(
          sceneMarkup(equipped, 'png', PNG_SCALE),
          SCENE_WIDTH * PNG_SCALE,
          SCENE_HEIGHT * PNG_SCALE
        ).then((png) => window.electronAPI.saveSnowmanImage(png)),
      { label: 'Snowman', isSuccess: (r) => r.success || 'canceled' in r }
    );
    if (result && !result.success && 'canceled' in result) {
      save.reset();
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="primary"
        onClick={() => void handleSave()}
        aria-busy={save.isPending}
        icon={<AppActionIcon phase={save.phase} icon={Download} size={18} />}
        data-gamepad-modal-item
      >
        {t('snowman.save')}
      </Button>
      {save.phase === 'error' && (
        <p className="text-xs text-red-400">{t('snowman.saveFailed')}</p>
      )}
    </div>
  );
}
