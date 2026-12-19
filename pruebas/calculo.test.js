// Pruebas de la lógica de cálculo. Ejecutar con: node --test pruebas/
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../calculo.js");

const leer = (t, obligatorio = false) => C.analizarMonto(t, { obligatorio, nombre: "El monto" });

test("acepta montos válidos y los convierte a centavos", () => {
  assert.equal(leer("12500").centavos, 1250000);
  assert.equal(leer("12,500.50").centavos, 1250050);
  assert.equal(leer("$ 1,200").centavos, 120000);
  assert.equal(leer("0.10").centavos, 10);
  assert.equal(leer("0").centavos, 0);
});

test("una categoría vacía cuenta como cero, pero el ingreso es obligatorio", () => {
  assert.deepEqual(leer(""), { ok: true, centavos: 0, vacio: true });
  assert.equal(leer("", true).ok, false);
  assert.equal(leer("   ", true).mensaje, "El monto es obligatorio.");
});

test("rechaza negativos, texto, NaN, Infinity y notación científica", () => {
  for (const t of ["-5", "abc", "NaN", "Infinity", "1e5", "1,25", ".5", "12..5"]) {
    assert.equal(leer(t).ok, false, t);
  }
  assert.match(leer("-5").mensaje, /negativo/);
});

test("rechaza más de dos decimales y montos desproporcionados", () => {
  assert.equal(leer("12.345").ok, false);
  assert.equal(leer("10000000").ok, true);
  assert.equal(leer("10000000.01").ok, false);
  assert.match(leer("99999999").mensaje, /demasiado grande/);
});

test("calcula totales, balance y porcentajes por categoría", () => {
  const r = C.calcularPresupuesto(1500000, [
    { nombre: "Vivienda", centavos: 500000 },
    { nombre: "Alimentación", centavos: 320050 },
    { nombre: "Educación", centavos: 0 },
  ]);
  assert.equal(r.totalGastos, 820050);
  assert.equal(r.balance, 679950);
  assert.equal(r.estado, "positivo");
  assert.equal(r.categorias.length, 2);
  assert.equal(r.categorias[0].nombre, "Vivienda");
});

test("detecta balance negativo, neutro e ingreso cero", () => {
  assert.equal(C.calcularPresupuesto(100000, [{ nombre: "A", centavos: 150000 }]).estado, "negativo");
  assert.equal(C.calcularPresupuesto(100000, [{ nombre: "A", centavos: 100000 }]).estado, "neutro");
  const sinIngreso = C.calcularPresupuesto(0, [{ nombre: "A", centavos: 5000 }]);
  assert.equal(sinIngreso.estado, "negativo");
  assert.match(C.explicarBalance(sinIngreso), /ningún ingreso/);
});

test("formatea en pesos mexicanos", () => {
  assert.equal(C.formatearMXN(504950), "$5,049.50");
  assert.equal(C.formatearMXN(-540050), "-$5,400.50");
});
