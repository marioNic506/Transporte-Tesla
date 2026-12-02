# Decisiones de arquitectura y producto

Registro de decisiones vigentes de la aplicación. Se revisan cuando cambian los requisitos, el modelo de operación o la plataforma; las recomendaciones no equivalen a funcionalidades implementadas.

| ID | Decisión | Estado |
|---|---|---|
| DEC-001 | Mantener la interfaz como aplicación Next.js App Router con TypeScript y React. Las rutas por módulo comparten componentes de presentación y validación. | Vigente |
| DEC-002 | Usar Convex como backend y fuente de verdad para datos de negocio, con Convex Auth para sesiones. El servidor valida roles en cada función; la protección de rutas de la interfaz no sustituye la autorización. | Vigente |
| DEC-003 | Admitir tres roles (`admin`, `vendedor`, `cliente`): el primer administrador se activa con configuración privada; los vendedores requieren invitación administrativa; el registro de clientes es público. No se ofrece registro público de administrador. | Vigente |
| DEC-004 | Registrar cada asiento vendido o reservado como un documento `pasajes` relacionado con salida, factura y comprador. Comprobar ocupación en una mutación transaccional y persistir factura y pasajes juntos. | Vigente |
| DEC-005 | Permitir tarifas por rango/clase de servicio y conservar `precioPasaje` para compatibilidad con salidas de precio único. La tarifa concreta se determina en el backend a partir del asiento. | Vigente |
| DEC-006 | Mantener recibos y comprobantes de transporte como registros internos; no afirmar emisión fiscal ni cobro en línea hasta integrar y validar formalmente esos servicios. | Vigente |
| DEC-007 | Mantener la configuración en `configuracion_empresa` y preparar el registro de auditoría en `auditoria`, separados de los datos transaccionales de viajes y ventas. | Vigente |
| DEC-008 | Conservar historial e identidad de vendedores al finalizar un contrato; revocar el acceso del vendedor, pero no borrar su atribución de ventas. | Vigente |
| DEC-009 | Mantener CSV para exportaciones inmediatas de listados cargados en el cliente; evaluar XLSX solo con requisitos de hojas, límites, privacidad y permisos definidos. | Vigente |

## Consecuencias y límites aceptados

- El administrador inicial y las claves de autenticación requieren configuración segura fuera del repositorio. La clave temporal de alta se elimina después de utilizarla.
- Las invitaciones actuales son de un solo uso y revocables, pero no caducan. La caducidad queda como recomendación pendiente hasta acordar un plazo operativo.
- Los asientos ocupados se derivan de los registros de pasajes; la validación del backend es autoritativa frente al estado mostrado por una pantalla abierta.
- El esquema y la mutación interna de auditoría están disponibles, pero las operaciones de negocio aún no las invocan.
- Las tarifas publicadas deben ser comprobadas por el negocio frente a la regulación vigente. Los cálculos del sistema no constituyen asesoría fiscal o regulatoria.
- El respaldo, restauración y disponibilidad de producción dependen de una política operacional por definir; no se consideran garantizados por el código de la aplicación.
