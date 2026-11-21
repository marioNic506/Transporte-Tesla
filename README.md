# Transporte Tesla Potosí

Sistema web de gestión para una empresa de transporte terrestre con operación en Potosí, Bolivia. La interfaz utiliza una paleta roja y blanca y formatos regionales bolivianos.

## Módulos

- Registro de pasajeros con CI/NIT, contacto y ubicación.
- Registro de viajes en rutas bolivianas y asignación de bus y conductor.
- Venta de pasajes con selección de asientos 2+2 según la capacidad del bus y registro rápido de pasajeros.
- Manifiesto imprimible por salida con ruta, bus, conductor y lista de pasajeros.
- Registro de ventas y comprobantes internos en bolivianos (BOB).
- Administración de flota, conductores, mantenimiento, compras y proveedores.
- Borradores imprimibles de contratos laborales para choferes; revisa los datos y condiciones con asesoría laboral en Bolivia antes de firmar.
- Panel operativo y reportes.

## Tecnologías

- Next.js 15, React 19 y TypeScript.
- Convex para datos y funciones de backend.
- Tailwind CSS y componentes Radix UI.

## Desarrollo

Para configurar Convex Auth, los roles, las cuentas iniciales de personal y el portal del cliente, sigue [AUTHENTICATION.md](./AUTHENTICATION.md).

```bash
npm install
npx convex dev
# En otra terminal:
npm run dev
```

Las salidas programadas admiten venta de asientos y validan que no se venda dos veces el mismo asiento. Se usa la tarifa por kilómetro configurada para el bus; si no existe, el operador debe ingresar la tarifa base antes de registrar la venta. Verifica las bandas vigentes de la ATT antes de aplicar tarifas. Los comprobantes son internos y no sustituyen facturas fiscales del SIAT; el manifiesto es un documento operativo y no reemplaza trámites oficiales. La integración con GPS, monitoreo ATT, encomiendas o pagos QR no está habilitada.
"# transporte-tesla" 
"# Transporte-Tesla" 
