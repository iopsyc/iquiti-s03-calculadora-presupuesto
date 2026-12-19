// Interfaz de la calculadora de presupuesto familiar.
// No usa localStorage, cookies ni red: los montos viven solo en la página.

(function () {
  "use strict";

  const C = window.Calculo;
  const CATEGORIAS_INICIALES = [
    "Vivienda",
    "Alimentación",
    "Transporte",
    "Servicios (luz, agua, gas)",
    "Salud",
    "Educación",
    "Otros gastos",
  ];

  const formulario = document.getElementById("form-presupuesto");
  const ingreso = document.getElementById("ingreso");
  const listaGastos = document.getElementById("lista-gastos");
  const botonAgregar = document.getElementById("agregar-categoria");
  const anuncio = document.getElementById("anuncio");
  const estadoVacio = document.getElementById("estado-vacio");
  const resultado = document.getElementById("resultado");

  let contadorFilas = 0;
  let categoriasExtra = 0;

  function anunciar(texto) {
    // Vaciar primero para que el lector de pantalla repita mensajes iguales.
    anuncio.textContent = "";
    window.setTimeout(() => { anuncio.textContent = texto; }, 50);
  }

  function crearFila(nombre, personalizada) {
    contadorFilas += 1;
    const id = "gasto-" + contadorFilas;
    const fila = document.createElement("div");
    fila.className = "gasto";

    const etiqueta = document.createElement("label");
    etiqueta.className = "gasto__etiqueta";
    etiqueta.htmlFor = id;

    if (personalizada) {
      const nombreInput = document.createElement("input");
      nombreInput.type = "text";
      nombreInput.className = "gasto__nombre";
      nombreInput.maxLength = 30;
      nombreInput.autocomplete = "off";
      nombreInput.placeholder = nombre;
      nombreInput.id = id + "-nombre";
      nombreInput.setAttribute("aria-label", "Nombre de la categoría adicional");
      etiqueta.htmlFor = id;
      etiqueta.textContent = "Nombre de la categoría adicional";
      etiqueta.classList.add("sr-only");
      fila.appendChild(nombreInput);
    } else {
      etiqueta.textContent = nombre;
      fila.appendChild(etiqueta);
    }

    const control = document.createElement("div");
    control.className = "campo__control";
    const moneda = document.createElement("span");
    moneda.className = "campo__moneda";
    moneda.setAttribute("aria-hidden", "true");
    moneda.textContent = "$";
    const input = document.createElement("input");
    input.type = "text";
    input.id = id;
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.placeholder = "0.00";
    input.dataset.gasto = "true";
    input.setAttribute("aria-describedby", id + "-error");
    if (personalizada) input.setAttribute("aria-label", "Monto de la categoría adicional");
    const sufijo = document.createElement("span");
    sufijo.className = "campo__sufijo";
    sufijo.setAttribute("aria-hidden", "true");
    sufijo.textContent = "MXN";
    control.append(moneda, input, sufijo);
    fila.appendChild(control);

    if (personalizada) {
      const quitar = document.createElement("button");
      quitar.type = "button";
      quitar.className = "gasto__quitar";
      quitar.textContent = "Quitar";
      quitar.setAttribute("aria-label", "Quitar esta categoría adicional");
      quitar.addEventListener("click", () => {
        fila.remove();
        botonAgregar.focus();
        anunciar("Categoría eliminada.");
      });
      fila.appendChild(quitar);
    }

    const error = document.createElement("p");
    error.className = "campo__error";
    error.id = id + "-error";
    fila.appendChild(error);

    return fila;
  }

  function nombreDeFila(fila, indice) {
    const nombreInput = fila.querySelector(".gasto__nombre");
    if (nombreInput) return nombreInput.value.trim() || "Categoría adicional " + indice;
    return fila.querySelector(".gasto__etiqueta").textContent.trim();
  }

  function mostrarError(input, mensaje) {
    const error = document.getElementById(input.getAttribute("aria-describedby").split(" ").pop());
    if (error) error.textContent = mensaje;
    if (mensaje) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  function validar() {
    const errores = [];
    const lecturaIngreso = C.analizarMonto(ingreso.value, { obligatorio: true, nombre: "El ingreso" });
    mostrarError(ingreso, lecturaIngreso.ok ? "" : lecturaIngreso.mensaje);
    if (!lecturaIngreso.ok) errores.push(ingreso);

    const gastos = [];
    Array.from(listaGastos.querySelectorAll(".gasto")).forEach((fila, i) => {
      const input = fila.querySelector("input[data-gasto]");
      const nombre = nombreDeFila(fila, i + 1);
      const lectura = C.analizarMonto(input.value, { obligatorio: false, nombre: "El gasto en " + nombre });
      mostrarError(input, lectura.ok ? "" : lectura.mensaje);
      if (!lectura.ok) errores.push(input);
      else gastos.push({ nombre, centavos: lectura.centavos });
    });

    return { errores, ingresoCentavos: lecturaIngreso.ok ? lecturaIngreso.centavos : 0, gastos };
  }

  function limpiarErrores() {
    formulario.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    formulario.querySelectorAll(".campo__error").forEach((el) => { el.textContent = ""; });
  }

  function pintarResultado(r) {
    document.getElementById("res-ingresos").textContent = C.formatearMXN(r.ingresoCentavos);
    document.getElementById("res-gastos").textContent = C.formatearMXN(r.totalGastos);
    document.getElementById("res-balance").textContent = C.formatearMXN(r.balance);
    document.getElementById("res-tasa").textContent = r.ingresoCentavos > 0 ? C.formatearPorcentaje(r.tasaAhorro) : "—";

    const caja = document.getElementById("caja-balance");
    caja.classList.remove("positivo", "negativo", "neutro");
    caja.classList.add(r.estado);

    const explicacion = document.getElementById("res-explicacion");
    explicacion.textContent = C.explicarBalance(r);
    explicacion.classList.remove("negativo", "neutro");
    if (r.estado !== "positivo") explicacion.classList.add(r.estado);

    // Barra: proporción del ingreso que se va en gastos (máximo visual 100 %).
    const pista = document.getElementById("barra-pista");
    const proporcion = r.ingresoCentavos > 0 ? Math.min(r.totalGastos / r.ingresoCentavos, 1) : r.totalGastos > 0 ? 1 : 0;
    document.getElementById("barra-gastos").style.width = (proporcion * 100).toFixed(1) + "%";
    pista.classList.toggle("excedido", r.estado === "negativo");
    const pctGastado = r.ingresoCentavos > 0 ? C.formatearPorcentaje(Math.min(r.porcentajeGastado, 999)) : r.totalGastos > 0 ? "más del 100 %" : "0 %";
    document.getElementById("leyenda-gastos").textContent = pctGastado + " del ingreso";
    document.getElementById("leyenda-ahorro").textContent =
      r.balance > 0 ? C.formatearMXN(r.balance) + " (" + C.formatearPorcentaje(r.tasaAhorro) + ")" : C.formatearMXN(0);
    pista.setAttribute(
      "aria-label",
      "Los gastos representan " + pctGastado + " del ingreso. " + (r.balance > 0 ? "Queda disponible " + C.formatearMXN(r.balance) + "." : "No queda disponible para ahorrar.")
    );

    const cuerpo = document.getElementById("tabla-cuerpo");
    cuerpo.replaceChildren();
    if (r.categorias.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 3;
      td.textContent = "Sin gastos registrados.";
      tr.appendChild(td);
      cuerpo.appendChild(tr);
    }
    r.categorias.forEach((cat) => {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = cat.nombre;
      const monto = document.createElement("td");
      monto.className = "num";
      monto.textContent = C.formatearMXN(cat.centavos);
      const pct = document.createElement("td");
      pct.className = "num";
      pct.textContent = C.formatearPorcentaje(cat.porcentaje);
      tr.append(th, monto, pct);
      cuerpo.appendChild(tr);
    });
    document.getElementById("tabla-total").textContent = C.formatearMXN(r.totalGastos);
    document.getElementById("tabla-total-pct").textContent = r.totalGastos > 0 ? "100 %" : "—";

    estadoVacio.hidden = true;
    resultado.hidden = false;
  }

  function calcular() {
    const { errores, ingresoCentavos, gastos } = validar();
    if (errores.length > 0) {
      resultado.hidden = true;
      estadoVacio.hidden = false;
      estadoVacio.querySelector("p").textContent =
        "Revisa los campos marcados en rojo: hay " + errores.length + (errores.length === 1 ? " dato inválido." : " datos inválidos.");
      anunciar("No se pudo calcular. Hay " + errores.length + (errores.length === 1 ? " dato inválido. " : " datos inválidos. ") +
        errores.map((e) => document.getElementById(e.getAttribute("aria-describedby").split(" ").pop()).textContent).join(" "));
      errores[0].focus();
      return;
    }
    const r = C.calcularPresupuesto(ingresoCentavos, gastos);
    estadoVacio.querySelector("p").innerHTML = "Escribe tus ingresos y gastos, y presiona <strong>Calcular presupuesto</strong> para ver tu balance.";
    pintarResultado(r);
    anunciar("Resultado: ingresos " + C.formatearMXN(r.ingresoCentavos) + ", gastos " + C.formatearMXN(r.totalGastos) +
      ", balance " + C.formatearMXN(r.balance) + ". " + C.explicarBalance(r));
  }

  function iniciarFilas() {
    listaGastos.replaceChildren();
    contadorFilas = 0;
    categoriasExtra = 0;
    CATEGORIAS_INICIALES.forEach((nombre) => listaGastos.appendChild(crearFila(nombre, false)));
  }

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    calcular();
  });

  // Al corregir un campo, se limpia su error.
  formulario.addEventListener("input", (evento) => {
    const input = evento.target;
    if (input.matches("input") && input.hasAttribute("aria-invalid")) mostrarError(input, "");
  });

  botonAgregar.addEventListener("click", () => {
    if (listaGastos.querySelectorAll(".gasto__nombre").length >= 5) {
      anunciar("Puedes agregar hasta 5 categorías adicionales.");
      return;
    }
    categoriasExtra += 1;
    const fila = crearFila("Categoría adicional " + categoriasExtra, true);
    listaGastos.appendChild(fila);
    fila.querySelector(".gasto__nombre").focus();
    anunciar("Se agregó una categoría. Escribe su nombre y su monto.");
  });

  formulario.addEventListener("reset", () => {
    window.setTimeout(() => {
      iniciarFilas();
      limpiarErrores();
      resultado.hidden = true;
      estadoVacio.hidden = false;
      estadoVacio.querySelector("p").innerHTML = "Escribe tus ingresos y gastos, y presiona <strong>Calcular presupuesto</strong> para ver tu balance.";
      ingreso.focus();
      anunciar("Calculadora reiniciada.");
    }, 0);
  });

  iniciarFilas();
})();
