export type TranslationRequestStatus = 'fundraising' | 'queued' | 'in-work';

interface RequestBase {
  id: number;
  steamAppId: number;
  name: string;
  createdAt: string;
  votes: number;
}

export type TranslationRequest =
  | (RequestBase & { status: 'fundraising'; raised: number; goal: number })
  | (RequestBase & { status: 'queued'; queuePosition: number })
  | (RequestBase & { status: 'in-work'; etaWeeks: number });

export function requestThumbnailUrl(request: TranslationRequest): string {
  return `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${request.steamAppId}/header.jpg`;
}

export function requestStoreUrl(request: TranslationRequest): string {
  return `https://store.steampowered.com/app/${request.steamAppId}`;
}

export function requestSiteUrl(id: number): string {
  return `https://lbklauncher.com/requests?id=${id}`;
}
