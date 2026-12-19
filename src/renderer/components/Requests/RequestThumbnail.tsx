import type { TranslationRequest } from '@/shared/translation-requests-types';
import { getGameImageUrl } from '../../utils/imageUrl';

const steamHeaderUrl = (appId: number) =>
  `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;

interface RequestThumbnailProps {
  request: Pick<TranslationRequest, 'iconPath' | 'steamAppId'>;
}

export function RequestThumbnail({ request }: RequestThumbnailProps) {
  const url =
    getGameImageUrl(request.iconPath) ??
    (request.steamAppId === null ? null : steamHeaderUrl(request.steamAppId));

  return (
    <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-glass">
      {url && (
        <img
          src={url}
          alt=""
          draggable={false}
          decoding="async"
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
