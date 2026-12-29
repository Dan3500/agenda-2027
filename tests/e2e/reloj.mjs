// Adelanta el reloj del servidor de pruebas. Se carga con `node --import`, fuera de la app,
// para probar días de 2027 en cualquier fecha.
const offset = Number(process.env.E2E_CLOCK_OFFSET);
const RealDate = Date;

globalThis.Date = class extends RealDate {
  constructor(...args) {
    if (args.length === 0) super(RealDate.now() + offset);
    else super(...args);
  }
  static now() {
    return RealDate.now() + offset;
  }
  // Propias, no heredadas: Next copia solo las funciones propias de Date.
  static parse = RealDate.parse;
  static UTC = RealDate.UTC;
};
