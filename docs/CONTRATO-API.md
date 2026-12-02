# Contrato API Convex

Inventario generado: 2026-12-01

## Funciones exportadas

| Archivo | Nombre | Tipo | Wrapper | Args resumidos |
|---|---|---|---|---|
| admin_auth.ts | createSellerInvite | adminAction | adminAction |  |
| admin_auth.ts | storeSellerInvite | internalMutation | internalMutation | codeHash: v.string(), createdBy: v.id("users") |
| admin_auth.ts | listSellerInvites | adminQuery | adminQuery |  |
| admin_auth.ts | listSellers | adminQuery | adminQuery |  |
| admin_auth.ts | listPasswordRecoveryCandidates | adminQuery | adminQuery |  |
| admin_auth.ts | issuePasswordRecoveryCode | adminMutation | adminMutation | userId: v.id("users") |
| admin_auth.ts | terminateSellerContract | adminMutation | adminMutation | userId: v.id("users") |
| admin_auth.ts | reactivateSeller | adminMutation | adminMutation | userId: v.id("users") |
| admin_auth.ts | deleteTerminatedSellerContract | adminMutation | adminMutation | userId: v.id("users") |
| admin_auth.ts | updateSellerPersonalData | adminMutation | adminMutation | userId: v.id("users"), name: v.string(), phone: v.string(), documentNumber: v.string(), address: v.string(), sellerLocation: v.string(), |
| admin_auth.ts | revokeSellerInvite | adminMutation | adminMutation | id: v.id("seller_invitations") |
| auditoria.ts | registrar | internalMutation | internalMutation | usuarioId: v.optional(v.id("users")), accion: v.string(), entidad: v.string(), entidadId: v.optional(v.string()), detalles: v.optional(v.string()), |
| authz.ts | currentUser | query | query |  |
| authz.ts | generateProfileImageUploadUrl | sellerMutation | sellerMutation |  |
| authz.ts | updateProfileImage | sellerMutation | sellerMutation | storageId: v.id("_storage") |
| authz.ts | adminSetupStatus | query | query |  |
| authz.ts | roleForUser | internalQuery | internalQuery | userId: v.id("users") |
| categorias.ts | buscar | query | query | q: v.optional(v.string()), limit: v.optional(v.number()), cursor: v.optional(v.id("categorias")), |
| categorias.ts | crear | mutation | mutation | nombre: v.string() |
| categorias.ts | eliminar | mutation | mutation | id: v.id("categorias") |
| choferes.ts | listar | query | query |  |
| choferes.ts | estadisticas | query | query |  |
| choferes.ts | crear | mutation | mutation | nombre: v.string(), apellido: v.string(), dni: v.string(), telefono: v.optional(v.string()), licencia: v.string(), estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")), |
| choferes.ts | actualizar | mutation | mutation | id: v.id("choferes"), nombre: v.string(), apellido: v.string(), dni: v.string(), telefono: v.optional(v.string()), licencia: v.string(), estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")), |
| choferes.ts | eliminar | mutation | mutation | id: v.id("choferes") |
| choferes.ts | obtener | query | query | id: v.id("choferes") |
| clientes.ts | crear | mutation | mutation | nombre: v.string(), correo: v.string(), telefono: v.optional(v.string()), empresa: v.optional(v.string()), notas: v.optional(v.string()), |
| clientes.ts | listar | query | query | busqueda: v.optional(v.string()) |
| clientes.ts | obtener | query | query | id: v.id("clientes") |
| clientes.ts | actualizar | mutation | mutation | id: v.id("clientes"), nombre: v.string(), correo: v.string(), telefono: v.optional(v.string()), empresa: v.optional(v.string()), notas: v.optional(v.string()), |
| clientes.ts | eliminar | mutation | mutation | id: v.id("clientes") |
| clientes.ts | eliminarCliente | mutation | mutation | id: v.id("clientes") |
| clientes_ventas.ts | crear | mutation | mutation | razonSocial: v.string(), alias: v.optional(v.string()), cuit: v.string(), direccion: v.string(), provincia: v.optional(v.string()), ciudad: v.optional(v.string()), codigoPostal: v.optional(v.string()), telefono: v.optional(v.string()), email: v.optional(v.string()), estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")), notas: v.optional(v.string()), creadoPor: v.optional(v.string()), |
| clientes_ventas.ts | listar | query | query | busqueda: v.optional(v.string()) |
| clientes_ventas.ts | obtener | query | query | id: v.id("clientes_ventas") |
| clientes_ventas.ts | actualizar | mutation | mutation | id: v.id("clientes_ventas"), razonSocial: v.string(), alias: v.optional(v.string()), cuit: v.string(), direccion: v.string(), provincia: v.optional(v.string()), ciudad: v.optional(v.string()), codigoPostal: v.optional(v.string()), telefono: v.optional(v.string()), email: v.optional(v.string()), estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")), notas: v.optional(v.string()), |
| clientes_ventas.ts | eliminar | mutation | mutation | id: v.id("clientes_ventas") |
| combos_pago.ts | listar | query | query |  |
| combos_pago.ts | crear | mutation | mutation | nombre: v.string(), descripcion: v.optional(v.string()), componentes: v.array( v.object({ medio: v.union( v.literal("EFECTIVO"), v.literal("TRANSFERENCIA"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("OTRO") ), porcentaje: v.optional(v.number()), montoFijo: v.optional(v.number()), }) ), |
| combos_pago.ts | editar | mutation | mutation | id: v.id("combos_pago"), nombre: v.string(), descripcion: v.optional(v.string()), componentes: v.array( v.object({ medio: v.union( v.literal("EFECTIVO"), v.literal("TRANSFERENCIA"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("OTRO") ), porcentaje: v.optional(v.number()), montoFijo: v.optional(v.number()), }) ), |
| combos_pago.ts | desactivar | mutation | mutation | id: v.id("combos_pago") |
| comprobantes_prov.ts | crear | mutation | mutation | proveedorId: v.id("proveedores"), proveedorCuit: v.string(), // ⬅️ nuevo tipoComprobanteId: v.id("tipos_comprobante"), letra: v.string(), sucursal: v.string(), numero: v.string(), fecha: v.string(), hora: v.string(), items: v.array( v.object({ repuestoId: v.id("repuestos"), cantidad: v.number(), precioUnitario: v.number(), }) ), |
| comprobantes_prov.ts | listar | query | query |  |
| comprobantes_prov.ts | obtener | query | query | id: v.id("comprobantes_prov") |
| comprobantes_prov.ts | proximoNumero | query | query | sucursal: v.string() |
| comprobantes_prov.ts | registrarPago | mutation | mutation | comprobanteId: v.id("comprobantes_prov"), pagos: v.array( v.object({ medio: v.union( v.literal("TRANSFERENCIA"), v.literal("EFECTIVO"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("OTRO") ), importe: v.number(), referencia: v.optional(v.string()), notas: v.optional(v.string()), }) ), |
| comprobantes_prov.ts | registrarPagoMultiple | mutation | mutation | facturasIds: v.array(v.id("comprobantes_prov")), pagos: v.array( v.object({ medio: v.union( v.literal("TRANSFERENCIA"), v.literal("EFECTIVO"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("OTRO") ), importe: v.number(), referencia: v.optional(v.string()), notas: v.optional(v.string()), }) ), |
| configuracion.ts | obtener | query | query |  |
| configuracion.ts | obtenerMarcaPublica | query | query |  |
| configuracion.ts | generarUrlSubidaLogo | adminMutation | adminMutation |  |
| configuracion.ts | guardar | adminMutation | adminMutation | nombreComercial: v.string(), logoStorageId: v.union(v.id("_storage"), v.null()), colorMarca: v.string(), whatsapp: v.string(), direccion: v.string(), moneda: v.string(), textoPie: v.string(), politicaCancelacion: v.string(), ciudadBase: v.string(), ocultarTallerYCompras: v.boolean(), |
| contratos.ts | crearContrato | mutation | mutation | clienteId: v.id("clientes"), titulo: v.string(), fechaInicio: v.string(), fechaFin: v.optional(v.string()), monto: v.number(), estado: v.string(), // pendiente \| activo \| finalizado \| cancelado notas: v.optional(v.string()), |
| contratos.ts | actualizarContrato | mutation | mutation | id: v.id("contratos"), titulo: v.string(), fechaInicio: v.string(), fechaFin: v.optional(v.string()), monto: v.number(), estado: v.string(), notas: v.optional(v.string()), |
| contratos.ts | contratosPorCliente | query | query | clienteId: v.id("clientes") |
| contratos.ts | estadisticasContratos | query | query |  |
| contratos.ts | adjuntosPorContrato | query | query | contratoId: v.id("contratos") |
| contratos.ts | agregarAdjunto | mutation | mutation | contratoId: v.id("contratos"), archivoId: v.id("_storage"), nombre: v.optional(v.string()), tipo: v.optional(v.string()), tamanio: v.optional(v.number()), |
| contratos.ts | eliminarAdjunto | mutation | mutation | adjuntoId: v.id("contratos_adjuntos") |
| contratos.ts | historialPorContrato | query | query | contratoId: v.id("contratos") |
| contratos.ts | obtenerUrlSubida | action | action |  |
| contratos.ts | urlArchivo | query | query | archivoId: v.id("_storage") |
| contratos.ts | agregarAdjuntos | mutation | mutation | contratoId: v.id("contratos"), archivos: v.array( v.object({ archivoId: v.id("_storage"), nombre: v.optional(v.string()), tipo: v.optional(v.string()), tamanio: v.optional(v.number()), }) ), |
| contratos.ts | eliminarContrato | mutation | mutation | id: v.id("contratos") |
| contratos_choferes.ts | listar | query | query |  |
| contratos_choferes.ts | obtener | query | query | id: v.id("contratos_choferes") |
| contratos_choferes.ts | crearBorrador | mutation | mutation | choferId: v.id("choferes"), cargo: v.string(), fechaInicio: v.string(), fechaFin: v.string(), remuneracionBs: v.optional(v.number()), jornada: v.string(), |
| contratos_servicios.ts | listarConCliente | query | query |  |
| contratos_servicios.ts | estadisticas | query | query |  |
| contratos_servicios.ts | obtener | query | query | id: v.id("contratos_servicios") |
| contratos_servicios.ts | crear | mutation | mutation | clienteId: v.id("clientes_ventas"), tipo: v.string(), tarifaBase: v.number(), fechaInicio: v.string(), fechaFin: v.optional(v.string()), estado: v.string(), // "VIGENTE" \| "FINALIZADO" \| "PENDIENTE" notas: v.optional(v.string()), |
| contratos_servicios.ts | actualizar | mutation | mutation | id: v.id("contratos_servicios"), clienteId: v.id("clientes_ventas"), tipo: v.string(), tarifaBase: v.number(), fechaInicio: v.string(), fechaFin: v.optional(v.string()), estado: v.string(), notas: v.optional(v.string()), |
| contratos_servicios.ts | eliminar | mutation | mutation | id: v.id("contratos_servicios") |
| depositos.ts | listar | query | query |  |
| depositos.ts | obtener | query | query | id: v.id("depositos") |
| depositos.ts | crear | mutation | mutation | nombre: v.string(), provincia: v.string(), ciudad: v.string(), calle: v.string(), codigoPostal: v.string(), capacidad_total: v.optional(v.number()), |
| depositos.ts | actualizar | mutation | mutation | id: v.id("depositos"), nombre: v.optional(v.string()), provincia: v.optional(v.string()), ciudad: v.optional(v.string()), calle: v.optional(v.string()), codigoPostal: v.optional(v.string()), capacidad_total: v.optional(v.number()), |
| depositos.ts | eliminar | mutation | mutation | id: v.id("depositos") |
| depositos.ts | buscarPorProvincia | query | query | provincia: v.string() |
| depositos.ts | buscarPorCiudad | query | query | ciudad: v.string() |
| depositos.ts | getDeposito | query | query | depositoId: v.id("depositos") |
| depositos.ts | listarStockPorDeposito | query | query | depositoId: v.id("depositos") |
| detalle_traspaso.ts | crear | mutation | mutation | traspasoId: v.id("traspasos"), repuestoId: v.id("repuestos"), cantidad: v.number(), |
| detalle_traspaso.ts | listarPorTraspaso | query | query | traspasoId: v.id("traspasos") |
| facturas_prov.ts | listar | query | query | proveedorId: v.optional(v.id("proveedores")), estado: v.optional( v.union( v.literal("PENDIENTE"), v.literal("PARCIAL"), v.literal("PAGADA"), v.literal("ANULADA") ) ), desde: v.optional(v.string()), hasta: v.optional(v.string()), buscar: v.optional(v.string()), |
| facturas_prov.ts | obtener | query | query | id: v.id("facturas_prov") |
| facturas_prov.ts | crearDesdeOC | mutation | mutation | ocId: v.id("ordenes_compra"), numeroProveedor: v.string(), fechaEmision: v.string(), fechaVencimiento: v.optional(v.string()), notas: v.optional(v.string()), |
| facturas_prov.ts | listarDeOC | query | query | ocId: v.id("ordenes_compra") |
| facturas_prov.ts | resumenDeOC | query | query | ocId: v.id("ordenes_compra") |
| facturas_prov.ts | registrarPago | mutation | mutation | facturaId: v.id("facturas_prov"), fechaPago: v.string(), medio: v.union( v.literal("TRANSFERENCIA"), v.literal("EFECTIVO"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("TARJETA DE CREDITO"), v.literal("TARJETA DE DEBITO"), v.literal("OTRO") ), importe: v.number(), retIva: v.optional(v.number()), // opcional, si querés quitarlo del schema también retGanancias: v.optional(v.number()), retIIBB: v.optional(v.number()), referencia: v.optional(v.string()), notas: v.optional(v.string()), |
| facturas_prov.ts | anular | mutation | mutation | facturaId: v.id("facturas_prov"), motivo: v.optional(v.string()) |
| facturas_prov.ts | aPagar | query | query | hasta: v.optional(v.string()), proveedorId: v.optional(v.id("proveedores")), |
| facturas_ventas.ts | crear | mutation | mutation | clienteId: v.id("clientes_ventas"), contratoId: v.optional(v.id("contratos_servicios")), numero: v.string(), tipoComprobante: v.union( v.literal("FACTURA_A"), v.literal("FACTURA_B"), v.literal("FACTURA_C") ), fecha: v.string(), hora: v.string(), items: v.array( v.object({ viajeId: v.id("viajes"), descripcion: v.string(), cantidad: v.number(), precioUnitario: v.number(), subtotal: v.number(), asiento: v.number(), pasajeroAlias: v.optional(v.string()), pasajeroNombre: v.optional(v.string()), pasaj |
| facturas_ventas.ts | listarConCliente | query | query |  |
| facturas_ventas.ts | listarConClientePaginado | query | query | paginationOpts: paginationOptsValidator |
| facturas_ventas.ts | obtenerConCliente | query | query | id: v.id("facturas_ventas") |
| facturas_ventas.ts | estadisticas | query | query |  |
| facturas_ventas.ts | estadisticasResumen | query | query |  |
| facturas_ventas.ts | ultimoNumeroPorSucursal | query | query | sucursal: v.string() |
| interacciones.ts | registrarInteraccion | mutation | mutation | clienteId: v.id("clientes"), contratoId: v.optional(v.id("contratos")), tipo: v.string(), // 'llamada' \| 'correo' \| 'reunión' \| 'ticket' resumen: v.string(), proximaAccion: v.optional(v.string()), // ISO (yyyy-mm-dd) opcional |
| interacciones.ts | actualizarInteraccion | mutation | mutation | id: v.id("interacciones"), tipo: v.string(), resumen: v.string(), proximaAccion: v.optional(v.string()), |
| interacciones.ts | interaccionesPorCliente | query | query | clienteId: v.id("clientes") |
| mantenimientos.ts | listar | query | query | q: v.optional(v.string()), limit: v.optional(v.number()), |
| mantenimientos.ts | estadisticas | query | query |  |
| mantenimientos.ts | crear | mutation | mutation | vehiculoId: v.id("vehiculos"), tipo: v.string(), fecha: v.string(), // ISO date costo: v.optional(v.number()), descripcion: v.optional(v.string()), estado: v.union( v.literal("PENDIENTE"), v.literal("EN_CURSO"), v.literal("FINALIZADO") ), |
| mantenimientos.ts | actualizar | mutation | mutation | id: v.id("mantenimientos"), tipo: v.optional(v.string()), fecha: v.optional(v.string()), costo: v.optional(v.number()), descripcion: v.optional(v.string()), estado: v.optional( v.union( v.literal("PENDIENTE"), v.literal("EN_CURSO"), v.literal("FINALIZADO") ) ), |
| mantenimientos.ts | eliminar | mutation | mutation | id: v.id("mantenimientos") |
| mantenimientos.ts | listarConVehiculo | query | query | q: v.optional(v.string()), limit: v.optional(v.number()) |
| marcas.ts | buscar | query | query | q: v.optional(v.string()), limit: v.optional(v.number()), cursor: v.optional(v.id("marcas")), |
| marcas.ts | listar | query | query |  |
| marcas.ts | crear | mutation | mutation | nombre: v.string() |
| marcas.ts | eliminar | mutation | mutation | id: v.id("marcas") |
| marcas_vehiculos.ts | buscar | query | query | q: v.optional(v.string()), limit: v.optional(v.number()), cursor: v.optional(v.id("marcas_vehiculos")), |
| marcas_vehiculos.ts | listar | query | query |  |
| marcas_vehiculos.ts | crear | mutation | mutation | nombre: v.string(), pais: v.optional(v.string()), descripcion: v.optional(v.string()), |
| marcas_vehiculos.ts | actualizar | mutation | mutation | id: v.id("marcas_vehiculos"), nombre: v.optional(v.string()), pais: v.optional(v.string()), descripcion: v.optional(v.string()), |
| marcas_vehiculos.ts | eliminar | mutation | mutation | id: v.id("marcas_vehiculos") |
| modelos.ts | buscar | query | query | q: v.optional(v.string()), marcaId: v.optional(v.id("marcas")), vehiculoId: v.optional(v.id("vehiculos")), limit: v.optional(v.number()), cursor: v.optional(v.id("modelos")), |
| modelos.ts | crear | mutation | mutation | nombre: v.string(), marcaId: v.id("marcas"), vehiculoId: v.id("vehiculos"), |
| modelos.ts | eliminar | mutation | mutation | id: v.id("modelos") |
| movimientos.ts | crearMovimiento | mutation | mutation | depositoId: v.id("depositos"), tipoComprobanteId: v.id("tipos_comprobante"), tipoMovimientoId: v.id("tipos_movimiento"), fecha_registro: v.string(), hora_registro: v.string(), |
| movimientos.ts | agregarDetalle | mutation | mutation | movimientoId: v.id("movimientos_stock"), repuestoDepositoId: v.id("repuestos_por_deposito"), cantidad: v.number(), |
| movimientos.ts | confirmarMovimiento | mutation | mutation | movimientoId: v.id("movimientos_stock") |
| movimientos.ts | transferirEntreDepositos | mutation | mutation | depositoOrigenId: v.id("depositos"), depositoDestinoId: v.id("depositos"), tipoComprobanteId: v.id("tipos_comprobante"), repuestos: v.array( v.object({ repuestoOrigenId: v.id("repuestos_por_deposito"), cantidad: v.number(), }) ), fecha: v.string(), hora: v.string(), |
| movimientos.ts | listarTodos | query | query |  |
| movimientos.ts | listarMovimientosPorDeposito | query | query | depositoId: v.id("depositos") |
| movimientos.ts | listarDetallesDeMovimiento | query | query | movimientoId: v.id("movimientos_stock") |
| movimientos.ts | eliminarMovimiento | mutation | mutation | movimientoId: v.id("movimientos_stock") |
| movimientos.ts | obtenerMovimiento | query | query | movimientoId: v.id("movimientos_stock") |
| movimientos.ts | agregarDetalleMovimiento | mutation | mutation | movimientoId: v.id("movimientos_stock"), repuestoDepositoId: v.id("repuestos_por_deposito"), cantidad: v.number(), |
| movimientos.ts | eliminarDetalleMovimiento | mutation | mutation | detalleId: v.id("detalle_movimiento") |
| movimientos.ts | listarRepuestosEnDeposito | query | query | depositoId: v.id("depositos") |
| movimientos.ts | listarPorDeposito | query | query | depositoId: v.id("depositos") |
| notas.ts | registrar | mutation | mutation | clienteId: v.id("clientes"), contratoId: v.id("contratos"), tipo: v.union(v.literal("credito"), v.literal("debito")), monto: v.float64(), // ✅ CORREGIDO motivo: v.string(), |
| notas.ts | porCliente | query | query | clienteId: v.id("clientes") |
| notasFinancieras.ts | registrar | mutation | mutation | clienteId: v.id("clientes"), contratoId: v.id("contratos"), tipo: v.union(v.literal("credito"), v.literal("debito")), monto: v.number(), motivo: v.string(), |
| notasFinancieras.ts | porCliente | query | query | clienteId: v.id("clientes") |
| notasFinancieras.ts | porContrato | query | query | contratoId: v.id("contratos") |
| ordenesCompra.ts | listar | query | query | estado: v.optional(v.string()), proveedorId: v.optional(v.id("proveedores")), desde: v.optional(v.string()), hasta: v.optional(v.string()), buscar: v.optional(v.string()), |
| ordenesCompra.ts | listarConNombres | query | query | estado: v.optional(v.string()), proveedorId: v.optional(v.id("proveedores")), desde: v.optional(v.string()), hasta: v.optional(v.string()), buscar: v.optional(v.string()), |
| ordenesCompra.ts | obtener | query | query | id: v.id("ordenes_compra") |
| ordenesCompra.ts | obtenerConNombres | query | query | id: v.id("ordenes_compra") |
| ordenesCompra.ts | crear | mutation | mutation | proveedorId: v.id("proveedores"), fechaOrden: v.string(), fechaEsperada: v.optional(v.string()), depositoEntregaId: v.id("depositos"), direccionEntrega: v.optional(v.string()), moneda: v.union(v.literal("BOB"), v.literal("ARS"), v.literal("USD")), tipoCambio: v.optional(v.number()), condicionesPago: v.optional(v.string()), incoterm: v.optional(v.string()), notas: v.optional(v.string()), items: v.array( v.object({ repuestoId: v.id("repuestos"), descripcion: v.string(), unidadMedida: v.string(), c |
| ordenesCompra.ts | cambiarEstado | mutation | mutation | id: v.id("ordenes_compra"), estado: v.union( v.literal("BORRADOR"), v.literal("PENDIENTE_APROBACION"), v.literal("APROBADA"), v.literal("ENVIADA"), v.literal("PARCIALMENTE_RECIBIDA"), v.literal("CERRADA"), v.literal("CANCELADA") ), |
| ordenesCompra.ts | recibir | mutation | mutation | ocId: v.id("ordenes_compra"), items: v.array( v.object({ itemId: v.id("detalle_ordenes_compra"), cantidad: v.number(), remito: v.optional(v.string()), }) ), |
| pagos_comprobantes.ts | listar | query | query |  |
| pagos_comprobantes.ts | listarPorFactura | query | query | facturaId: v.id("comprobantes_prov") |
| pagos_comprobantes.ts | obtener | query | query | id: v.id("pagos_comprobantes") |
| pagos_simulados.ts | listarPendientes | sellerOrCustomerQuery | sellerOrCustomerQuery |  |
| pagos_simulados.ts | confirmar | sellerOrCustomerMutation | sellerOrCustomerMutation | facturaId: v.id("facturas_ventas") |
| portal_cliente.ts | miPerfil | customerQuery | customerQuery |  |
| portal_cliente.ts | crearPerfil | customerMutation | customerMutation | nombre: v.string(), alias: v.optional(v.string()), documento: v.string(), telefono: v.string(), direccion: v.optional(v.string()), |
| portal_cliente.ts | salidasDisponibles | customerQuery | customerQuery |  |
| portal_cliente.ts | misCompras | customerQuery | customerQuery |  |
| portal_cliente.ts | reservarAsiento | customerMutation | customerMutation | viajeId: v.id("viajes"), pasajeros: v.array( v.object({ asiento: v.number(), nombre: v.string(), parentesco: v.string(), documento: v.string(), }) ), |
| proveedores.ts | listar | query | query | soloActivos: v.optional(v.boolean()), buscar: v.optional(v.string()), ordenarPor: v.optional( v.union( v.literal("nombre"), v.literal("contacto_principal"), v.literal("email"), v.literal("reputacion"), v.literal("telefono"), v.literal("direccion"), v.literal("notas"), v.literal("cuit"), v.literal("estado"), // sintético: activo/inactivo v.literal("codigo") ) ), orden: v.optional(v.union(v.literal("asc"), v.literal("desc"))), |
| proveedores.ts | obtener | query | query | id: v.id("proveedores") |
| proveedores.ts | validarId | query | query | id: v.string() |
| proveedores.ts | editar | mutation | mutation | id: v.id("proveedores"), data: v.object({ nombre: v.optional(v.string()), contacto_principal: v.optional(v.string()), telefono: v.optional(v.string()), email: v.optional(v.string()), direccion: v.optional(v.string()), activo: v.optional(v.boolean()), reputacion: v.optional(v.number()), cuit: v.optional(v.string()), notas: v.optional(v.string()), codigo: v.optional(v.string()), }), |
| proveedores.ts | activar | mutation | mutation | id: v.id("proveedores") |
| proveedores.ts | desactivar | mutation | mutation | id: v.id("proveedores") |
| proveedores.ts | crear | mutation | mutation | nombre: v.string(), contacto_principal: v.string(), telefono: v.string(), email: v.string(), direccion: v.string(), activo: v.boolean(), reputacion: v.optional(v.number()), cuit : v.string(), notas: v.optional(v.string()), codigo: v.optional(v.string()), |
| repuestos.ts | crear | mutation | mutation | codigo: v.string(), nombre: v.string(), descripcion: v.optional(v.string()), precioUnitario: v.optional(v.number()), categoria: v.string(), vehiculo: v.string(), marca: v.optional(v.string()), modeloCompatible: v.optional(v.string()), |
| repuestos.ts | listar | query | query |  |
| repuestos.ts | obtener | query | query | id: v.id("repuestos") |
| repuestos.ts | actualizarRepuesto | mutation | mutation | id: v.id("repuestos"), codigo: v.optional(v.string()), nombre: v.optional(v.string()), descripcion: v.optional(v.string()), categoria: v.optional(v.string()), vehiculo: v.optional(v.string()), marca: v.optional(v.string()), modeloCompatible: v.optional(v.string()), precioUnitario: v.optional(v.number()), |
| repuestos.ts | eliminar | mutation | mutation | id: v.id("repuestos") |
| repuestos.ts | asignarADeposito | mutation | mutation | repuestoId: v.id("repuestos"), depositoId: v.id("depositos"), stock_actual: v.number(), stock_minimo: v.optional(v.number()), stock_maximo: v.optional(v.number()), capacidad_maxima: v.optional(v.number()), |
| repuestos.ts | listarPorDeposito | query | query | depositoId: v.id("depositos") |
| repuestos.ts | buscarConStock | query | query | codigo: v.string() |
| repuestos.ts | obtenerPorCodigo | query | query | codigo: v.string() |
| repuestos.ts | actualizarPorCodigo | mutation | mutation | codigo: v.string(), nombre: v.optional(v.string()), descripcion: v.optional(v.string()), categoria: v.optional(v.string()), vehiculo: v.optional(v.string()), marca: v.optional(v.string()), modeloCompatible: v.optional(v.string()), precioUnitario: v.optional(v.number()), imagenUrl: v.optional(v.string()), |
| repuestos_por_deposito.ts | asignar | mutation | mutation | repuestoId: v.id("repuestos"), depositoId: v.id("depositos"), stockInicial: v.number(), |
| repuestos_por_deposito.ts | listarPorDeposito | query | query | depositoId: v.optional(v.id("depositos")) |
| repuestos_por_deposito.ts | ocupadoPorDeposito | query | query | depositoId: v.optional(v.id("depositos")) |
| repuestos_por_deposito.ts | actualizarCantidad | mutation | mutation | id: v.id("repuestos_por_deposito"), stock_actual: v.number(), |
| limpiarVehiculosAntiguos.ts | limpiarVehiculosAntiguos | internalMutation | internalMutation |  |
| migrarVehiculos.ts | migrarVehiculos | internalMutation | internalMutation |  |
| seed.ts | seedViajes | mutation | mutation | precioPasaje: v.number() |
| seed.ts | seedClientesVentas | mutation | mutation | (ver implementacion) |
| tipos_comprobante.ts | listar | query | query |  |
| tipos_comprobante.ts | insertar | mutation | mutation | nombre: v.string(), |
| tipos_movimiento.ts | listar | query | query |  |
| tipos_movimiento.ts | insertar | mutation | mutation | nombre: v.string(), ingreso_egreso: v.union(v.literal("ingreso"), v.literal("egreso")), |
| tipos_vehiculo.ts | listar | query | query | (ver implementacion) |
| tipos_vehiculo.ts | crear | mutation | mutation | nombre: v.string(), |
| traspasos.ts | confirmarTraspaso | mutation | mutation | traspasoId: v.id("traspasos") |
| traspasos.ts | listarTodos | query | query |  |
| traspasos.ts | crearTraspaso | mutation | mutation | origenId: v.id("depositos"), destinoId: v.id("depositos"), usuario: v.string(), detalles: v.array( v.object({ repuestoId: v.id("repuestos"), cantidad: v.number(), }) ), |
| traspasos.ts | listarTraspasos | query | query |  |
| traspasos.ts | listarTraspasosPendientes | query | query |  |
| traspasos.ts | listarPendientesPorDeposito | query | query | depositoId: v.id("depositos") |
| traspasos.ts | listarPorDeposito | query | query | depositoId: v.id("depositos") |
| vehiculos.ts | generarUrlImagen | mutation | mutation |  |
| vehiculos.ts | eliminarImagenTemporal | mutation | mutation | storageId: v.id("_storage") |
| vehiculos.ts | buscar | staffQuery | staffQuery | q: v.optional(v.string()), marcaVehiculoId: v.optional(v.id("marcas_vehiculos")), marcaNombre: v.optional(v.string()), limit: v.optional(v.number()), cursor: v.optional(v.id("vehiculos")), incluirArchivados: v.optional(v.boolean()), |
| vehiculos.ts | listar | query | query |  |
| vehiculos.ts | crear | mutation | mutation | nombre: v.string(), marcaVehiculoId: v.id("marcas_vehiculos"), tipoVehiculoId: v.id("tipos_vehiculo"), // ✅ nuevo campo obligatorio patente: v.optional(v.string()), capacidad: v.optional(v.number()), pisos: v.optional(v.number()), asientosPiso1: v.optional(v.number()), anio: v.optional(v.number()), descripcion: v.optional(v.string()), caracteristicas: v.optional(v.array(v.string())), fotoExteriorStorageId: v.optional(v.id("_storage")), fotoInteriorStorageId: v.optional(v.id("_storage")), estado: |
| vehiculos.ts | actualizar | mutation | mutation | id: v.id("vehiculos"), nombre: v.string(), marcaVehiculoId: v.id("marcas_vehiculos"), tipoVehiculoId: v.optional(v.id("tipos_vehiculo")), patente: v.optional(v.string()), capacidad: v.optional(v.number()), pisos: v.optional(v.number()), asientosPiso1: v.optional(v.number()), anio: v.optional(v.number()), descripcion: v.optional(v.string()), caracteristicas: v.optional(v.array(v.string())), fotoExteriorStorageId: v.optional(v.id("_storage")), fotoInteriorStorageId: v.optional(v.id("_storage")), e |
| vehiculos.ts | eliminar | mutation | mutation | id: v.id("vehiculos") |
| vehiculos.ts | restaurar | mutation | mutation | id: v.id("vehiculos") |
| vehiculos.ts | estadisticas | query | query |  |
| viajes.ts | crear | mutation | mutation | clienteId: v.optional(v.id("clientes_ventas")), choferId: v.id("choferes"), vehiculoId: v.optional(v.id("vehiculos")), // ✅ agregado origen: v.string(), destino: v.string(), precioPasaje: v.optional(v.number()), tarifasServicio: v.optional(v.array(tarifaServicioValidator)), fecha: v.string(), horaSalida: v.string(), |
| viajes.ts | actualizar | mutation | mutation | id: v.id("viajes"), clienteId: v.optional(v.id("clientes_ventas")), choferId: v.optional(v.id("choferes")), vehiculoId: v.optional(v.id("vehiculos")), // ✅ agregado origen: v.optional(v.string()), destino: v.optional(v.string()), precioPasaje: v.optional(v.number()), tarifasServicio: v.optional(v.array(tarifaServicioValidator)), fecha: v.optional(v.string()), horaSalida: v.optional(v.string()), estado: v.optional( v.union( v.literal("PENDIENTE"), v.literal("EN_CURSO"), v.literal("FINALIZADO"), v |
| viajes.ts | listarConNombres | query | query |  |
| viajes.ts | listarConNombresPaginado | query | query | paginationOpts: paginationOptsValidator |
| viajes.ts | obtener | query | query | id: v.id("viajes") |
| viajes.ts | archivar | mutation | mutation | id: v.id("viajes") |
| viajes.ts | restaurar | mutation | mutation | id: v.id("viajes") |
| viajes.ts | historialDeViaje | adminQuery | adminQuery | viajeId: v.id("viajes") |
| viajes.ts | estadisticas | query | query |  |
| viajes.ts | estadisticasResumen | query | query |  |
| viajes.ts | listarConVehiculoYPrecio | query | query | (ver implementacion) |
| viajes.ts | listarConVehiculoYPrecioPaginado | query | query | paginationOpts: paginationOptsValidator |
| viajes.ts | asientosDelViaje | query | query | viajeId: v.id("viajes") |
| viajes.ts | manifiesto | query | query | id: v.id("viajes") |
| viajes.ts | manifiestoInfo | query | query | id: v.id("viajes") |
| viajes.ts | manifiestoPasajerosPaginado | query | query | id: v.id("viajes"), paginationOpts: paginationOptsValidator, |

## Consumidores frontend

| Archivo/pagina | Funcion consumida |
|---|---|
| src/app/admin/configuracion/page.tsx | api.configuracion.obtener |
| src/app/admin/configuracion/page.tsx | api.configuracion.guardar |
| src/app/admin/configuracion/page.tsx | api.configuracion.generarUrlSubidaLogo |
| src/app/admin/page.tsx | api.configuracion.obtener |
| src/app/admin/vendedores/page.tsx | api.admin_auth.listSellerInvites |
| src/app/admin/vendedores/page.tsx | api.admin_auth.listSellers |
| src/app/admin/vendedores/page.tsx | api.admin_auth.listPasswordRecoveryCandidates |
| src/app/admin/vendedores/page.tsx | api.admin_auth.createSellerInvite |
| src/app/admin/vendedores/page.tsx | api.admin_auth.revokeSellerInvite |
| src/app/admin/vendedores/page.tsx | api.admin_auth.terminateSellerContract |
| src/app/admin/vendedores/page.tsx | api.admin_auth.reactivateSeller |
| src/app/admin/vendedores/page.tsx | api.admin_auth.updateSellerPersonalData |
| src/app/admin/vendedores/page.tsx | api.admin_auth.deleteTerminatedSellerContract |
| src/app/admin/vendedores/page.tsx | api.admin_auth.issuePasswordRecoveryCode |
| src/app/catalogos/categorias/page.tsx | api.categorias.buscar |
| src/app/catalogos/categorias/page.tsx | api.categorias.crear |
| src/app/catalogos/categorias/page.tsx | api.categorias.eliminar |
| src/app/catalogos/marcas/page.tsx | api.authz.currentUser |
| src/app/catalogos/marcas/page.tsx | api.marcas.buscar |
| src/app/catalogos/marcas/page.tsx | api.marcas.crear |
| src/app/catalogos/marcas/page.tsx | api.marcas.eliminar |
| src/app/catalogos/modelos/page.tsx | api.authz.currentUser |
| src/app/catalogos/modelos/page.tsx | api.modelos.buscar |
| src/app/catalogos/modelos/page.tsx | api.modelos.crear |
| src/app/catalogos/modelos/page.tsx | api.modelos.eliminar |
| src/app/catalogos/vehiculos/page.tsx | api.authz.currentUser |
| src/app/catalogos/vehiculos/page.tsx | api.tipos_vehiculo.listar |
| src/app/catalogos/vehiculos/page.tsx | api.tipos_vehiculo.crear |
| src/app/choferes/[id]/page.tsx | api.choferes.obtener |
| src/app/choferes/[id]/page.tsx | api.choferes.actualizar |
| src/app/choferes/[id]/page.tsx | api.choferes.eliminar |
| src/app/choferes/nuevo/page.tsx | api.choferes.crear |
| src/app/choferes/page.tsx | api.choferes.listar |
| src/app/choferes/page.tsx | api.choferes.estadisticas |
| src/app/choferes/page.tsx | api.choferes.eliminar |
| src/app/cliente/page.tsx | api.portal_cliente.miPerfil |
| src/app/cliente/page.tsx | api.portal_cliente.salidasDisponibles |
| src/app/cliente/page.tsx | api.portal_cliente.crearPerfil |
| src/app/cliente/page.tsx | api.portal_cliente.reservarAsiento |
| src/app/cliente/reservas/page.tsx | api.portal_cliente.misCompras |
| src/app/cliente/reservas/page.tsx | api.portal_cliente.miPerfil |
| src/app/cliente/reservas/page.tsx | api.configuracion.obtener |
| src/app/clientes/[id]/page.tsx | api.clientes.obtener |
| src/app/clientes/[id]/page.tsx | api.contratos.contratosPorCliente |
| src/app/clientes/[id]/page.tsx | api.clientes.eliminarCliente |
| src/app/clientes/nuevo/page.tsx | api.clientes.crear |
| src/app/clientes/page.tsx | api.clientes.listar |
| src/app/clientes-ventas/[id]/page.tsx | api.clientes_ventas.obtener |
| src/app/clientes-ventas/[id]/page.tsx | api.contratos_servicios.listarConCliente |
| src/app/clientes-ventas/nuevo/page.tsx | api.clientes_ventas.crear |
| src/app/clientes-ventas/page.tsx | api.clientes_ventas.listar |
| src/app/combos/page.tsx | api.combos_pago.listar |
| src/app/combos/page.tsx | api.combos_pago.crear |
| src/app/combos/page.tsx | api.combos_pago.desactivar |
| src/app/contratos-choferes/[id]/page.tsx | api.contratos_choferes.obtener |
| src/app/contratos-choferes/nuevo/page.tsx | api.choferes.listar |
| src/app/contratos-choferes/nuevo/page.tsx | api.contratos_choferes.crearBorrador |
| src/app/contratos-choferes/page.tsx | api.contratos_choferes.listar |
| src/app/contratos-servicios/[id]/page.tsx | api.contratos_servicios.obtener |
| src/app/contratos-servicios/[id]/page.tsx | api.contratos_servicios.actualizar |
| src/app/contratos-servicios/[id]/page.tsx | api.contratos_servicios.eliminar |
| src/app/contratos-servicios/[id]/page.tsx | api.clientes_ventas.listar |
| src/app/contratos-servicios/nuevo/page.tsx | api.contratos_servicios.crear |
| src/app/contratos-servicios/nuevo/page.tsx | api.clientes_ventas.listar |
| src/app/contratos-servicios/page.tsx | api.contratos_servicios.listarConCliente |
| src/app/contratos-servicios/page.tsx | api.contratos_servicios.estadisticas |
| src/app/dashboard/_components/dashboard-content.tsx | api.vehiculos.listar |
| src/app/dashboard/_components/dashboard-content.tsx | api.facturas_ventas.listarConCliente |
| src/app/dashboard/_components/dashboard-content.tsx | api.comprobantes_prov.listar |
| src/app/dashboard/_components/dashboard-content.tsx | api.viajes.listarConNombres |
| src/app/dashboard/_components/dashboard-content.tsx | api.ordenesCompra.listarConNombres |
| src/app/dashboard/_components/dashboard-content.tsx | api.facturas_prov.listar |
| src/app/depositos/[id]/editar/page.tsx | api.depositos.obtener |
| src/app/depositos/[id]/editar/page.tsx | api.depositos.actualizar |
| src/app/depositos/[id]/page.tsx | api.depositos.getDeposito |
| src/app/depositos/[id]/page.tsx | api.depositos.listarStockPorDeposito |
| src/app/depositos/[id]/page.tsx | api.traspasos.listarPorDeposito |
| src/app/depositos/[id]/page.tsx | api.movimientos.listarPorDeposito |
| src/app/depositos/[id]/page.tsx | api.traspasos.confirmarTraspaso |
| src/app/depositos/nuevo/page.tsx | api.depositos.crear |
| src/app/depositos/page.tsx | api.depositos.listar |
| src/app/depositos/page.tsx | api.depositos.eliminar |
| src/app/depositos/page.tsx | api.repuestos_por_deposito.ocupadoPorDeposito |
| src/app/depositos/page.tsx | api.repuestos_por_deposito.listarPorDeposito |
| src/app/facturas/[id]/page.tsx | api.comprobantes_prov.obtener |
| src/app/facturas/[id]/page.tsx | api.pagos_comprobantes.listarPorFactura |
| src/app/facturas/nueva/page.tsx | api.proveedores.listar |
| src/app/facturas/nueva/page.tsx | api.tipos_comprobante.listar |
| src/app/facturas/nueva/page.tsx | api.repuestos.listar |
| src/app/facturas/nueva/page.tsx | api.comprobantes_prov.crear |
| src/app/facturas/nueva/page.tsx | api.comprobantes_prov.proximoNumero |
| src/app/facturas/page.tsx | api.comprobantes_prov.listar |
| src/app/facturas/page.tsx | api.comprobantes_prov.registrarPago |
| src/app/facturas/pagos/nuevo/page.tsx | api.proveedores.listar |
| src/app/facturas/pagos/nuevo/page.tsx | api.comprobantes_prov.listar |
| src/app/facturas/pagos/nuevo/page.tsx | api.combos_pago.listar |
| src/app/facturas/pagos/nuevo/page.tsx | api.comprobantes_prov.registrarPagoMultiple |
| src/app/facturas/pagos/page.tsx | api.pagos_comprobantes.listar |
| src/app/facturas-ventas/[id]/page.tsx | api.facturas_ventas.obtenerConCliente |
| src/app/facturas-ventas/nueva/page.tsx | api.clientes_ventas.listar |
| src/app/facturas-ventas/nueva/page.tsx | api.viajes.listarConVehiculoYPrecioPaginado |
| src/app/facturas-ventas/nueva/page.tsx | api.facturas_ventas.ultimoNumeroPorSucursal |
| src/app/facturas-ventas/nueva/page.tsx | api.viajes.asientosDelViaje |
| src/app/facturas-ventas/nueva/page.tsx | api.facturas_ventas.crear |
| src/app/facturas-ventas/nueva/page.tsx | api.clientes_ventas.crear |
| src/app/facturas-ventas/page.tsx | api.facturas_ventas.listarConClientePaginado |
| src/app/facturas-ventas/page.tsx | api.facturas_ventas.estadisticasResumen |
| src/app/facturas-ventas/page.tsx | api.authz.currentUser |
| src/app/mantenimientos/[id]/editar/page.tsx | api.mantenimientos.listar |
| src/app/mantenimientos/[id]/editar/page.tsx | api.mantenimientos.actualizar |
| src/app/mantenimientos/nuevo/page.tsx | api.mantenimientos.crear |
| src/app/mantenimientos/nuevo/page.tsx | api.vehiculos.listar |
| src/app/mantenimientos/page.tsx | api.mantenimientos.listar |
| src/app/mantenimientos/page.tsx | api.mantenimientos.estadisticas |
| src/app/movimientos/[id]/page.tsx | api.movimientos.obtenerMovimiento |
| src/app/movimientos/[id]/page.tsx | api.movimientos.listarDetallesDeMovimiento |
| src/app/movimientos/[id]/page.tsx | api.movimientos.listarRepuestosEnDeposito |
| src/app/movimientos/[id]/page.tsx | api.movimientos.agregarDetalleMovimiento |
| src/app/movimientos/[id]/page.tsx | api.movimientos.eliminarDetalleMovimiento |
| src/app/movimientos/[id]/page.tsx | api.movimientos.confirmarMovimiento |
| src/app/movimientos/nuevo/page.tsx | api.depositos.listar |
| src/app/movimientos/nuevo/page.tsx | api.tipos_comprobante.listar |
| src/app/movimientos/nuevo/page.tsx | api.tipos_movimiento.listar |
| src/app/movimientos/nuevo/page.tsx | api.movimientos.listarRepuestosEnDeposito |
| src/app/movimientos/nuevo/page.tsx | api.movimientos.crearMovimiento |
| src/app/movimientos/nuevo/page.tsx | api.movimientos.transferirEntreDepositos |
| src/app/movimientos/nuevo/page.tsx | api.movimientos.agregarDetalleMovimiento |
| src/app/movimientos/page.tsx | api.depositos.listar |
| src/app/movimientos/page.tsx | api.tipos_movimiento.listar |
| src/app/movimientos/page.tsx | api.movimientos.listarTodos |
| src/app/movimientos/pendientes/page.tsx | api.movimientos.listarTodos |
| src/app/movimientos/pendientes/page.tsx | api.movimientos.confirmarMovimiento |
| src/app/ordenes-compra/[id]/page.tsx | api.ordenesCompra.obtenerConNombres |
| src/app/ordenes-compra/nueva/page.tsx | api.ordenesCompra.crear |
| src/app/ordenes-compra/nueva/page.tsx | api.proveedores.listar |
| src/app/ordenes-compra/nueva/page.tsx | api.depositos.listar |
| src/app/ordenes-compra/nueva/page.tsx | api.repuestos.listar |
| src/app/ordenes-compra/page.tsx | api.ordenesCompra.listarConNombres |
| src/app/ordenes-compra/page.tsx | api.ordenesCompra.cambiarEstado |
| src/app/pagos/[id]/page.tsx | api.pagos_comprobantes.obtener |
| src/app/pagos/nuevo/page.tsx | api.proveedores.listar |
| src/app/pagos/nuevo/page.tsx | api.comprobantes_prov.listar |
| src/app/pagos/nuevo/page.tsx | api.combos_pago.listar |
| src/app/pagos/nuevo/page.tsx | api.comprobantes_prov.registrarPagoMultiple |
| src/app/pagos/page.tsx | api.pagos_comprobantes.listar |
| src/app/pagos-qr/page.tsx | api.pagos_simulados.listarPendientes |
| src/app/pagos-qr/page.tsx | api.pagos_simulados.confirmar |
| src/app/proveedores/[id]/editar/page.tsx | api.proveedores.obtener |
| src/app/proveedores/[id]/editar/page.tsx | api.proveedores.editar |
| src/app/proveedores/[id]/page.tsx | api.proveedores.obtener |
| src/app/proveedores/[id]/page.tsx | api.proveedores.activar |
| src/app/proveedores/[id]/page.tsx | api.proveedores.desactivar |
| src/app/proveedores/nuevo/page.tsx | api.proveedores.crear |
| src/app/proveedores/page.tsx | api.proveedores.listar |
| src/app/proveedores/page.tsx | api.proveedores.activar |
| src/app/proveedores/page.tsx | api.proveedores.desactivar |
| src/app/repuestos/[codigo]/editar/page.tsx | api.repuestos.obtenerPorCodigo |
| src/app/repuestos/[codigo]/editar/page.tsx | api.repuestos.actualizarPorCodigo |
| src/app/repuestos/asignar/page.tsx | api.depositos.listar |
| src/app/repuestos/asignar/page.tsx | api.repuestos.listar |
| src/app/repuestos/asignar/page.tsx | api.repuestos_por_deposito.asignar |
| src/app/repuestos/nuevo/page.tsx | api.repuestos.crear |
| src/app/repuestos/page.tsx | api.repuestos.listar |
| src/app/repuestos/page.tsx | api.repuestos.eliminar |
| src/app/traspasos/nuevo/page.tsx | api.depositos.listar |
| src/app/traspasos/nuevo/page.tsx | api.repuestos.listar |
| src/app/traspasos/nuevo/page.tsx | api.traspasos.crearTraspaso |
| src/app/traspasos/page.tsx | api.traspasos.listarTraspasos |
| src/app/traspasos/page.tsx | api.traspasos.confirmarTraspaso |
| src/app/traspasos/page.tsx | api.depositos.listar |
| src/app/vehiculos/[id]/editar/page.tsx | api.vehiculos.listar |
| src/app/vehiculos/[id]/editar/page.tsx | api.marcas_vehiculos.listar |
| src/app/vehiculos/[id]/editar/page.tsx | api.tipos_vehiculo.listar |
| src/app/vehiculos/[id]/editar/page.tsx | api.vehiculos.actualizar |
| src/app/vehiculos/[id]/editar/page.tsx | api.vehiculos.generarUrlImagen |
| src/app/vehiculos/[id]/editar/page.tsx | api.vehiculos.eliminarImagenTemporal |
| src/app/vehiculos/[id]/page.tsx | api.vehiculos.listar |
| src/app/vehiculos/[id]/page.tsx | api.marcas_vehiculos.listar |
| src/app/vehiculos/[id]/page.tsx | api.tipos_vehiculo.listar |
| src/app/vehiculos/nuevo/page.tsx | api.vehiculos.crear |
| src/app/vehiculos/nuevo/page.tsx | api.vehiculos.generarUrlImagen |
| src/app/vehiculos/nuevo/page.tsx | api.vehiculos.eliminarImagenTemporal |
| src/app/vehiculos/nuevo/page.tsx | api.marcas_vehiculos.crear |
| src/app/vehiculos/nuevo/page.tsx | api.tipos_vehiculo.crear |
| src/app/vehiculos/nuevo/page.tsx | api.marcas_vehiculos.listar |
| src/app/vehiculos/nuevo/page.tsx | api.tipos_vehiculo.listar |
| src/app/vehiculos/page.tsx | api.vehiculos.buscar |
| src/app/vehiculos/page.tsx | api.vehiculos.eliminar |
| src/app/vehiculos/page.tsx | api.vehiculos.restaurar |
| src/app/vehiculos/page.tsx | api.vehiculos.estadisticas |
| src/app/vendedor/page.tsx | api.authz.currentUser |
| src/app/vendedor/page.tsx | api.authz.generateProfileImageUploadUrl |
| src/app/vendedor/page.tsx | api.authz.updateProfileImage |
| src/app/ventas/page.tsx | api.facturas_ventas.listarConClientePaginado |
| src/app/ventas/page.tsx | api.facturas_ventas.estadisticasResumen |
| src/app/viajes/[id]/manifiesto/page.tsx | api.viajes.manifiestoInfo |
| src/app/viajes/[id]/manifiesto/page.tsx | api.viajes.manifiestoPasajerosPaginado |
| src/app/viajes/[id]/manifiesto/page.tsx | api.configuracion.obtener |
| src/app/viajes/[id]/page.tsx | api.viajes.obtener |
| src/app/viajes/[id]/page.tsx | api.viajes.actualizar |
| src/app/viajes/[id]/page.tsx | api.viajes.archivar |
| src/app/viajes/[id]/page.tsx | api.viajes.historialDeViaje |
| src/app/viajes/[id]/page.tsx | api.choferes.listar |
| src/app/viajes/[id]/page.tsx | api.vehiculos.listar |
| src/app/viajes/nuevo/page.tsx | api.viajes.crear |
| src/app/viajes/nuevo/page.tsx | api.choferes.listar |
| src/app/viajes/nuevo/page.tsx | api.vehiculos.listar |
| src/app/viajes/page.tsx | api.viajes.listarConNombresPaginado |
| src/app/viajes/page.tsx | api.viajes.estadisticasResumen |
| src/app/viajes/page.tsx | api.authz.currentUser |
| src/app/viajes/page.tsx | api.viajes.actualizar |
| src/app/viajes/page.tsx | api.viajes.archivar |
| src/app/viajes/page.tsx | api.viajes.restaurar |
| src/components/app-shell.tsx | api.authz.currentUser |
| src/components/app-shell.tsx | api.configuracion.obtener |
| src/components/DownloadFacturaPdfButton.tsx | api.configuracion.obtener |
| src/components/DownloadOcPdfButton.tsx | api.ordenesCompra.obtenerConNombres |
| src/components/DownloadOcPdfButton.tsx | api.configuracion.obtener |
| src/components/login-form.tsx | api.authz.currentUser |
| src/components/login-form.tsx | api.configuracion.obtenerMarcaPublica |
| src/components/login-form.tsx | api.authz.adminSetupStatus |
| src/components/selectores/SelectCategoria.tsx | api.categorias.buscar |
| src/components/selectores/SelectCategoria.tsx | api.categorias.crear |
| src/components/selectores/SelectMarca.tsx | api.marcas.buscar |
| src/components/selectores/SelectMarca.tsx | api.marcas.crear |
| src/components/selectores/SelectMarcaVehiculo.tsx | api.marcas_vehiculos.buscar |
| src/components/selectores/SelectModelo.tsx | api.modelos.buscar |
| src/components/selectores/SelectModelo.tsx | api.modelos.crear |
| src/components/selectores/SelectVehiculo.tsx | api.vehiculos.buscar |
| src/components/sidebar.tsx | api.configuracion.obtener |

## Relaciones entre tablas (v.id)

```mermaid
erDiagram
  users { }
  seller_invitations { }
  auditoria { }
  configuracion_empresa { }
  categorias { }
  marcas { }
  modelos { }
  repuestos { }
  depositos { }
  repuestos_por_deposito { }
  tipos_movimiento { }
  tipos_comprobante { }
  movimientos_stock { }
  detalle_movimiento { }
  traspasos { }
  detalle_traspaso { }
  proveedores { }
  ordenes_compra { }
  detalle_ordenes_compra { }
  facturas_prov { }
  pagos_prov { }
  comprobantes_prov { }
  detalle_comprobantes_prov { }
  clientes { }
  contratos { }
  interacciones { }
  contratos_adjuntos { }
  contratos_historial { }
  notas_financieras { }
  contratos_servicios { }
  facturas_ventas { }
  choferes { }
  viajes { }
  mantenimientos { }
  marcas_vehiculos { }
  combos_pago { }
  seller_invitations }o--|| users : "createdBy"
  marcas }o--|| marcas_vehiculos : "marcaVehiculoId"
  marcas }o--|| tipos_vehiculo : "tipoVehiculoId"
  modelos }o--|| marcas : "marcaId"
  modelos }o--|| vehiculos : "vehiculoId"
  repuestos_por_deposito }o--|| repuestos : "repuestoId"
  repuestos_por_deposito }o--|| depositos : "depositoId"
  movimientos_stock }o--|| depositos : "depositoId"
  movimientos_stock }o--|| tipos_comprobante : "tipoComprobanteId"
  movimientos_stock }o--|| tipos_movimiento : "tipoMovimientoId"
  detalle_movimiento }o--|| movimientos_stock : "movimientoId"
  detalle_movimiento }o--|| repuestos_por_deposito : "repuestoDepositoId"
  traspasos }o--|| depositos : "origenId"
  traspasos }o--|| depositos : "destinoId"
  detalle_traspaso }o--|| traspasos : "traspasoId"
  detalle_traspaso }o--|| repuestos : "repuestoId"
  ordenes_compra }o--|| proveedores : "proveedorId"
  ordenes_compra }o--|| depositos : "depositoEntregaId"
  facturas_prov }o--|| proveedores : "proveedorId"
  facturas_prov }o--|| facturas_prov : "facturaId"
  pagos_prov }o--|| facturas_prov : "facturaId"
  comprobantes_prov }o--|| proveedores : "proveedorId"
  comprobantes_prov }o--|| tipos_comprobante : "tipoComprobanteId"
  contratos }o--|| clientes : "clienteId"
  interacciones }o--|| clientes : "clienteId"
  contratos_adjuntos }o--|| contratos : "contratoId"
  contratos_adjuntos }o--|| _storage : "archivoId"
  contratos_historial }o--|| contratos : "contratoId"
  contratos_historial }o--|| _storage : "archivoId"
  notas_financieras }o--|| clientes : "clienteId"
  notas_financieras }o--|| contratos : "contratoId"
  contratos_servicios }o--|| clientes_ventas : "clienteId"
  facturas_ventas }o--|| clientes_ventas : "clienteId"
  facturas_ventas }o--|| viajes : "viajeId"
  viajes }o--|| choferes : "choferId"
  viajes }o--|| viajes : "viajeId"
  viajes }o--|| users : "registradoPor"
  viajes }o--|| choferes : "choferId"
  viajes }o--|| clientes_ventas : "pasajeroId"
  viajes }o--|| facturas_ventas : "facturaId"
  viajes }o--|| viajes : "viajeId"
  viajes }o--|| facturas_ventas : "facturaId"
  viajes }o--|| clientes_ventas : "clienteId"
  mantenimientos }o--|| vehiculos : "vehiculoId"
  combos_pago }o--|| tipos_vehiculo : "tipoVehiculoId"
```
