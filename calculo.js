// Lógica pura de la calculadora de presupuesto.
// No toca el DOM: recibe texto y devuelve montos en centavos o mensajes de error.
// Funciona en el navegador (window.Calculo) y en Node (module.exports) para probarla.

(function (raiz) {
  "use strict";

  // Límite superior por monto: 10 millones de pesos. Más que eso se considera desproporcionado.
  const MAXIMO_CENTAVOS = 1000000000;

  /**
   * Convierte un texto escrito por la persona a centavos.
   * Acepta "$", espacios, separadores de miles con coma y hasta dos decimales.
   * @returns {{ok: true, centavos: number} | {ok: false, vacio: boolean, mensaje: string}}
   */
  function analizarMonto(texto, opciones) {
    const obligatorio = Boolean(opciones && opciones.obligatorio);
    const nombre = (opciones && opciones.nombre) || "El monto";
    let valor = String(texto == null ? "" : texto).trim();

    if (valor === "") {
      if (obligatorio) return { ok: false, vacio: true, mensaje: nombre + " es obligatorio." };
      return { ok: true, centavos: 0, vacio: true };
    }

    valor = valor.replace(/^\$\s*/, "").replace(/\s+/g, "");

    if (/^-/.test(valor)) {
      return { ok: false, vacio: false, mensaje: nombre + " no puede ser negativo." };
    }

    // Separadores de miles: coma seguida de exactamente tres dígitos.
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(valor)) {
      valor = valor.replace(/,/g, "");
    }

    if (!/^\d+(\.\d+)?$/.test(valor)) {
      return { ok: false, vacio: false, mensaje: nombre + " debe ser un número, por ejemplo 12500 o 12,500.50." };
    }

    const partes = valor.split(".");
    if (partes[1] && partes[1].length > 2) {
      return { ok: false, vacio: false, mensaje: nombre + " admite máximo dos decimales (centavos)." };
    }

    const centavos = Math.round(Number(valor) * 100);
    if (!Number.isFinite(centavos)) {
      return { ok: false, vacio: false, mensaje: nombre + " no es un número válido." };
    }
    if (centavos > MAXIMO_CENTAVOS) {
      return { ok: false, vacio: false, mensaje: nombre + " es demasiado grande. El máximo es $10,000,000.00." };
    }

    return { ok: true, centavos: centavos, vacio: false };
  }

  /**
   * Calcula totales, balance y porcentajes a partir de centavos.
   * @param {number} ingresoCentavos
   * @param {{nombre: string, centavos: number}[]} gastos
   */
  function calcularPresupuesto(ingresoCentavos, gastos) {
    const conMonto = gastos.filter((g) => g.centavos > 0);
    const totalGastos = conMonto.reduce((suma, g) => suma + g.centavos, 0);
    const balance = ingresoCentavos - totalGastos;

    const categorias = conMonto
      .map((g) => ({
        nombre: g.nombre,
        centavos: g.centavos,
        porcentaje: totalGastos > 0 ? (g.centavos / totalGastos) * 100 : 0,
      }))
      .sort((a, b) => b.centavos - a.centavos);

    let estado;
    if (balance > 0) estado = "positivo";
    else if (balance < 0) estado = "negativo";
    else estado = "neutro";

    const porcentajeGastado = ingresoCentavos > 0 ? (totalGastos / ingresoCentavos) * 100 : totalGastos > 0 ? Infinity : 0;
    const tasaAhorro = ingresoCentavos > 0 ? (balance / ingresoCentavos) * 100 : 0;

    return { ingresoCentavos, totalGastos, balance, categorias, estado, porcentajeGastado, tasaAhorro };
  }

  const formatoMXN = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

  function formatearMXN(centavos) {
    return formatoMXN.format(centavos / 100);
  }

  function formatearPorcentaje(valor) {
    if (!Number.isFinite(valor)) return "—";
    return new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 }).format(valor) + " %";
  }

  /** Explica el balance en palabras. */
  function explicarBalance(r) {
    if (r.ingresoCentavos === 0 && r.totalGastos === 0) {
      return "No registraste ingresos ni gastos este mes.";
    }
    if (r.estado === "positivo") {
      return (
        "Después de tus gastos te quedan " + formatearMXN(r.balance) +
        ", es decir, ahorras el " + formatearPorcentaje(r.tasaAhorro) + " de tus ingresos."
      );
    }
    if (r.estado === "negativo") {
      if (r.ingresoCentavos === 0) {
        return "Tienes " + formatearMXN(r.totalGastos) + " en gastos y ningún ingreso registrado: te faltan " + formatearMXN(-r.balance) + ".";
      }
      return (
        "Tus gastos superan tus ingresos por " + formatearMXN(-r.balance) +
        ". Gastas el " + formatearPorcentaje(r.porcentajeGastado) + " de lo que ingresas."
      );
    }
    return "Tus gastos son iguales a tus ingresos: este mes quedas en ceros, sin margen de ahorro.";
  }

  const api = { MAXIMO_CENTAVOS, analizarMonto, calcularPresupuesto, formatearMXN, formatearPorcentaje, explicarBalance };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.Calculo = api;
})(typeof window !== "undefined" ? window : globalThis);
