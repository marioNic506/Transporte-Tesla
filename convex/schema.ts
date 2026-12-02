// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

export default defineSchema({
  ...authTables,
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    profileImageStorageId: v.optional(v.id("_storage")),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    documentNumber: v.optional(v.string()),
    address: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    role: v.optional(
      v.union(v.literal("admin"), v.literal("vendedor"), v.literal("cliente"))
    ),
    canalRegistro: v.optional(
      v.union(
        v.literal("pagina"),
        v.literal("vendedor"),
        v.literal("administracion")
      )
    ),
    sellerInviteCode: v.optional(v.string()),
    sellerLocation: v.optional(v.string()),
    sellerStatus: v.optional(v.union(v.literal("active"), v.literal("terminated"))),
    sellerContractDeletedAt: v.optional(v.number()),
    sellerTerminatedAt: v.optional(v.number()),
    sellerTerminatedBy: v.optional(v.id("users")),
    sellerReactivatedAt: v.optional(v.number()),
    sellerReactivatedBy: v.optional(v.id("users")),
  })
    .index("email", ["email"])
    .index("by_role", ["role"]),

  seller_invitations: defineTable({
    codeHash: v.string(),
    createdBy: v.id("users"),
    createdAt: v.number(),
    usedBy: v.optional(v.id("users")),
    usedAt: v.optional(v.number()),
    revokedAt: v.optional(v.number()),
  }).index("by_code_hash", ["codeHash"]),

  auditoria: defineTable({
    usuarioId: v.optional(v.id("users")),
    accion: v.string(),
    entidad: v.string(),
    entidadId: v.optional(v.string()),
    detalles: v.optional(v.string()),
    creadoEn: v.number(),
  })
    .index("by_usuario", ["usuarioId"])
    .index("by_entidad", ["entidad", "entidadId"])
    .index("by_creadoEn", ["creadoEn"]),

  configuracion_empresa: defineTable({
    nombreComercial: v.optional(v.string()),
    logoStorageId: v.optional(v.id("_storage")),
    colorMarca: v.optional(v.string()),
    whatsapp: v.optional(v.string()),
    direccion: v.optional(v.string()),
    moneda: v.optional(v.string()),
    textoPie: v.optional(v.string()),
    politicaCancelacion: v.optional(v.string()),
    ciudadBase: v.optional(v.string()),
    ocultarTallerYCompras: v.optional(v.boolean()),
  }),

  // ======= MAESTRAS =======
  categorias: defineTable({
    nombre: v.string(),
    slug: v.string(),
    creadoEn: v.number(),
    actualizadoEn: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_nombre", ["nombre"]),

  marcas: defineTable({
    nombre: v.string(),
    slug: v.string(),
    creadoEn: v.number(),
    actualizadoEn: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_nombre", ["nombre"]),

vehiculos: defineTable({
  nombre: v.string(),
  marcaVehiculoId: v.id("marcas_vehiculos"),
  tipoVehiculoId: v.id("tipos_vehiculo"),

  patente: v.optional(v.string()),
  capacidad: v.optional(v.number()),
  pisos: v.optional(v.number()),
  asientosPiso1: v.optional(v.number()),
  anio: v.optional(v.number()),
  descripcion: v.optional(v.string()),
  caracteristicas: v.optional(v.array(v.string())),
  fotoExteriorStorageId: v.optional(v.id("_storage")),
  fotoInteriorStorageId: v.optional(v.id("_storage")),
  archivadoEn: v.optional(v.number()),
  estado: v.union(
    v.literal("OPERATIVO"),
    v.literal("MANTENIMIENTO"),
    v.literal("FUERA_SERVICIO")
  ),
  creadoEn: v.number(),
  actualizadoEn: v.number(),

  // ⚠️ Campos temporales para permitir deploy
 
})
.index("byTipoVehiculo", ["tipoVehiculoId"]),

  modelos: defineTable({
    nombre: v.string(), // p.ej. "2016 2.8 TDI 4x4"
    marcaId: v.id("marcas"),
    vehiculoId: v.id("vehiculos"),
    slug: v.string(),
    claveUnica: v.string(), // `${marcaId}:${vehiculoId}:${slug}`
    creadoEn: v.number(),
    actualizadoEn: v.number(),
  })
    .index("by_vehiculo", ["vehiculoId"])
    .index("by_clave", ["claveUnica"]),

  // ======= REPUESTOS =======
  // Campos de texto (compat) + referencias por ID
  repuestos: defineTable({
    codigo: v.string(),
    nombre: v.string(),
    descripcion: v.optional(v.string()),
    categoria: v.string(),
    vehiculo: v.string(),
    marca: v.optional(v.string()),
    modeloCompatible: v.optional(v.string()),
    precioUnitario: v.optional(v.number()),

    categoriaId: v.optional(v.id("categorias")),
    marcaId: v.optional(v.id("marcas")),
    vehiculoId: v.optional(v.id("vehiculos")),
    modeloId: v.optional(v.id("modelos")),

    categoriaNombre: v.optional(v.string()),
    marcaNombre: v.optional(v.string()),
    vehiculoNombre: v.optional(v.string()),
    modeloNombre: v.optional(v.string()),

    creadoEn: v.optional(v.number()),
    actualizadoEn: v.optional(v.number()),
  })
    .index("byCodigo", ["codigo"])
    .index("byNombre", ["nombre"])
    .index("byMarca", ["marca"])
    .index("byCategoria", ["categoria"])
    .index("byVehiculo", ["vehiculo"])
    .index("byVehiculoId", ["vehiculoId"]),

  // ======= DEPÓSITOS =======
  depositos: defineTable({
    nombre: v.string(),
    provincia: v.string(),
    ciudad: v.string(),
    calle: v.string(),
    codigoPostal: v.string(),
    capacidad_total: v.optional(v.number()),
  })
    .index("byNombre", ["nombre"])
    .index("byProvincia", ["provincia"])
    .index("byCiudad", ["ciudad"])
    .index("byCalle", ["calle"])
    .index("byCodigoPostal", ["codigoPostal"]),

  repuestos_por_deposito: defineTable({
    repuestoId: v.id("repuestos"),
    depositoId: v.id("depositos"),
    stock_actual: v.number(),
    stock_minimo: v.optional(v.number()),
    stock_maximo: v.optional(v.number()),
    capacidad_maxima: v.optional(v.number()),
  })
    .index("byDeposito", ["depositoId"])
    .index("byRepuesto", ["repuestoId"]),

  tipos_movimiento: defineTable({
    nombre: v.string(),
    ingreso_egreso: v.union(v.literal("ingreso"), v.literal("egreso")),
  }),

  tipos_comprobante: defineTable({
    nombre: v.string(),
  }),

  movimientos_stock: defineTable({
    depositoId: v.id("depositos"),
    tipoComprobanteId: v.id("tipos_comprobante"),
    tipoMovimientoId: v.id("tipos_movimiento"),
    fecha_registro: v.string(),
    hora_registro: v.string(),
    confirmado: v.boolean(),
  }).index("byDeposito", ["depositoId"]),

  detalle_movimiento: defineTable({
    movimientoId: v.id("movimientos_stock"),
    repuestoDepositoId: v.id("repuestos_por_deposito"),
    cantidad: v.number(),
    stock_previo: v.optional(v.number()),
    stock_resultante: v.optional(v.number()),
  }).index("byMovimiento", ["movimientoId"]),

  traspasos: defineTable({
    origenId: v.id("depositos"),
    destinoId: v.id("depositos"),
    fecha: v.string(),
    estado: v.string(),
    usuario: v.optional(v.string()),
  }).index("byEstado", ["estado"]),

  detalle_traspaso: defineTable({
    traspasoId: v.id("traspasos"),
    repuestoId: v.id("repuestos"),
    cantidad: v.number(),
  }).index("byTraspaso", ["traspasoId"]),

  // ======= PROVEEDORES / COMPRAS =======
  proveedores: defineTable({
    nombre: v.string(),
    contacto_principal: v.string(),
    telefono: v.string(),
    email: v.string(),
    cuit: v.string(),
    direccion: v.string(),
    activo: v.boolean(),
    reputacion: v.optional(v.number()),
    notas: v.optional(v.string()),
    codigo: v.optional(v.string()),
  }),

  ordenes_compra: defineTable({
    numeroOrden: v.string(),
    proveedorId: v.id("proveedores"),
    fechaOrden: v.string(),
    fechaEsperada: v.optional(v.string()),
    depositoEntregaId: v.id("depositos"),
    direccionEntrega: v.optional(v.string()),
    moneda: v.union(v.literal("BOB"), v.literal("ARS"), v.literal("USD")),
    tipoCambio: v.optional(v.number()),
    condicionesPago: v.optional(v.string()),
    incoterm: v.optional(v.string()),
    estado: v.union(
      v.literal("BORRADOR"),
      v.literal("PENDIENTE_APROBACION"),
      v.literal("APROBADA"),
      v.literal("ENVIADA"),
      v.literal("PARCIALMENTE_RECIBIDA"),
      v.literal("CERRADA"),
      v.literal("CANCELADA")
    ),
    subtotal: v.number(),
    totalDescuento: v.number(),
    
    totalGeneral: v.number(),

    notas: v.optional(v.string()),
    adjuntos: v.optional(v.array(v.object({ name: v.string(), url: v.string() }))),
    creadoEn: v.number(),
    actualizadoEn: v.number(),
  })
    .index("porNumero", ["numeroOrden"])
    .index("porProveedor", ["proveedorId"])
    .index("porFecha", ["fechaOrden"]),

  detalle_ordenes_compra: defineTable({
    ocId: v.id("ordenes_compra"),
    repuestoId: v.id("repuestos"),
    descripcion: v.string(),
    unidadMedida: v.string(),
    cantidadPedida: v.number(),
    cantidadRecibida: v.number(),
    cantidadCancelada: v.number(),
    precioUnitario: v.number(),
    descuentoPorc: v.optional(v.number()),
    
    totalLinea: v.number(),
    fechaNecesidad: v.optional(v.string()),
    depositoId: v.id("depositos"),
    centroCosto: v.optional(v.string()),
    estadoLinea: v.union(
      v.literal("ABIERTA"),
      v.literal("CERRADA"),
      v.literal("CANCELADA")
    ),
  }).index("por_oc", ["ocId"]),

  facturas_prov: defineTable({
  ocId: v.optional(v.id("ordenes_compra")),
  proveedorId: v.id("proveedores"),
  proveedorNombre: v.string(),
  numeroProveedor: v.string(),
  puntoVenta: v.optional(v.number()),
  tipo: v.optional(v.string()),
  fechaEmision: v.string(),
  fechaVencimiento: v.optional(v.string()),
  moneda: v.union(v.literal("BOB"), v.literal("ARS"), v.literal("USD")),
  tipoCambio: v.optional(v.number()),
  neto: v.number(),
  total: v.number(),
  saldo: v.number(),
  estado: v.union(
    v.literal("PENDIENTE"),
    v.literal("PARCIAL"),
    v.literal("PAGADA"),
    v.literal("ANULADA")
  ),
  cae: v.optional(v.string()),
  caeVto: v.optional(v.string()),
  notas: v.optional(v.string()),
  creadoEn: v.number(),
  actualizadoEn: v.number(),
})
  .index("byProveedor", ["proveedorId"])
  .index("byFechaEmision", ["fechaEmision"])
  .index("byEstado", ["estado"])
  .index("byNumeroProveedor", ["numeroProveedor"]),

facturas_prov_items: defineTable({
  facturaId: v.id("facturas_prov"),
  ocItemId: v.optional(v.id("detalle_ordenes_compra")),
  repuestoId: v.optional(v.id("repuestos")),
  descripcion: v.string(),
  cantidad: v.number(),
  precioUnitario: v.number(),
  descuentoPorc: v.optional(v.number()),
  subtotal: v.number(),
  totalLinea: v.number(),
}).index("byFactura", ["facturaId"]),

  pagos_prov: defineTable({
    facturaId: v.id("facturas_prov"),
    fechaPago: v.string(),
    medio: v.union(
      v.literal("TRANSFERENCIA"),
      v.literal("EFECTIVO"),
      v.literal("CHEQUE"),
      v.literal("TARJETA"),
      v.literal("OTRO")
    ),
    importe: v.number(),
    retIva: v.optional(v.number()),
    retGanancias: v.optional(v.number()),
    retIIBB: v.optional(v.number()),
    referencia: v.optional(v.string()),
    notas: v.optional(v.string()),
    creadoEn: v.number(),
  }).index("byFactura", ["facturaId"]),

  // ======= COMPROBANTES DE PROVEEDOR (rama "facturas") =======
  comprobantes_prov: defineTable({
    proveedorId: v.id("proveedores"),
    proveedorCuit: v.string(), // nuevo campo
    tipoComprobanteId: v.id("tipos_comprobante"),
    letra: v.string(),
    sucursal: v.string(),
    numero: v.string(),
    fecha: v.string(),
    hora: v.string(),
    total: v.number(),
    saldo: v.number(),
    estado: v.union(
      v.literal("PENDIENTE"),
      v.literal("PARCIAL"),
      v.literal("PAGADO"),
      v.literal("ANULADO")
    ),
    creadoEn: v.number(),
    actualizadoEn: v.number(),
  })
    .index("byProveedor", ["proveedorId"])
    .index("byNumero", ["sucursal", "numero"]),

  detalle_comprobantes_prov: defineTable({
    comprobanteId: v.id("comprobantes_prov"),
    repuestoId: v.id("repuestos"),
    cantidad: v.number(),
    precioUnitario: v.number(),
    subtotal: v.number(),
  }).index("byComprobante", ["comprobanteId"]),

pagos_comprobantes: defineTable({
  proveedorId: v.id("proveedores"), // 🔹 nuevo, útil para agrupar pagos
  facturasIds: v.array(v.id("comprobantes_prov")), // 🔹 reemplaza comprobanteId
  fechaPago: v.string(), // ISO string
  medio: v.union(
    v.literal("TRANSFERENCIA"),
    v.literal("EFECTIVO"),
    v.literal("CHEQUE"),
    v.literal("TARJETA"),
    v.literal("OTRO")
  ),
  importe: v.number(),
  referencia: v.optional(v.string()), // opcional
  notas: v.optional(v.string()),
  creadoEn: v.number(),
})
  .index("byProveedor", ["proveedorId"])
  .index("byFecha", ["fechaPago"]),


  // ======= CRM (rama mainv2) =======
  clientes: defineTable({
    nombre: v.string(),
    correo: v.string(),
    telefono: v.optional(v.string()),
    empresa: v.optional(v.string()),
    notas: v.optional(v.string()),
    creadoPor: v.optional(v.string()),
    creadoEn: v.number(),
  })
    .index("por_correo", ["correo"])
    .index("por_nombre", ["nombre"]),

  contratos: defineTable({
    clienteId: v.id("clientes"),
    titulo: v.string(),
    fechaInicio: v.string(),
    fechaFin: v.optional(v.string()),
    monto: v.number(),
    estado: v.string(),
    notas: v.optional(v.string()),
    creadoEn: v.number(),
    // compat: metadatos de archivo opcionales
    archivoId: v.optional(v.id("_storage")),
    archivoNombre: v.optional(v.string()),
    archivoTipo: v.optional(v.string()),
    archivoTamanio: v.optional(v.number()),
  })
    .index("por_cliente", ["clienteId"])
    .index("por_estado", ["estado"]),

  interacciones: defineTable({
    clienteId: v.id("clientes"),
    contratoId: v.optional(v.id("contratos")),
    tipo: v.string(),
    resumen: v.string(),
    proximaAccion: v.optional(v.string()),
    creadoEn: v.number(),
  })
    .index("por_cliente", ["clienteId"])
    .index("por_contrato", ["contratoId"])
    .index("por_proximaAccion", ["proximaAccion"]),

  contratos_adjuntos: defineTable({
    contratoId: v.id("contratos"),
    archivoId: v.id("_storage"),
    nombre: v.optional(v.string()),
    tipo: v.optional(v.string()),
    tamanio: v.optional(v.number()),
    subidoEn: v.number(),
  }).index("por_contrato", ["contratoId"]),

  contratos_historial: defineTable({
    contratoId: v.id("contratos"),
    cambiadoEn: v.number(),
    estadoAnterior: v.optional(v.string()),
    montoAnterior: v.optional(v.number()),
    fechaInicioAnterior: v.optional(v.string()),
    fechaFinAnterior: v.optional(v.string()),
    notasAnteriores: v.optional(v.string()),
    // 'actualizar' | 'agregar_adjunto' | 'agregar_adjuntos' | 'eliminar_adjunto'
    tipoCambio: v.optional(v.string()),
    adjuntosAnteriores: v.optional(
      v.array(
        v.object({
          archivoId: v.id("_storage"),
          nombre: v.optional(v.string()),
          tipo: v.optional(v.string()),
          tamanio: v.optional(v.number()),
        })
      )
    ),
  }).index("por_contrato", ["contratoId"]),

  notas_financieras: defineTable({
    clienteId: v.id("clientes"),
    contratoId: v.id("contratos"),
    tipo: v.union(v.literal("credito"), v.literal("debito")), // crédito = a favor del cliente
    monto: v.number(),
    motivo: v.string(), // texto libre
    generadoEn: v.number(), // timestamp
  })
    .index("por_cliente", ["clienteId"])
    .index("por_contrato", ["contratoId"]),


// ======= VENTAS (basado en distancias) =======
// ======= CLIENTES DE VENTAS =======
clientes_ventas: defineTable({
  userId: v.optional(v.id("users")),
  razonSocial: v.string(),         // Nombre fiscal oficial
  alias: v.optional(v.string()),   // Alias o nombre comercial (ej: "Minera Los Andes")
  cuit: v.string(),                // Documento CI/NIT almacenado por compatibilidad
  direccion: v.string(),
  provincia: v.optional(v.string()),
  ciudad: v.optional(v.string()),
  codigoPostal: v.optional(v.string()),
  telefono: v.optional(v.string()),
  email: v.optional(v.string()),
  estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")),
  notas: v.optional(v.string()),
  creadoPor: v.optional(v.string()),  // ID o nombre del usuario que lo creó
  canalRegistro: v.optional(
    v.union(
      v.literal("pagina"),
      v.literal("vendedor"),
      v.literal("administracion")
    )
  ),
  creadoEn: v.number(),
  actualizadoEn: v.number(),
})
  .index("by_user", ["userId"])
  .index("by_cuit", ["cuit"])
  .index("by_razonSocial", ["razonSocial"])
  .index("by_estado", ["estado"]),


contratos_servicios: defineTable({
  clienteId: v.id("clientes_ventas"),
  clienteRazonSocial: v.optional(v.string()), // 🔹 duplicado del cliente
  clienteCuit: v.optional(v.string()),        // Documento CI/NIT por compatibilidad
  tipo: v.string(),
  tarifaBase: v.number(),
  fechaInicio: v.string(),
  fechaFin: v.optional(v.string()),
  estado: v.string(), // VIGENTE | FINALIZADO | PENDIENTE
  notas: v.optional(v.string()),
  creadoEn: v.number(),
  actualizadoEn: v.number(),
}).index("byCliente", ["clienteId"]),



facturas_ventas: defineTable({
  clienteId: v.id("clientes_ventas"),
  vendedorId: v.optional(v.id("users")),
  contratoId: v.optional(v.id("contratos_servicios")),
  numero: v.string(),
  tipoComprobante: v.union(v.literal("FACTURA_A"), v.literal("FACTURA_B"), v.literal("FACTURA_C")),
  fecha: v.string(),
  hora: v.string(), 
  items: v.array(
    v.object({
      viajeId: v.id("viajes"),
      descripcion: v.string(),   // Ej.: "Potosí → Uyuni"
      cantidad: v.number(),      // normalmente 1 viaje
      precioUnitario: v.number(),
      subtotal: v.number(),
      asiento: v.optional(v.number()),
      pasajeroAlias: v.optional(v.string()),
      pasajeroNombre: v.optional(v.string()),
      pasajeroParentesco: v.optional(v.string()),
      pasajeroDocumento: v.optional(v.string()),
      pasajeroTelefono: v.optional(v.string()),
      pasajeroDireccion: v.optional(v.string()),
      pasajeroEmail: v.optional(v.string()),
      pasajeroProvincia: v.optional(v.string()),
      pasajeroCiudad: v.optional(v.string()),
      pasajeroCodigoPostal: v.optional(v.string()),
    })
  ),
  subtotal: v.number(),
  iva: v.number(),
  total: v.number(),
  estado: v.union(
    v.literal("EMITIDA"),
    v.literal("PAGADA"),
    v.literal("PAGADA_SIMULADA"),
    v.literal("VENCIDA"),
    v.literal("PENDIENTE")
  ),
  pagoSimuladoEn: v.optional(v.number()),
  creadoEn: v.number(),
  actualizadoEn: v.number(),
})
  .index("by_cliente", ["clienteId"])
  .index("by_cliente_estado", ["clienteId", "estado"])
  .index("by_vendedor_estado", ["vendedorId", "estado"])
  .index("by_fecha", ["fecha"])
  .index("by_estado", ["estado"]),



choferes: defineTable({
  nombre: v.string(),        // solo el nombre propio
  apellido: v.string(),      // solo el apellido
  dni: v.string(),
  telefono: v.optional(v.string()),
  licencia: v.string(),
  estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")),
  creadoEn: v.number(),
})
  .index("byEstado", ["estado"])
  .index("byNombre", ["nombre"])
  .index("byApellido", ["apellido"])
  .index("byDni", ["dni"]),

contratos_choferes: defineTable({
  choferId: v.id("choferes"),
  numeroContrato: v.string(),
  cargo: v.string(),
  fechaInicio: v.string(),
  fechaFin: v.string(),
  remuneracionBs: v.optional(v.number()),
  jornada: v.string(),
  estado: v.string(),
  notas: v.string(),
  creadoEn: v.number(),
})
  .index("byChofer", ["choferId"])
  .index("byNumero", ["numeroContrato"]),


viajes: defineTable({
  clienteId: v.optional(v.id("clientes_ventas")),
  choferId: v.id("choferes"),
  vehiculoId: v.optional(v.id("vehiculos")),
  origen: v.string(),
  destino: v.string(),
  // Legacy distance is retained on existing records but is no longer used.
  distanciaKm: v.optional(v.number()),
  precioPasaje: v.optional(v.number()),
  tarifasServicio: v.optional(
    v.array(
      v.object({
        nombre: v.string(),
        asientoDesde: v.number(),
        asientoHasta: v.number(),
        precio: v.number(),
      })
    )
  ),
  fecha: v.optional(v.string()), // opcional, si no se carga desde UI
  horaSalida: v.optional(v.string()),
  estado: v.union(
    v.literal("PENDIENTE"),
    v.literal("EN_CURSO"),
    v.literal("FINALIZADO"),
    v.literal("CANCELADO")
  ),
  notas: v.optional(v.string()),
  archivadoEn: v.optional(v.number()),
  creadoEn: v.number(),
  actualizadoEn: v.optional(v.number()), // ✅ agregado
})
  .index("byCliente", ["clienteId"])
  .index("byChofer", ["choferId"])
  .index("byVehiculo", ["vehiculoId"])
  .index("byEstado", ["estado"])
  .index("byFecha", ["fecha"]),

viajes_historial: defineTable({
  viajeId: v.id("viajes"),
  accion: v.union(v.literal("FINALIZADO"), v.literal("CANCELADO")),
  registradoEn: v.number(),
  registradoPor: v.id("users"),
  viaje: v.object({
    clienteId: v.optional(v.id("clientes_ventas")),
    choferId: v.id("choferes"),
    vehiculoId: v.optional(v.id("vehiculos")),
    origen: v.string(),
    destino: v.string(),
    distanciaKm: v.optional(v.number()),
    precioPasaje: v.optional(v.number()),
    tarifasServicio: v.optional(
      v.array(
        v.object({
          nombre: v.string(),
          asientoDesde: v.number(),
          asientoHasta: v.number(),
          precio: v.number(),
        })
      )
    ),
    fecha: v.optional(v.string()),
    horaSalida: v.optional(v.string()),
    estado: v.union(
      v.literal("PENDIENTE"),
      v.literal("EN_CURSO"),
      v.literal("FINALIZADO"),
      v.literal("CANCELADO")
    ),
    notas: v.optional(v.string()),
    creadoEn: v.number(),
    actualizadoEn: v.optional(v.number()),
  }),
  chofer: v.optional(
    v.object({
      nombre: v.string(),
      apellido: v.string(),
      dni: v.string(),
      telefono: v.optional(v.string()),
      licencia: v.string(),
      estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")),
      creadoEn: v.number(),
    })
  ),
  vehiculo: v.optional(
    v.object({
      nombre: v.string(),
      patente: v.optional(v.string()),
      capacidad: v.optional(v.number()),
      estado: v.union(
        v.literal("OPERATIVO"),
        v.literal("MANTENIMIENTO"),
        v.literal("FUERA_SERVICIO")
      ),
    })
  ),
  pasajeros: v.array(
    v.object({
      pasajeroId: v.id("clientes_ventas"),
      nombre: v.string(),
      documento: v.string(),
      direccion: v.string(),
      telefono: v.optional(v.string()),
      email: v.optional(v.string()),
      asiento: v.optional(v.number()),
      facturaId: v.id("facturas_ventas"),
      facturaNumero: v.string(),
      facturaTipo: v.union(
        v.literal("FACTURA_A"),
        v.literal("FACTURA_B"),
        v.literal("FACTURA_C")
      ),
      facturaFecha: v.string(),
      facturaHora: v.string(),
      facturaSubtotal: v.number(),
      facturaIva: v.number(),
      facturaTotal: v.number(),
      facturaEstado: v.union(
        v.literal("EMITIDA"),
        v.literal("PAGADA"),
        v.literal("PAGADA_SIMULADA"),
        v.literal("VENCIDA"),
        v.literal("PENDIENTE")
      ),
      descripcion: v.string(),
      cantidad: v.number(),
      precioUnitario: v.number(),
      subtotalPasaje: v.number(),
    })
  ),
})
  .index("by_viaje", ["viajeId"])
  .index("by_registrado", ["registradoEn"]),

pasajes: defineTable({
  viajeId: v.id("viajes"),
  asiento: v.number(),
  facturaId: v.id("facturas_ventas"),
  clienteId: v.id("clientes_ventas"),
  pasajeroAlias: v.optional(v.string()),
  pasajeroNombre: v.optional(v.string()),
  pasajeroParentesco: v.optional(v.string()),
  pasajeroDocumento: v.optional(v.string()),
  pasajeroTelefono: v.optional(v.string()),
  pasajeroDireccion: v.optional(v.string()),
  pasajeroEmail: v.optional(v.string()),
  pasajeroProvincia: v.optional(v.string()),
  pasajeroCiudad: v.optional(v.string()),
  pasajeroCodigoPostal: v.optional(v.string()),
  creadoEn: v.number(),
})
  .index("byViaje", ["viajeId"])
  .index("byViajeAsiento", ["viajeId", "asiento"]),


  mantenimientos: defineTable({
  vehiculoId: v.id("vehiculos"),
  vehiculoNombre: v.optional(v.string()),
  tipo: v.string(),
  fecha: v.string(), // formato ISO
  costo: v.optional(v.number()),
  descripcion: v.optional(v.string()),
  estado: v.union(
    v.literal("PENDIENTE"),
    v.literal("EN_CURSO"),
    v.literal("FINALIZADO")
  ),
  creadoEn: v.number(),
  actualizadoEn: v.number(),
})
  .index("byVehiculo", ["vehiculoId"])
  .index("byEstado", ["estado"]),



marcas_vehiculos: defineTable({
  nombre: v.string(),
  slug: v.string(),
  pais: v.optional(v.string()),
  descripcion: v.optional(v.string()),
  creadoEn: v.number(),
  actualizadoEn: v.number(),
})
  .index("by_nombre", ["nombre"])
  .index("by_slug", ["slug"]),



combos_pago: defineTable({
  nombre: v.string(),
  descripcion: v.optional(v.string()),
  componentes: v.array(
    v.object({
      medio: v.union(
        v.literal("EFECTIVO"),
        v.literal("TRANSFERENCIA"),
        v.literal("CHEQUE"),
        v.literal("TARJETA"),
        v.literal("OTRO")
      ),
      porcentaje: v.optional(v.number()),
      montoFijo: v.optional(v.number()),
    })
  ),
  activo: v.boolean(),
  creadoEn: v.number(),
  actualizadoEn: v.optional(v.number()), // ✅ agregá esta línea
})
  .index("byActivo", ["activo"])
  .index("byNombre", ["nombre"]),


// Legacy per-kilometer rates are retained for existing data only.
tarifas_vehiculos: defineTable({
  tipoVehiculoId: v.id("tipos_vehiculo"), 
  tipoVehiculoNombre: v.string(),        
  precioKm: v.number(),                   
  actualizadoEn: v.number(),
})
  .index("byTipoVehiculo", ["tipoVehiculoId"]),

tipos_vehiculo: defineTable({
  nombre: v.string(),
  creadoEn: v.number(),
}).index("byNombre", ["nombre"]),
});