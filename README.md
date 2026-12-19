# Calculadora de presupuesto familiar

Proyecto de la **Semana 3** de la Academia Iquiti: *Calculadora de presupuesto familiar*.

Calculadora que funciona en el navegador: recibe el ingreso mensual y los gastos por categoría en pesos mexicanos (MXN), rechaza valores inválidos, agrupa los totales por categoría y explica el balance (superávit, equilibrio o déficit). Incluye una barra visual de distribución del ingreso.

**Sitio publicado (HTTPS):** https://iopsyc.github.io/iquiti-s03-calculadora-presupuesto/

## Funciones

- Ingreso mensual obligatorio y 7 categorías de gasto (las categorías en blanco cuentan como $0).
- Opción de agregar hasta 5 categorías propias con nombre personalizado.
- Validación con mensajes claros debajo de cada campo y anuncio para lectores de pantalla (`aria-live`).
- Resultado con ingresos, gastos, balance, porcentaje de ahorro, explicación en palabras, barra de distribución y tabla de gastos por categoría.
- Botón **Reiniciar** que limpia campos, errores y resultados.
- **Privacidad:** no usa `localStorage`, cookies ni red. Todo se calcula en la página y se borra al recargar.

## Formatos aceptados

| Entrada | Resultado |
|---|---|
| `12500`, `12500.50` | Válido |
| `12,500.50`, `$ 1,200` | Válido (separador de miles y signo de pesos opcionales) |
| vacío en un gasto | Se toma como $0 |
| vacío en el ingreso | «El ingreso es obligatorio.» |
| `-100` | «… no puede ser negativo.» |
| `abc`, `NaN`, `1e5`, `1,25` | «… debe ser un número…» |
| `12.345` | «… admite máximo dos decimales…» |
| más de `10,000,000` | «… es demasiado grande. El máximo es $10,000,000.00.» |

## Instalación y uso local

No requiere instalación para usarse.

```bash
git clone https://github.com/iopsyc/iquiti-s03-calculadora-presupuesto.git
cd iquiti-s03-calculadora-presupuesto
python3 -m http.server 8000
# visita http://localhost:8000
```

Pruebas automáticas de la lógica (Node.js 18 o superior):

```bash
node --test pruebas/calculo.test.js
```

## Estructura

```
.
├── index.html
├── styles.css
├── calculo.js          # lógica pura: lectura de montos, totales, formato
├── script.js           # interfaz, validación visible y accesibilidad
├── pruebas/
│   └── calculo.test.js # pruebas unitarias con node:test
├── img/icono.svg
└── README.md
```

## Validación y pruebas realizadas

**Pruebas unitarias:** 7 de 7 pasan (`node --test pruebas/calculo.test.js`). Cubren montos válidos, campos vacíos, negativos, texto, `NaN`, `Infinity`, más de dos decimales, montos desproporcionados, balances positivo, negativo y neutro, ingreso cero y formato MXN.

| Prueba manual | Cómo se hizo | Resultado |
|---|---|---|
| Validación de HTML | `html-validate` | Sin errores |
| Envío vacío | `Enter` en el campo de ingreso sin datos | «El ingreso es obligatorio.», foco en el ingreso, anuncio en `aria-live` |
| Varios inválidos a la vez | −100, «abc», 12.345 y 20000000 | 4 mensajes específicos, foco en el primer campo inválido, resultado oculto |
| Caso válido | Ingreso 15,000; gastos 5000, 3,200.50, 800, 600, 350 | Gastos $9,950.50, balance $5,049.50, ahorro 33.7 %, barra al 66.3 % |
| Categoría adicional | Agregar «Mascotas» $450 con teclado | Aparece en la tabla con su nombre y porcentaje |
| Déficit | Ingreso 5,000 con gastos mayores | Balance −$5,400.50 en rojo, explicación del faltante, barra completa marcada como excedida |
| Reiniciar | Botón Reiniciar | Campos vacíos, 7 categorías originales, resultado oculto, foco en el ingreso |
| Teclado | Recorrido completo con `Tab` y `Enter` | Orden lógico; todos los campos y botones tienen etiqueta y foco visible |
| Lectores de pantalla | Revisión de `aria-live`, `aria-invalid` y `aria-describedby` | Errores y resultados se anuncian; cada error está asociado a su campo |
| Sin almacenamiento | Revisión de `localStorage`, `sessionStorage` y cookies tras usar la calculadora | Vacíos |
| Responsivo | 320 px, 375 px y 1280 px | Sin desbordamiento horizontal; dos columnas desde 900 px |
| Consola | Carga y uso en Chrome | Sin errores |

### Casos límite revisados

- Ingreso 0 con gastos: explica que no hay ingreso registrado.
- Ingresos iguales a los gastos: estado neutro, «quedas en ceros».
- Centavos: `0.10` se suma sin errores de redondeo porque los montos se manejan en centavos enteros.
- Límite máximo exacto (`10,000,000`) aceptado; un centavo más, rechazado.

## Reflexión de aprendizaje

- **Decisiones:** separar la lógica (`calculo.js`) de la interfaz (`script.js`) para poder probar los cálculos sin navegador, y trabajar en centavos enteros para evitar errores de redondeo con decimales.
- **Tradeoffs:** aceptar la coma solo como separador de miles evita ambigüedad con la coma decimal, pero alguien que escriba «1,25» verá un error en lugar de interpretarse como 1.25.
- **Un reto:** definir reglas de lectura de montos que sean estrictas con datos inválidos y flexibles con formatos comunes, con un mensaje distinto para cada caso.
- **Siguiente mejora:** permitir comparar el presupuesto de varios meses exportándolo como archivo, siempre de forma local y sin guardar datos sensibles.

## Créditos

Diseño y código propios. Proyecto de aprendizaje de la Academia Iquiti.
