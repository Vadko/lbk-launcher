interface ProductInstallFixture {
  uid: string;
  productCode: string;
  installPath: string;
  installed: boolean;
  stateChangedAt?: number;
}

const varint = (value: number): number[] =>
  value < 0x80 ? [value] : [(value % 0x80) | 0x80, ...varint(Math.floor(value / 0x80))];

const tag = (field: number, wire: number) => varint(field * 8 + wire);

const message = (field: number, ...parts: Uint8Array[]): Buffer => {
  const body = Buffer.concat(parts);
  return Buffer.concat([Buffer.from([...tag(field, 2), ...varint(body.length)]), body]);
};

const text = (field: number, value: string) => message(field, Buffer.from(value));

const flag = (field: number, value: boolean) =>
  Buffer.from([...tag(field, 0), value ? 1 : 0]);

const number = (field: number, value: number | undefined) =>
  Buffer.from(value === undefined ? [] : [...tag(field, 0), ...varint(value)]);

// Fields product.db carries that the reader skips: a fixed64, a fixed32 and an unknown varint
const noise = () =>
  Buffer.from([
    ...tag(14, 1),
    ...Array(8).fill(7),
    ...tag(15, 5),
    1,
    2,
    3,
    4,
    ...tag(16, 0),
    0xac,
    0x02,
  ]);

export function encodeProductDb(installs: ProductInstallFixture[]): Buffer {
  return Buffer.concat(
    installs.map((install) =>
      message(
        1,
        text(1, install.uid),
        noise(),
        text(2, install.productCode),
        message(3, text(1, install.installPath), text(2, 'eu')),
        message(
          4,
          message(
            1,
            flag(1, install.installed),
            flag(2, install.installed),
            number(21, install.stateChangedAt)
          )
        )
      )
    )
  );
}
