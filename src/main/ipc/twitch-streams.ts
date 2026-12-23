import { fetchTwitchStreams } from '../twitch-streams';
import { createHandleOr, orNull } from './handle-or';

const handleOr = createHandleOr('Twitch');

export function setupTwitchStreamsHandlers(): void {
  handleOr('twitch:streams', fetchTwitchStreams, orNull);
}
