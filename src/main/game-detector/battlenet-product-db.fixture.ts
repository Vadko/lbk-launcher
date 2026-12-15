import { PbfWriter } from 'pbf';

interface ProductInstallFixture {
  uid: string;
  productCode: string;
  installPath: string;
  installed: boolean;
}

function writeBaseState(install: ProductInstallFixture, pbf: PbfWriter) {
  pbf.writeBooleanField(1, install.installed);
  pbf.writeBooleanField(2, install.installed);
}

function writeInstall(install: ProductInstallFixture, pbf: PbfWriter) {
  pbf.writeStringField(1, install.uid);
  // Fields product.db carries that the reader skips: a fixed64, a fixed32 and an unknown varint
  pbf.writeFixed64Field(14, 7);
  pbf.writeFixed32Field(15, 4);
  pbf.writeVarintField(16, 300);
  pbf.writeStringField(2, install.productCode);
  pbf.writeMessage(
    3,
    (settings: ProductInstallFixture, writer) => {
      writer.writeStringField(1, settings.installPath);
      writer.writeStringField(2, 'eu');
    },
    install
  );
  pbf.writeMessage(
    4,
    (state: ProductInstallFixture, writer) =>
      writer.writeMessage(1, writeBaseState, state),
    install
  );
}

export function encodeProductDb(installs: ProductInstallFixture[]): Buffer {
  const pbf = new PbfWriter();
  installs.forEach((install) => pbf.writeMessage(1, writeInstall, install));
  return Buffer.from(pbf.finish());
}
