import * as T from "three";

export function streetProps({ ellipsoid, rod, colors, merge }) {
  const box = (w, h, d, x, y, z, pigment) =>
    colors(new T.BoxGeometry(w, h, d).translate(x, y, z), pigment);
  const stick = (a, b, r, pigment) => colors(rod(a, b, r), pigment);
  const ball = (x, y, z, a, b, c, pigment) =>
    colors(ellipsoid(x, y, z, a, b, c, 8), pigment);
  const tire = (radius, width, x, y, z) =>
    colors(
      new T.CylinderGeometry(radius, radius, width, 16)
        .rotateZ(Math.PI / 2)
        .translate(x, y, z),
      0x3a3c3e,
    );
  const paleta = (pigment) => merge([
    box(0.023, 0.115, 0.011, 0, 0.02, 0.012, 0xcba780),
    ball(0, 0.127, 0.012, 0.042, 0.075, 0.023, pigment),
    ball(0.009, 0.151, 0.027, 0.021, 0.037, 0.007, pigment),
  ]);

  const newspaper = [];
  for (const side of [-1, 1]) {
    const sheet = new T.BoxGeometry(0.184, 0.244, 0.006).translate(
      side * 0.091,
      0.061,
      0,
    );
    sheet.rotateY(side * -0.14);
    newspaper.push(colors(sheet, 0xe0dac3));
    for (let row = 0; row < 10; row++)
      newspaper.push(
        box(
          0.107 + (row % 2) * 0.017,
          row === 0 ? 0.012 : 0.003,
          0.001,
          side * 0.092,
          0.151 - row * 0.019,
          -0.018,
          row === 0 ? 0x52565a : 0x827b70,
        ),
      );
  }
  const camera = [
    box(0.123, 0.083, 0.05, 0, 0, 0, 0x4e4a48),
    box(0.04, 0.016, 0.038, 0.026, 0.044, -0.003, 0x938569),
    colors(
      new T.CylinderGeometry(0.027, 0.025, 0.033, 10)
        .rotateX(Math.PI / 2)
        .translate(0, 0, 0.032),
      0x313b42,
    ),
  ];
  const snacks = [
    colors(
      new T.CylinderGeometry(0.24, 0.23, 0.026, 16).scale(1.12, 1, 0.85),
      0xa86041,
    ),
  ];
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      r = i ? 0.115 : 0;
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    snacks.push(
      ball(x, 0.078, z, 0.05, 0.064, 0.038, i % 2 ? 0xd5a462 : 0xe8d5a4),
    );
    snacks.push(ball(x, 0.141, z, 0.025, 0.012, 0.019, 0x9e6753));
  }
  const chairBase = [
    box(0.43, 0.039, 0.397, 0, 0.486, 0.03, 0x435364),
    box(0.43, 0.286, 0.04, 0, 0.632, -0.174, 0x4b6170),
    box(0.355, 0.037, 0.16, 0, 0.117, 0.497, 0x54595b),
  ];
  for (const s of [-1, 1]) {
    chairBase.push(
      stick(
        [0.22 * s, 0.535, -0.175],
        [0.22 * s, 0.535, 0.217],
        0.017,
        0x9f9b91,
      ),
    );
    chairBase.push(
      stick([0.22 * s, 0.53, 0.17], [0.18 * s, 0.13, 0.46], 0.014, 0x7d8b90),
    );
    chairBase.push(
      stick([0.22 * s, 0.3, -0.12], [0.21 * s, 0.1, 0.38], 0.016, 0x71838b),
    );
    chairBase.push(tire(0.074, 0.045, s * 0.205, 0.074, 0.386));
    chairBase.push(
      stick([0.2 * s, 0.56, -0.172], [0.2 * s, 0.765, -0.196], 0.013, 0x858a88),
    );
  }
  const chairWheel = [
    colors(
      new T.TorusGeometry(0.303, 0.021, 6, 24).rotateY(Math.PI / 2),
      0x383b3c,
    ),
    ball(0, 0, 0, 0.033, 0.036, 0.036, 0x5e646a),
  ];
  for (const side of [-1, 1])
    chairWheel.push(
      colors(
        new T.TorusGeometry(0.267, 0.008, 5, 20)
          .rotateY(Math.PI / 2)
          .translate(side * 0.019, 0, 0),
        0x9ba8a4,
      ),
    );
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    chairWheel.push(
      stick(
        [0, 0, 0],
        [0, 0.288 * Math.cos(a), 0.288 * Math.sin(a)],
        0.004,
        0x827e75,
      ),
    );
  }

  return {
    breadBag: merge([
      ball(0, 0.038, 0.021, 0.091, 0.071, 0.053, 0xb9824e),
      ball(0, -0.013, 0.027, 0.077, 0.077, 0.052, 0xd3af7c),
      box(0.137, 0.023, 0.107, 0, 0.086, 0.02, 0xdabf97),
      box(0.024, 0.029, 0.102, 0.013, 0.074, 0.023, 0xb99b73),
    ]),
    pitimaCup: merge([
      colors(new T.CylinderGeometry(0.046, 0.032, 0.107, 14).translate(0, 0.025, 0.018), 0xa73d59),
      colors(new T.TorusGeometry(0.045, 0.004, 6, 16).rotateX(Math.PI / 2).translate(0, 0.079, 0.018), 0xf2a7ad),
      colors(new T.CircleGeometry(0.04, 16).rotateX(-Math.PI / 2).translate(0, 0.072, 0.018), 0x892c52),
    ]),
    candleBundle: merge([
      ...[-0.016, 0, 0.016].map((x, i) => stick([x, -0.055, 0.013], [x, 0.145, 0.02], 0.01, [0xf1c34e, 0xe2a360, 0xf4d9a0][i])),
      box(0.059, 0.041, 0.034, 0, 0.03, 0.018, 0xe9d5a2),
      box(0.058, 0.015, 0.034, 0, 0.031, 0.019, 0x9f4f49),
    ]),
    berryPaleta: paleta(0xad446c),
    fruitPaleta: paleta(0xe2a34e),
    shawlFold: merge([
      box(0.195, 0.041, 0.172, 0, 0.015, 0.01, 0xa87f74),
      box(0.195, 0.034, 0.17, 0, -0.018, 0.009, 0xd8bd9b),
      box(0.153, 0.126, 0.022, 0.004, -0.074, 0.079, 0xb18a77),
    ]),
    newspaper: merge(newspaper),
    phone: merge([
      box(0.068, 0.12, 0.014, 0, 0, 0, 0x343d48),
      box(0.054, 0.101, 0.002, 0, 0, -0.008, 0x6c8f8d),
    ]),
    camera: merge(camera),
    cap: merge([
      ball(0, 1.619, -0.005, 0.108, 0.063, 0.111, 0x526555),
      ball(0, 1.584, 0.117, 0.083, 0.012, 0.074, 0x414f44),
    ]),
    satchel: merge([
      box(0.206, 0.137, 0.087, 0.15, 0.97, 0.127, 0x5e4e49),
      stick([-0.113, 1.321, 0.065], [0.201, 1.011, 0.145], 0.015, 0x594941),
    ]),
    lunch: merge([
      box(0.157, 0.147, 0.102, 0, -0.111, 0, 0x59767a),
      box(0.166, 0.02, 0.105, 0, -0.039, 0, 0xc4b795),
      stick([-0.037, 0, 0], [0.038, 0, 0], 0.008, 0x4d4c43),
    ]),
    parcel: merge([
      box(0.249, 0.217, 0.195, 0, 0.056, 0.061, 0xc69166),
      box(0.038, 0.003, 0.196, 0, 0.166, 0.061, 0xe4c59b),
      box(0.038, 0.215, 0.003, 0, 0.056, 0.159, 0xe4c59b),
    ]),
    basket: merge([
      box(0.263, 0.138, 0.177, 0, -0.123, 0.055, 0xa58153),
      box(0.271, 0.023, 0.177, 0, -0.046, 0.055, 0x7c5b3e),
      ...[-1, 1].map((s) =>
        stick(
          [s * 0.112, -0.051, 0.062],
          [s * 0.036, 0.028, 0.06],
          0.013,
          0xc09b69,
        ),
      ),
      ball(0.053, -0.032, 0.063, 0.039, 0.009, 0.032, 0x6f7890),
    ]),
    trinket: merge([
      ball(0, 0.039, 0.018, 0.031, 0.049, 0.013, 0x536f78),
      ball(0, 0.072, 0.018, 0.016, 0.018, 0.012, 0xdbad65),
    ]),
    snackTray: merge(snacks),
    snack: merge([
      ball(0, 0.048, 0, 0.041, 0.074, 0.032, 0xe7c795),
      ball(0, 0.12, 0, 0.021, 0.011, 0.014, 0xa58359),
    ]),
    broom: merge([
      stick([0, 0.12, 0], [0, -0.9, 0], 0.015, 0x8a6f52),
      box(0.194, 0.086, 0.07, 0, -0.897, 0, 0x92764d),
      box(0.206, 0.031, 0.075, 0, -0.934, 0, 0xb09159),
    ]),
    watering: merge([
      ball(0, -0.1, 0.03, 0.092, 0.113, 0.083, 0x687b58),
      stick([0, -0.112, 0.079], [0, -0.08, 0.209], 0.018, 0x697d58),
      ball(0, -0.08, 0.213, 0.038, 0.037, 0.012, 0x859577),
    ]),
    groceryCart: merge([
      box(0.221, 0.35, 0.2, 0, 0.273, 0, 0x81747c),
      box(0.23, 0.028, 0.21, 0, 0.442, 0.004, 0xa98789),
      stick([-0.11, 0.085, 0], [-0.108, 0.748, -0.062], 0.012, 0x797d7b),
      stick([0.11, 0.085, 0], [0.108, 0.748, -0.062], 0.012, 0x797d7b),
      stick([-0.108, 0.748, -0.062], [0.108, 0.748, -0.062], 0.018, 0x51595b),
      tire(0.081, 0.03, -0.138, 0.081, 0),
      tire(0.081, 0.03, 0.138, 0.081, 0),
    ]),
    shineKit: merge([
      box(0.34, 0.143, 0.32, 0, 0.084, 0, 0x8b6549),
      box(0.115, 0.029, 0.216, 0, 0.169, 0.025, 0x67554c),
      box(0.06, 0.035, 0.054, 0.105, 0.173, -0.087, 0x39383a),
    ]),
    brush: merge([
      box(0.084, 0.028, 0.045, 0, 0, 0, 0xb18a5f),
      box(0.075, 0.024, 0.042, 0, -0.025, 0, 0x6a5443),
    ]),
    polishCloth: merge([
      box(0.104, 0.018, 0.073, 0.006, -0.012, 0.004, 0xc6b9a3),
      box(0.096, 0.014, 0.064, -0.001, -0.026, 0.014, 0xa69782),
    ]),
    bracelet: colors(new T.TorusGeometry(0.032, 0.008, 5, 12), 0xcdac65),
    wheelchair: merge(chairBase),
    chairWheel: merge(chairWheel),
  };
}
