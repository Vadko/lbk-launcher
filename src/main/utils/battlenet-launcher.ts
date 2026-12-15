import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { getBattleNetClientPath } from '../game-detector/battlenet';
import { battleNetExecCode } from './battlenet-exec-codes';
import { watchGameProcesses } from './processes-under-dir';

interface BattleNetGame {
  uid: string;
  productCode: string | null;
  installDir: string;
}

interface LaunchResult {
  success: boolean;
  error?: string;
}

// A cold client drops --exec until it has signed in, with no signal of when; a resend to a running game starts nothing
const RESEND_MS = 2_000;
// A cold agent plus a login challenge took 24 s to sign in, and it drops the exec for a few seconds after that
const GIVE_UP_MS = 60_000;
// A game the player just quit takes a few seconds to exit; one still there after this was already running
const PREVIOUS_RUN_MS = 10_000;

type LaunchOutcome = 'started' | 'already-running' | 'timed-out';

const OUTCOME_LOGS: Record<LaunchOutcome, (uid: string) => void> = {
  started: (uid) => console.log(`[BattleNet] ${uid} started`),
  'already-running': (uid) => console.log(`[BattleNet] ${uid} was already running`),
  'timed-out': (uid) =>
    console.warn(`[BattleNet] ${uid} did not start within ${GIVE_UP_MS} ms`),
};

interface LaunchWatch {
  exe: string;
  args: string[];
  uid: string;
  sentAt: number;
  // The game's processes before the first send, so a previous run does not count as this launch
  before: ReadonlySet<number>;
  readPids: () => Promise<number[] | null>;
}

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

// product.db's state stamp also moves while the client handles an exit, so only the game's own process proves a launch
async function resendUntilStarted(watch: LaunchWatch): Promise<LaunchOutcome> {
  await sleep(RESEND_MS);
  const pids = await watch.readPids();
  const elapsed = Date.now() - watch.sentAt;
  if (pids?.some((pid) => !watch.before.has(pid))) {
    return 'started';
  }
  if (pids && pids.length > 0 && elapsed >= PREVIOUS_RUN_MS) {
    return 'already-running';
  }
  if (elapsed >= GIVE_UP_MS) {
    return 'timed-out';
  }
  // Only with the folder seen empty: a resend that lands after the player quits would start the game again
  if (pids && pids.length === 0) {
    // The client ignores the exec for about 6 s after the game exits, until it notices the exit
    console.log(`[BattleNet] ${watch.uid} not started yet, resending`);
    await runClient(watch.exe, watch.args);
  }
  return resendUntilStarted(watch);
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
  const readPids = watchGameProcesses(game.installDir);
  const before = new Set((await readPids()) ?? []);
  const sentAt = Date.now();
  console.log(`[BattleNet] Launching ${game.uid} as ${code}`);
  if (!(await runClient(exe, args))) {
    return { success: false, error: 'Battle.net.exe did not start' };
  }

  // The click is answered at once; the resends wait out a client still signing in
  void resendUntilStarted({ exe, args, uid: game.uid, sentAt, before, readPids }).then(
    (outcome) => OUTCOME_LOGS[outcome](game.uid),
    (error: unknown) => console.error(`[BattleNet] Launch of ${game.uid} failed:`, error)
  );
  return { success: true };
}
