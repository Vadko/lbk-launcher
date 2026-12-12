import { describe, expect, it } from 'vitest';
import { readBattleNetProductDb } from './battlenet-product-db';
import { encodeProductDb } from './battlenet-product-db.fixture';

// product.db from Windows 11 with Battle.net 2.54.1 and StarCraft Remastered: agent, battle.net/bna and s1, idle
const REAL_PRODUCT_DB = Buffer.from(
  'CtMCCgVhZ2VudBIFYWdlbnQaPgofQzovUHJvZ3JhbURhdGEvQmF0dGxlLm5ldC9BZ2VudBICdXMY' +
    'ACAAKAAyADoASgBSAFoDVUtSYgJVQWoAIvABCosBCAEQARgBIAAoADoLMi40Mi4xLjk4ODZSAGIg' +
    'YmEyMGJiNjA1YjRkZDNjZDFhYmNlNmUxMDhjYmE1NzZyIGJhMjBiYjYwNWI0ZGQzY2QxYWJjZTZl' +
    'MTA4Y2JhNTc2igEoVm9sYXRpbGUgV2luZG93cyBVUz8gYWNjdC1VS1I/IGdlb2lwLVVBP6gBABIP' +
    'CQAAAAAAAAAAEAAYACgAGgkJAAAAAAAAAAAiRBEAAAAAAADwPyCHgsIDKAAyMgogYmEyMGJiNjA1' +
    'YjRkZDNjZDFhYmNlNmUxMDhjYmE1NzYwnHUwADAAOIeCwgM4ADgAKgoQgYCAgPD///9/MgA4AEIA' +
    'CvECCgpiYXR0bGUubmV0EgNibmEaUgohQzovUHJvZ3JhbSBGaWxlcyAoeDg2KS9CYXR0bGUubmV0' +
    'EgJ1cxgCIAIoAzIEZW5VUzoEZW5VU0IICgRlblVTEANKAFIAWgNVS1JiAlVBagAi+QEKkQEIARAB' +
    'GAEgACgAOgwyLjU0LjEuMTgxMDdSAGIgY2IwMTE0YzE0YzU2OWJjNmJmMzEwZTJmNDhiZDM5MmJy' +
    'IGNiMDExNGMxNGM1NjliYzZiZjMxMGUyZjQ4YmQzOTJiigEoVm9sYXRpbGUgV2luZG93cyBVUz8g' +
    'YWNjdC1VS1I/IGdlb2lwLVVBP6gB+LHWvKY0Eg8JAAAAAAAAAAAQABgAKAAaCQkAAAAAAAAAACJH' +
    'EQAAAAAAAPA/IL315kooADI1CiBjYjAxMTRjMTRjNTY5YmM2YmYzMTBlMmY0OGJkMzkyYjCttf2f' +
    'AjAAMAA4vfXmSjgAOAAqCBCAgICAwIkBMgA4AEIACsIDCgJzMRICczEaUQogQzovUHJvZ3JhbSBG' +
    'aWxlcyAoeDg2KS9TdGFyQ3JhZnQSAmV1GAIgAigDMgRlblVTOgRlblVTQggKBGVuVVMQA0oAUgBa' +
    'A1VLUmICVUFqACKvAgrNAQgBEAEYASAAKAA6DTEuMjMuMTAuMTM1MTVSAGIgODY0NzcyYjlmZjk0' +
    'ZjZkMzcyYWE0ZWU5MGVlMmY4YWJyIDg2NDc3MmI5ZmY5NGY2ZDM3MmFhNGVlOTBlZTJmOGFiigFj' +
    'V2luZG93cyBub2lnciBFVT8gYWNjdC1VS1I/IGdlb2lwLVVBPyBlblVTIHNwZWVjaD86V2luZG93' +
    'cyBub2lnciBFVT8gYWNjdC1VS1I/IGdlb2lwLVVBPyBlblVTIHRleHQ/qAGA8qS8pjQSDwkAAAAA' +
    'AAAAABAAGAAoABoJCQAAAAAAAAAAIkERAAAAAAAAAAAgACgAMjIKIDg2NDc3MmI5ZmY5NGY2ZDM3' +
    'MmFhNGVlOTBlZTJmOGFiMJDKy+IVMAAwADgAOAA4ACoHEIGAgICwVzICczE4AEIkeyJ1c2VyX2lu' +
    'c3RhbGxfcGFja2FnZV9zZXR0aW5ncyI6W119GkIKMEM6L1Byb2dyYW0gRmlsZXMgKHg4NikvQmF0' +
    'dGxlLm5ldC9CYXR0bGUubmV0LmV4ZRCEhwIaCi91cGRhdGUvczEqCAgAEMCEPRgAMIT0/wE6AnMx',
  'base64'
);

// The same machine while StarCraft ran: the agent restamped s1 at the launch
const RUNNING_PRODUCT_DB = Buffer.from(
  'CtMCCgVhZ2VudBIFYWdlbnQaPgofQzovUHJvZ3JhbURhdGEvQmF0dGxlLm5ldC9BZ2VudBICdXMY' +
    'ACAAKAAyADoASgBSAFoDVUtSYgJVQWoAIvABCosBCAEQARgBIAAoADoLMi40Mi4xLjk4ODZSAGIg' +
    'YmEyMGJiNjA1YjRkZDNjZDFhYmNlNmUxMDhjYmE1NzZyIGJhMjBiYjYwNWI0ZGQzY2QxYWJjZTZl' +
    'MTA4Y2JhNTc2igEoVm9sYXRpbGUgV2luZG93cyBVUz8gYWNjdC1VS1I/IGdlb2lwLVVBP6gBABIP' +
    'CQAAAAAAAAAAEAAYACgAGgkJAAAAAAAAAAAiRBEAAAAAAADwPyCHgsIDKAAyMgogYmEyMGJiNjA1' +
    'YjRkZDNjZDFhYmNlNmUxMDhjYmE1NzYwnHUwADAAOIeCwgM4ADgAKgoQgYCAgPD///9/MgA4AEIA' +
    'CvECCgpiYXR0bGUubmV0EgNibmEaUgohQzovUHJvZ3JhbSBGaWxlcyAoeDg2KS9CYXR0bGUubmV0' +
    'EgJ1cxgCIAIoAzIEZW5VUzoEZW5VU0IICgRlblVTEANKAFIAWgNVS1JiAlVBagAi+QEKkQEIARAB' +
    'GAEgACgAOgwyLjU0LjEuMTgxMDdSAGIgY2IwMTE0YzE0YzU2OWJjNmJmMzEwZTJmNDhiZDM5MmJy' +
    'IGNiMDExNGMxNGM1NjliYzZiZjMxMGUyZjQ4YmQzOTJiigEoVm9sYXRpbGUgV2luZG93cyBVUz8g' +
    'YWNjdC1VS1I/IGdlb2lwLVVBP6gB6LuDwKY0Eg8JAAAAAAAAAAAQABgAKAAaCQkAAAAAAAAAACJH' +
    'EQAAAAAAAPA/IL315kooADI1CiBjYjAxMTRjMTRjNTY5YmM2YmYzMTBlMmY0OGJkMzkyYjCttf2f' +
    'AjAAMAA4vfXmSjgAOAAqCBCAgICAwIkBMgA4AEIACsIDCgJzMRICczEaUQogQzovUHJvZ3JhbSBG' +
    'aWxlcyAoeDg2KS9TdGFyQ3JhZnQSAmV1GAIgAigDMgRlblVTOgRlblVTQggKBGVuVVMQA0oAUgBa' +
    'A1VLUmICVUFqACKvAgrNAQgBEAEYASAAKAA6DTEuMjMuMTAuMTM1MTVSAGIgODY0NzcyYjlmZjk0' +
    'ZjZkMzcyYWE0ZWU5MGVlMmY4YWJyIDg2NDc3MmI5ZmY5NGY2ZDM3MmFhNGVlOTBlZTJmOGFiigFj' +
    'V2luZG93cyBub2lnciBFVT8gYWNjdC1VS1I/IGdlb2lwLVVBPyBlblVTIHNwZWVjaD86V2luZG93' +
    'cyBub2lnciBFVT8gYWNjdC1VS1I/IGdlb2lwLVVBPyBlblVTIHRleHQ/qAHw4oPApjQSDwkAAAAA' +
    'AAAAABAAGAAoABoJCQAAAAAAAAAAIkERAAAAAAAAAAAgACgAMjIKIDg2NDc3MmI5ZmY5NGY2ZDM3' +
    'MmFhNGVlOTBlZTJmOGFiMJDKy+IVMAAwADgAOAA4ACoHEIGAgICwVzICczE4AEIkeyJ1c2VyX2lu' +
    'c3RhbGxfcGFja2FnZV9zZXR0aW5ncyI6W119KggIABDAhD0YADCS9f8BOgJzMQ==',
  'base64'
);

const EMPTY = { games: [], clientDir: null };

describe('readBattleNetProductDb', () => {
  it('reads the games of a real product.db and the Battle.net app folder', () => {
    expect(readBattleNetProductDb(REAL_PRODUCT_DB)).toEqual({
      games: [
        {
          uid: 's1',
          productCode: 's1',
          installPath: 'C:/Program Files (x86)/StarCraft',
          installed: true,
          stateChangedAt: 1797033376000,
        },
      ],
      clientDir: 'C:/Program Files (x86)/Battle.net',
    });
  });

  it('reads the launch stamp of a running game', () => {
    expect(readBattleNetProductDb(RUNNING_PRODUCT_DB)).toEqual({
      games: [
        {
          uid: 's1',
          productCode: 's1',
          installPath: 'C:/Program Files (x86)/StarCraft',
          installed: true,
          stateChangedAt: 1797041222000,
        },
      ],
      clientDir: 'C:/Program Files (x86)/Battle.net',
    });
  });

  it('skips fields it does not know and keeps the installed flag', () => {
    const db = encodeProductDb([
      { uid: 'fenris', productCode: 'fen', installPath: 'D:/Diablo IV', installed: true },
      { uid: 'pro', productCode: 'pro', installPath: 'D:/Overwatch', installed: false },
      { uid: 'battle.net', productCode: 'bna', installPath: 'C:/BN', installed: true },
    ]);
    expect(readBattleNetProductDb(db)).toEqual({
      games: [
        {
          uid: 'fenris',
          productCode: 'fen',
          installPath: 'D:/Diablo IV',
          installed: true,
          stateChangedAt: null,
        },
        {
          uid: 'pro',
          productCode: 'pro',
          installPath: 'D:/Overwatch',
          installed: false,
          stateChangedAt: null,
        },
      ],
      clientDir: 'C:/BN',
    });
  });

  it('yields nothing for a truncated or empty file', () => {
    expect(readBattleNetProductDb(REAL_PRODUCT_DB.subarray(0, 900))).toEqual(EMPTY);
    expect(readBattleNetProductDb(new Uint8Array())).toEqual(EMPTY);
  });

  it('yields nothing for bytes that are not a protobuf', () => {
    expect(readBattleNetProductDb(Buffer.from('SQLite format 3\0'))).toEqual(EMPTY);
    expect(readBattleNetProductDb(Buffer.from([0xff, 0xff, 0xff]))).toEqual(EMPTY);
  });

  it('yields nothing for a zero-filled file', () => {
    expect(readBattleNetProductDb(new Uint8Array(100_000))).toEqual(EMPTY);
  });
});
