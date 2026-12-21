import { randomUUID } from 'node:crypto';
import { A, F } from '@mobily/ts-belt';
import * as Sentry from '@sentry/electron/main';
import { trackAdEvents } from './tracking';

export type AdEventType = 'view' | 'viewable' | 'click';
export type RolloutArm = 'in' | 'out';

export interface AdEvent {
  event_id: string;
  serve_id: string;
  type: AdEventType;
  occurred_at: string;
}

// A view and its viewable second go out in one request
const FLUSH_DELAY_MS = 3000;

const pending: AdEvent[] = [];
const rollout: { arm?: RolloutArm } = {};

export async function flushAdEvents(): Promise<void> {
  const events = pending.splice(0);
  if (A.isNotEmpty(events)) {
    await trackAdEvents(events);
  }
}

const scheduleFlush = F.debounce(() => void flushAdEvents(), FLUSH_DELAY_MS);

export function queueAdEvent(serveId: string, type: AdEventType): void {
  pending.push({
    event_id: randomUUID(),
    serve_id: serveId,
    type,
    occurred_at: new Date().toISOString(),
  });
  scheduleFlush();
}

// The server puts this machine on one side of the ad rollout, so crashes and sessions can be compared between the sides
export function joinRolloutArm(arm: RolloutArm): void {
  rollout.arm = arm;
  Sentry.setTag('ad_rollout_arm', arm);
}

export function currentRolloutArm(): RolloutArm | undefined {
  return rollout.arm;
}
