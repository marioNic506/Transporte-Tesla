# Plan de pruebas — Fase 7

## Matriz de cobertura

| Nivel | Área | Escenario | Archivo / comando |
|---|---|---|---|
| Unitario | Totales de pasajes | Redondeo monetario e IVA incluido | `tests/unit/ticketTotals.test.ts` |
| Unitario | Tarifas | Sugerencias, rangos completos, selección por asiento y compatibilidad legado | `tests/unit/serviceFares.test.ts` |
| Unitario | Distribución de asientos | Prioridad declarada/configurada, distribución por defecto y configuraciones inválidas | `tests/unit/vehicleSeatLayout.test.ts` |
| Unitario | Validadores UI | Documento/CI, teléfono, capacidad, moneda y mensajes de error accesibles | `tests/unit/validators.test.ts` |
| Backend | Reserva de asientos | Un cliente no puede reservar un asiento ocupado | `tests/convex/backend.test.ts` |
| Backend | Autorización | Creación de viajes requiere administrador | `tests/convex/backend.test.ts` |
| Backend | Aislamiento | Cada cliente solo consulta sus propias compras | `tests/convex/backend.test.ts` |
| Backend | Contrato vendedor | Cuenta de vendedor finalizada pierde acceso | `tests/convex/backend.test.ts` |
| Backend | Viajes | Ruta inválida y transición ilegal de estado se rechazan | `tests/convex/backend.test.ts` |
| Backend | Invitaciones | Invitación para vendedor solo puede consumirse una vez | `tests/convex/backend.test.ts` |
| Backend | Compatibilidad | Precio legado equivale al precio de una tarifa nueva única | `tests/convex/backend.test.ts` |
| E2E | Acceso | Formulario, controles obligatorios, validación de credenciales, cambio registro/ingreso y vista sin desbordamiento horizontal en Chromium de escritorio y móvil | `tests/e2e/login.spec.ts`; `npm run test:e2e` |

## Comandos del quality gate

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

El workflow de CI ejecuta los cinco controles y prepara Chromium antes de los E2E. Las pruebas E2E verifican presentación y comportamiento del formulario; no requieren credenciales reales ni servicios externos.

## Ejecución local

| Control | Resultado |
|---|---|
| `npm run typecheck` | Correcto |
| `npm run lint` | Correcto |
| `npm test` | Correcto: 17 pruebas |
| `npm run build` | Correcto |
| `npm run test:e2e` | Correcto: 8 pruebas Chromium en viewport de escritorio y móvil |
