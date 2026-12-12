import { A } from '@mobily/ts-belt';

// product.db is a headerless protobuf: Database { repeated ProductInstall product_installs = 1 }

type ProtoField =
  | { field: number; kind: 'varint'; value: number }
  | { field: number; kind: 'bytes'; value: Uint8Array };

interface Read<T> {
  value: T;
  next: number;
}

interface BattleNetProduct {
  uid: string;
  productCode: string;
  installPath: string;
  installed: boolean;
  // Unix ms of the last state change; the agent rewrites it when the game starts and exits
  stateChangedAt: number | null;
}

interface BattleNetProductDb {
  games: readonly BattleNetProduct[];
  // The Battle.net app's own folder, from its entry (uid battle.net, product code bna)
  clientDir: string | null;
}

// The Battle.net app and its update agent list themselves next to the games
const CLIENT_IDS = new Set(['agent', 'battle.net', 'bna']);

const isBattleNetApp = (product: BattleNetProduct) =>
  product.uid === 'battle.net' || product.productCode === 'bna';

const MAX_VARINT_SHIFT = 63;

function readVarint(
  bytes: Uint8Array,
  pos: number,
  shift = 0,
  acc = 0
): Read<number> | null {
  const byte = bytes.at(pos);
  if (byte === undefined || shift > MAX_VARINT_SHIFT) {
    return null;
  }
  // Multiplication, not shifts: bitwise operators truncate to 32 bits
  const value = acc + (byte & 0x7f) * 2 ** shift;
  return byte & 0x80
    ? readVarint(bytes, pos + 1, shift + 7, value)
    : { value, next: pos + 1 };
}

function skip(bytes: Uint8Array, pos: number, length: number): Read<null> | null {
  return pos + length <= bytes.length ? { value: null, next: pos + length } : null;
}

function readField(bytes: Uint8Array, pos: number): Read<ProtoField | null> | null {
  const tag = readVarint(bytes, pos);
  if (!tag) {
    return null;
  }
  const field = Math.floor(tag.value / 8);
  switch (tag.value % 8) {
    case 0: {
      const varint = readVarint(bytes, tag.next);
      return (
        varint && {
          value: { field, kind: 'varint', value: varint.value },
          next: varint.next,
        }
      );
    }
    case 1:
      return skip(bytes, tag.next, 8);
    case 2: {
      const length = readVarint(bytes, tag.next);
      if (!length || length.next + length.value > bytes.length) {
        return null;
      }
      const end = length.next + length.value;
      const value = bytes.subarray(length.next, end);
      return { value: { field, kind: 'bytes', value }, next: end };
    }
    case 5:
      return skip(bytes, tag.next, 4);
    default:
      return null;
  }
}

// Null for a truncated or malformed message
function readFields(
  bytes: Uint8Array,
  pos = 0,
  acc: ProtoField[] = []
): ProtoField[] | null {
  if (pos === bytes.length) {
    return acc;
  }
  const read = readField(bytes, pos);
  if (!read) {
    return null;
  }
  if (read.value) {
    acc.push(read.value);
  }
  return readFields(bytes, read.next, acc);
}

const bytesField = (fields: ProtoField[], field: number) =>
  fields.findLast(
    (entry): entry is Extract<ProtoField, { kind: 'bytes' }> =>
      entry.field === field && entry.kind === 'bytes'
  )?.value;

const messageField = (fields: ProtoField[], field: number): ProtoField[] => {
  const bytes = bytesField(fields, field);
  return (bytes && readFields(bytes)) ?? [];
};

const stringField = (fields: ProtoField[], field: number): string => {
  const bytes = bytesField(fields, field);
  return bytes ? new TextDecoder().decode(bytes) : '';
};

const varintField = (fields: ProtoField[], field: number): number | undefined =>
  fields.findLast(
    (entry): entry is Extract<ProtoField, { kind: 'varint' }> =>
      entry.field === field && entry.kind === 'varint'
  )?.value;

// uid = 1, product_code = 2, settings = 3 { install_path = 1 }, state = 4 { base = 1 { installed = 1, changed_at = 21 } }
function toProduct(install: ProtoField[]): BattleNetProduct | undefined {
  const uid = stringField(install, 1);
  const installPath = stringField(messageField(install, 3), 1);
  if (!uid || !installPath) {
    return undefined;
  }
  const baseState = messageField(messageField(install, 4), 1);
  return {
    uid,
    productCode: stringField(install, 2),
    installPath,
    installed: (varintField(baseState, 1) ?? 0) !== 0,
    stateChangedAt: varintField(baseState, 21) || null,
  };
}

const EMPTY_DB: BattleNetProductDb = { games: [], clientDir: null };

/** The games and the app folder product.db lists; none for a file that does not decode as a whole. */
export function readBattleNetProductDb(bytes: Uint8Array): BattleNetProductDb {
  try {
    return readProductDb(bytes);
  } catch {
    // readFields recurses once per field, so a zero-filled file overflows the stack
    return EMPTY_DB;
  }
}

function readProductDb(bytes: Uint8Array): BattleNetProductDb {
  const products = A.filterMap(readFields(bytes) ?? [], (entry) => {
    if (entry.field !== 1 || entry.kind !== 'bytes') {
      return undefined;
    }
    const install = readFields(entry.value);
    return install ? toProduct(install) : undefined;
  });
  return {
    games: products.filter(
      (product) => !CLIENT_IDS.has(product.uid) && !CLIENT_IDS.has(product.productCode)
    ),
    clientDir: products.find(isBattleNetApp)?.installPath ?? null,
  };
}
