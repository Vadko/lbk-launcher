import type { LinkApp } from '../../shared/types';
import { openAppLink, openLinkInApp } from '../utils/app-links';
import { createHandleOr } from './handle-or';

const handleOr = createHandleOr('Links');

// handleOr has logged it; a link that did not open leaves nothing for the renderer to show
const orNothing = (): void => undefined;

export function setupLinksHandlers(): void {
  handleOr(
    'open-app-link',
    (app: LinkApp, url: string) => openAppLink(app, url),
    orNothing
  );
  handleOr('open-link-in-app', (url: string) => openLinkInApp(url), orNothing);
}
