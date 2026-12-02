# Arquitectura

## Vista general

```mermaid
flowchart LR
  Browser[ navegador / Next.js App Router ] -->|consultas y mutaciones autenticadas| Convex[Convex backend]
  Browser -->|sesión| Auth[Convex Auth]
  Auth --> Convex
  Convex --> DB[(Convex database)]
  Convex --> Storage[(Convex file storage)]
  Convex --> Audit[auditoria]
  Convex --> Config[configuracion_empresa]
```

Next.js organiza las pantallas por ruta y rol. Convex mantiene los datos, expone consultas, mutaciones y acciones, y valida autenticación y autorización en el servidor. La interfaz puede ocultar acciones, pero cada función sensible valida nuevamente el rol. Las fotos y adjuntos se guardan en Convex Storage; sus referencias se conservan en documentos de la base.

## Entidades principales

Las relaciones de ventas muestran el vínculo de cada boleto con la salida y la factura; los datos particulares de pasajeros que no tienen cuenta también se guardan en el pasaje.

```mermaid
erDiagram
  users ||--o| clientes_ventas : "userId (perfil de cliente)"
  users ||--o{ facturas_ventas : "vendedorId"
  users ||--o{ seller_invitations : "createdBy"
  users ||--o{ auditoria : "usuarioId"
  clientes_ventas ||--o{ facturas_ventas : "clienteId"
  clientes_ventas ||--o{ pasajes : "clienteId"
  choferes ||--o{ viajes : "choferId"
  vehiculos ||--o{ viajes : "vehiculoId"
  viajes ||--o{ pasajes : "viajeId"
  facturas_ventas ||--o{ pasajes : "facturaId"
  viajes ||--o{ viajes_historial : "viajeId"
  users ||--o{ viajes_historial : "registradoPor"
  configuracion_empresa {
    string nombreComercial
    string colorMarca
    string moneda
    string politicaCancelacion
  }
```

`configuracion_empresa` es un documento de configuración de la empresa y no depende de una salida. El esquema `auditoria` y su mutación interna permiten registrar usuario opcional, acción, entidad, identificador y fecha; la integración de esa mutación con las operaciones de negocio aún no está habilitada. El esquema completo y los tipos de campos están definidos en `convex/schema.ts`; el inventario relacional se publica en [CONTRATO-API.md](./CONTRATO-API.md).

## Flujo de venta y reserva de pasajes

```mermaid
flowchart TD
  Start[Personal inicia venta o cliente abre portal] --> Trip[Seleccionar salida futura]
  Trip --> Profile{Rol y perfil válidos}
  Profile -->|Personal autorizado| Staff[Seleccionar pasajero y asientos]
  Profile -->|Cliente| OwnProfile[Crear o validar perfil propio]
  OwnProfile --> Customer[Elegir uno o más asientos y registrar viajeros]
  Staff --> Check[Validar salida, bus operativo, capacidad y tarifas]
  Customer --> Check
  Check --> Seat{Asientos y documentos disponibles}
  Seat -->|No| Reject[Rechazar operación sin guardar cambios]
  Seat -->|Sí| Totals[Calcular subtotal e IVA incluido]
  Totals --> Invoice[Crear factura o recibo interno]
  Invoice --> Tickets[Crear un registro pasajes por asiento]
  Tickets --> Done[Mostrar confirmación y permitir consultar recibo]
```

1. El personal usa las funciones de ventas, limitadas a administración y vendedores. El cliente autenticado solo puede vender para su perfil vinculado y consulta sus propias compras.
2. El backend comprueba que la salida siga pendiente, no esté archivada, tenga horario futuro y disponga de un vehículo operativo con capacidad válida. Las tarifas aplicables se resuelven desde la clase de servicio del asiento; las salidas legadas usan su precio único.
3. La mutación valida asientos repetidos, ocupados o fuera de capacidad, documentos repetidos para la misma salida y montos calculados. Un fallo detiene la mutación completa.
4. En una operación válida, la misma mutación registra la factura y un documento `pasajes` por cada asiento. Convex confirma sus escrituras como una unidad transaccional, por lo que factura y pasajes no quedan parcialmente guardados.
5. El portal deja el recibo en estado pendiente de pago. El sistema no procesa pagos ni emite documentos fiscales SIAT.
