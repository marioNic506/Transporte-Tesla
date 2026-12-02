# Plan de pruebas y cierre — Fase 9

## Matriz de cobertura

| Nivel | Área | Escenario | Archivo / comando |
|---|---|---|---|
| Unitario | Totales de pasajes | Redondeo monetario e IVA incluido | `tests/unit/ticketTotals.test.ts` |
| Unitario | Tarifas | Sugerencias, rangos completos, selección por asiento y compatibilidad legado | `tests/unit/serviceFares.test.ts` |
| Unitario | Distribución de asientos | Prioridad declarada/configurada, distribución por defecto y configuraciones inválidas | `tests/unit/vehicleSeatLayout.test.ts` |
| Unitario | Validadores UI | Documento/CI, teléfono, capacidad, moneda y mensajes de error accesibles | `tests/unit/validators.test.ts` |
| Unitario | CSV | Conversión y manejo de valores exportados | `tests/unit/csv.test.ts` |
| Backend | Reserva de asientos | Un cliente no puede reservar un asiento ocupado | `tests/convex/backend.test.ts` |
| Backend | Autorización | Creación de viajes requiere administrador | `tests/convex/backend.test.ts` |
| Backend | Aislamiento | Cada cliente solo consulta sus propias compras | `tests/convex/backend.test.ts` |
| Backend | Contrato vendedor | Cuenta de vendedor finalizada pierde acceso | `tests/convex/backend.test.ts` |
| Backend | Viajes | Ruta inválida y transición ilegal de estado se rechazan | `tests/convex/backend.test.ts` |
| Backend | Invitaciones | Invitación para vendedor solo puede consumirse una vez | `tests/convex/backend.test.ts` |
| Backend | Compatibilidad | Precio legado equivale al precio de una tarifa nueva única | `tests/convex/backend.test.ts` |
| E2E | Acceso | Formulario, controles obligatorios, validación de credenciales, cambio registro/ingreso y vista sin desbordamiento horizontal en Chromium de escritorio y móvil | `tests/e2e/login.spec.ts`; `npm run test:e2e` |
| Documentación | Instalación, variables, estructura, roles y calidad | Instrucciones y comandos coinciden con configuración del proyecto | `README.md`, `AUTHENTICATION.md` |
| Arquitectura | Datos y venta | Diagrama Mermaid de entidades y flujo de venta/reserva | `docs/ARQUITECTURA.md` |
| Compatibilidad | Esquema Convex | Comparación con `docs/schema.base.ts.txt`; identificar únicamente adiciones | `convex/schema.ts` |
| Compatibilidad | API Convex | Inventario de funciones exportadas y firmas de argumentos frente a `docs/CONTRATO-API.md` | `scripts/generate_contract_inventory.py`, `docs/CONTRATO-API.md` |

## Quality gate

Ejecutado desde la raíz del repositorio:

```powershell
npx tsc --noEmit
npx eslint src convex
npm test
npm run test:e2e
npm run build
```

`npm run test:e2e` requiere Chromium de Playwright. Si no está instalado en el equipo, ejecuta `npx playwright install chromium`. Los E2E verifican interfaz y comportamiento del formulario; no requieren credenciales reales ni servicios externos.

## Resultados de Fase 9

| Control | Resultado |
|---|---|
| `npx tsc --noEmit` | Correcto; exit code 0, sin diagnósticos. |
| `npx eslint src convex` | Correcto; exit code 0, sin errores ni advertencias. |
| `npm test` | Correcto; 6 archivos y 19 pruebas aprobados. |
| `npm run test:e2e` | Correcto; 8 pruebas Chromium aprobadas en escritorio y móvil (44.6 s). |
| `npm run build` | Correcto; compilación optimizada y generación de 60 páginas estáticas. |
| Esquema vs. base | Correcto; solo se agregaron `auditoria` y `configuracion_empresa`; las tablas existentes no cambiaron. |
| Firmas Convex vs. contrato | Correcto; inventario regenerado con 217 funciones y argumentos actuales. No hay cambios en el código Convex en Fase 9. |

### Compatibilidad revisada

- En el contrato previo había 202 funciones reales presentes también en el inventario actual. Se documentaron 15 funciones que faltaban y se retiraron 11 filas de fábricas de autorización (`adminQuery`, `staffQuery`, etc.) que no son endpoints registrados.
- La comparación de `convex/schema.ts` con `docs/schema.base.ts.txt` no encontró cambios en entidades existentes: las únicas diferencias son las dos tablas adicionales descritas arriba.
- Fase 9 no modifica funciones ni argumentos Convex; por tanto, no introduce cambios incompatibles en la API.
