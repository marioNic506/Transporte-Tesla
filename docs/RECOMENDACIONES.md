# Recomendaciones técnicas

## Elementos obsoletos pendientes de evaluar

- **Dependencia `requests@0.3.0`**: aparece en `package.json` y `package-lock.json`, y está instalada (`npm ls requests --depth=0`). No se encontraron imports desde `src`, `convex` ni `scripts`. Se conserva; evaluar su retiro en una limpieza de dependencias independiente.
- **`alertas.ts`**: no se encontró ese archivo ni referencias a él. Las alertas actuales se calculan en `src/app/dashboard/_components/dashboard-content.tsx`. Se conserva esa implementación y no se crea ni elimina ningún archivo de alertas.

## Mejoras profesionales pendientes

- **Caducidad de invitaciones**: definir un plazo de validez para invitaciones de vendedores, mostrar su vigencia en administración y rechazar códigos vencidos en el proceso de registro. Acordar primero el plazo con el negocio y conservar la revocación actual.
- **Intentos de inicio de sesión**: evaluar límites por cuenta e IP, demoras progresivas y alertas ante actividad anómala. Usar el mecanismo soportado por Convex Auth y evitar bloqueos permanentes que permitan denegación de servicio.
- **Copias de seguridad**: automatizar exportaciones/capturas del backend, establecer frecuencia y retención según el volumen de datos, cifrar copias y probar periódicamente la restauración en un entorno separado.
- **Exportación a Excel**: los listados incorporan CSV de los datos ya cargados en el cliente. Si se requiere formato XLSX, definir hojas, tipos de celda, límites y permisos antes de añadir una dependencia; proteger las exportaciones de datos personales y financieras.
