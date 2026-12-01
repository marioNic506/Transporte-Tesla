# Recomendaciones técnicas

## Elementos obsoletos pendientes de evaluar

- **Dependencia `requests@0.3.0`**: aparece en `package.json` y `package-lock.json`, y está instalada (`npm ls requests --depth=0`). No se encontraron imports desde `src`, `convex` ni `scripts`. Se conserva; evaluar su retiro en una limpieza de dependencias independiente.
- **`alertas.ts`**: no se encontró ese archivo ni referencias a él. Las alertas actuales se calculan en `src/app/dashboard/_components/dashboard-content.tsx`. Se conserva esa implementación y no se crea ni elimina ningún archivo de alertas.
