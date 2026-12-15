import { PbfReader } from 'pbf';

// product.db is a headerless protobuf: Database { repeated ProductInstall product_installs = 1 }

interface BattleNetProduct {
  uid: string;
  productCode: string;
  installPath: string;
  installed: boolean;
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

const VARINT = 0;
const BYTES = 2;

const EMPTY_DB: BattleNetProductDb = { games: [], clientDir: null };

// base_product_state: installed = 1
function readBaseState(field: number, product: BattleNetProduct, pbf: PbfReader) {
  if (field === 1 && pbf.type === VARINT) {
    product.installed = pbf.readBoolean();
  }
}

// cached_product_state: base_product_state = 1
function readCachedState(field: number, product: BattleNetProduct, pbf: PbfReader) {
  if (field === 1 && pbf.type === BYTES) {
    pbf.readMessage(readBaseState, product);
  }
}

// settings: install_path = 1
function readSettings(field: number, product: BattleNetProduct, pbf: PbfReader) {
  if (field === 1 && pbf.type === BYTES) {
    product.installPath = pbf.readString();
  }
}

// product_install: uid = 1, product_code = 2, settings = 3, cached_product_state = 4
function readInstall(field: number, product: BattleNetProduct, pbf: PbfReader) {
  if (pbf.type !== BYTES) {
    return;
  }
  switch (field) {
    case 1:
      product.uid = pbf.readString();
      break;
    case 2:
      product.productCode = pbf.readString();
      break;
    case 3:
      pbf.readMessage(readSettings, product);
      break;
    case 4:
      pbf.readMessage(readCachedState, product);
      break;
  }
}

function readDatabase(field: number, products: BattleNetProduct[], pbf: PbfReader) {
  if (field === 1 && pbf.type === BYTES) {
    products.push(
      pbf.readMessage(readInstall, {
        uid: '',
        productCode: '',
        installPath: '',
        installed: false,
      })
    );
  }
}

/** The games and the app folder product.db lists; none for a file that does not decode as a whole. */
export function readBattleNetProductDb(bytes: Uint8Array): BattleNetProductDb {
  try {
    const pbf = new PbfReader(bytes);
    const products = pbf
      .readFields<BattleNetProduct[]>(readDatabase, [])
      .filter((product) => product.uid && product.installPath);
    // A length past the end (a truncated file) leaves the reader beyond it
    if (pbf.pos !== bytes.length) {
      return EMPTY_DB;
    }
    return {
      games: products.filter(
        (product) => !CLIENT_IDS.has(product.uid) && !CLIENT_IDS.has(product.productCode)
      ),
      clientDir: products.find(isBattleNetApp)?.installPath ?? null,
    };
  } catch {
    // pbf throws on a wire type it does not know and on a varint past the end
    return EMPTY_DB;
  }
}
