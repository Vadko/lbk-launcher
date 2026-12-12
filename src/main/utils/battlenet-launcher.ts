import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  getBattleNetClientPath,
  getBattleNetStateChangedAt,
} from '../game-detector/battlenet';
import { battleNetExecCode } from './battlenet-exec-codes';

interface BattleNetGame {
  uid: string;
  productCode: string | null;
}

interface LaunchResult {
  success: boolean;
  error?: string;
}

// A cold client drops --exec until it has signed in, with no signal of when; a resend to a running game starts nothing
const RESEND_MS = 2_000;
// A cold agent plus a login challenge took 24 s to sign in, and it drops the exec for a few seconds after that
const GIVE_UP_MS = 60_000;
const SECOND_MS = 1_000;

function runClient(exe: string, args: string[]): Promise<boolean> {
  const child = spawn(exe, args, { detached: true, stdio: 'ignore' });
  child.unref();
  return new Promise((resolve) => {
    child.once('spawn', () => resolve(true));
    child.on('error', (error) => {
      console.error('[BattleNet] Battle.net.exe did not start:', error);
      resolve(false);
    });
  });
}

async function resendUntilStarted(
  exe: string,
  args: string[],
  game: BattleNetGame,
  sentAt: number
): Promise<boolean> {
  await sleep(RESEND_MS);
  // The agent stamps launch and exit in whole seconds; an exit before the send stamps an earlier second
  const stamp = getBattleNetStateChangedAt(game.uid);
  if (stamp !== null && stamp >= Math.floor(sentAt / SECOND_MS) * SECOND_MS) {
    return true;
  }
  if (Date.now() - sentAt >= GIVE_UP_MS) {
    return false;
  }
  console.log(`[BattleNet] ${game.uid} not started yet, resending`);
  await runClient(exe, args);
  return resendUntilStarted(exe, args, game, sentAt);
}

/** Starts the game through Battle.net.exe; fails only when the client cannot be run. */
export async function launchBattleNetGame(game: BattleNetGame): Promise<LaunchResult> {
  const exe = getBattleNetClientPath();
  if (!exe) {
    console.warn('[BattleNet] Battle.net.exe not found');
    return { success: false, error: 'Battle.net.exe not found' };
  }

  const code = battleNetExecCode(game);
  if (!code) {
    // Opens the game's page in the client, where the player presses Play
    console.log(`[BattleNet] No launch code for ${game.uid}, opening its page`);
    return (await runClient(exe, [`--game=${game.uid}`]))
      ? { success: true }
      : { success: false, error: 'Battle.net.exe did not start' };
  }

  // Node quotes an argument with a space, so the command line gets "--exec=launch S1"
  const args = [`--exec=launch ${code}`];
  const sentAt = Date.now();
  console.log(`[BattleNet] Launching ${game.uid} as ${code}`);
  if (!(await runClient(exe, args))) {
    return { success: false, error: 'Battle.net.exe did not start' };
  }

  // The click is answered at once; the resends wait out a client still signing in
  void resendUntilStarted(exe, args, game, sentAt).then(
    (started) =>
      started
        ? console.log(`[BattleNet] ${game.uid} started`)
        : console.warn(`[BattleNet] ${game.uid} did not start within ${GIVE_UP_MS} ms`),
    (error: unknown) => console.error(`[BattleNet] Launch of ${game.uid} failed:`, error)
  );
  return { success: true };
}
