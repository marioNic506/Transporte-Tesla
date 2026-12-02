# Recomendaciones técnicas

Estas mejoras son trabajo futuro, no funcionalidades disponibles. Se ordenan por riesgo y valor operativo; confirmar primero requisitos y responsables con la empresa.

## Prioridad alta

- **Copias de seguridad y restauración**: definir responsable, frecuencia, retención y objetivo de recuperación; automatizar exportación/copia cifrada y restringir su acceso. Probar restauraciones periódicas en un entorno separado y conservar evidencia del resultado.
- **Monitoreo del despliegue**: habilitar alertas para fallos de Convex, autenticación, builds y disponibilidad web; documentar quién atiende incidentes y cómo comunicar una interrupción.
- **Validación previa a producción**: usar despliegues separados de desarrollo/producción, revisar variables y dominios antes de publicar, probar permisos por rol con cuentas sin datos reales y evitar que el código de bootstrap permanezca configurado después del alta inicial.
- **Revisión de privacidad y retención**: acordar plazos para CI/documentos, teléfonos, direcciones, recibos y manifiestos. Limitar exportaciones y accesos operativos al mínimo necesario, y establecer cómo responder a solicitudes de rectificación o eliminación sin destruir registros contables requeridos.

## Prioridad media

- **Caducidad de invitaciones**: acordar un plazo de validez, mostrar vencimiento en administración y rechazar códigos vencidos en el backend. Mantener el uso único, almacenamiento de hashes y revocación existentes; no fijar plazo hasta recibir aprobación del negocio.
- **Protección contra intentos de inicio de sesión**: evaluar límites por cuenta e IP, demoras progresivas y alertas ante actividad anómala usando mecanismos compatibles con Convex Auth. Evitar bloqueos permanentes que permitan una denegación de servicio.
- **Pruebas de restauración y recuperación de cuenta**: incorporar un procedimiento documentado y revisiones periódicas; entregar códigos de recuperación directamente al titular, no por canales públicos.
- **Cobertura E2E de ventas**: después de contar con un entorno aislado y datos de prueba, añadir escenarios de selección de asientos, concurrencia, confirmación y aislamiento de recibos. No usar credenciales reales en CI.
- **Pruebas de contrato automatizadas**: ejecutar el generador del inventario API en CI y verificar que cambios intencionales de nombres o argumentos sean revisados como cambios de compatibilidad. Documentar explícitamente las nuevas funciones aditivas.
- **Límites y rendimiento**: revisar paginación en todas las consultas de listados grandes, agregar índices según patrones de acceso observados y establecer límites explícitos para exportaciones CSV.

## Prioridad baja / según necesidad de negocio

- **Exportación XLSX**: hoy se dispone de CSV de los datos cargados por el cliente. Si se requiere Excel, acordar hojas, tipos de celda, filtros, tamaño máximo y permisos antes de añadir una dependencia; proteger datos personales y financieros.
- **Integraciones externas**: definir primero contratos, responsables y requisitos de cumplimiento para pagos QR, facturación SIAT, GPS, ATT o encomiendas. La aplicación no debe presentar estas integraciones como activas hasta completar pruebas y habilitación formal.
- **Dependencias sin uso aparente**: `requests@0.3.0` está presente en `package.json`/`package-lock.json`; no se encontraron imports en `src`, `convex` ni `scripts`. Confirmar su uso operacional y retirarla en un cambio separado, con actualización del lockfile y ejecución de los controles.
- **Alertas operativas**: actualmente se calculan en `src/app/dashboard/_components/dashboard-content.tsx`; no hay un módulo `alertas.ts`. Si se requiere historial, notificaciones o programación de alertas, definir antes el ciclo de vida y los destinatarios.
