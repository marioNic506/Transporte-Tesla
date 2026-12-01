# Contrato API Convex

Inventario generado: 2026-12-01

## Funciones exportadas

| Archivo | Nombre | Tipo | Wrapper | Args resumidos |
|---|---|---|---|---|
| admin_auth.ts | createSellerInvite | adminAction | adminAction | }, handler: async (ctx) => { const createdBy = await getAuthUserId(ctx); if (!createdBy) throw new ConvexError("Inicia sesión como administrador."); const code = makeCode(); await ctx.runMutation(internal.admin_auth.storeSellerInvite, { codeHash: await hashCode(code), createdBy, |
| admin_auth.ts | storeSellerInvite | internalMutation | internalMutation | codeHash: v.string(), createdBy: v.id("users") }, handler: async (ctx, { codeHash, createdBy }) => { const user = await ctx.db.get(createdBy); if (user?.role !== "admin") { throw new ConvexError("Solo un administrador puede crear invitaciones."); |
| admin_auth.ts | listSellerInvites | adminQuery | adminQuery | }, handler: async (ctx) => { const invites = await ctx.db .query("seller_invitations") .order("desc") .collect(); return invites.map((invite) => ({ _id: invite._id, createdAt: invite.createdAt, usedAt: invite.usedAt, revokedAt: invite.revokedAt, status: invite.revokedAt ? "Revocada" : invite.usedBy ? "Utilizada" : "Disponible", |
| admin_auth.ts | listSellers | adminQuery | adminQuery | }, handler: async (ctx) => { const sellers = await ctx.db .query("users") .withIndex("by_role", (q) => q.eq("role", "vendedor")) .order("desc") .collect(); return Promise.all(sellers.map(async (seller) => ({ _id: seller._id, name: seller.name ?? "", email: seller.email ?? "", profileImageUrl: seller.profileImageStorageId ? await ctx.storage.getUrl(seller.profileImageStorageId) : null, phone: seller.phone ?? "", documentNumber: seller.documentNumber ?? "", address: seller.address ?? "", sellerLoc |
| admin_auth.ts | listPasswordRecoveryCandidates | adminQuery | adminQuery | }, handler: async (ctx) => { const users = await ctx.db.query("users").collect(); return users .filter( (user) => (user.role === "cliente" \|\| (user.role === "vendedor" && user.sellerStatus !== "terminated" && !user.sellerContractDeletedAt)) && Boolean(user.email), ) .map((user) => ({ _id: user._id, name: user.name ?? "", email: user.email ?? "", role: user.role as "cliente" \| "vendedor", |
| admin_auth.ts | issuePasswordRecoveryCode | adminMutation | adminMutation | userId: v.id("users") }, handler: async (ctx, { userId }) => { const user = await ctx.db.get(userId); if ( !user?.email \|\| (user.role !== "cliente" && user.role !== "vendedor") \|\| (user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractDeletedAt)) ) { throw new ConvexError("La cuenta no puede recuperar su contraseña."); |
| admin_auth.ts | terminateSellerContract | adminMutation | adminMutation | userId: v.id("users") }, handler: async (ctx, { userId }) => { const adminId = await getAuthUserId(ctx); if (!adminId) throw new ConvexError("Inicia sesión como administrador."); const seller = await ctx.db.get(userId); if (!seller \|\| seller.role !== "vendedor") { throw new ConvexError("La cuenta de vendedor no existe."); |
| admin_auth.ts | reactivateSeller | adminMutation | adminMutation | userId: v.id("users") }, handler: async (ctx, { userId }) => { const adminId = await getAuthUserId(ctx); if (!adminId) throw new ConvexError("Inicia sesión como administrador."); const seller = await ctx.db.get(userId); if (!seller \|\| seller.role !== "vendedor") { throw new ConvexError("La cuenta de vendedor no existe."); |
| admin_auth.ts | deleteTerminatedSellerContract | adminMutation | adminMutation | userId: v.id("users") }, handler: async (ctx, { userId }) => { const seller = await ctx.db.get(userId); if (!seller \|\| seller.role !== "vendedor") { throw new ConvexError("La cuenta de vendedor no existe."); |
| admin_auth.ts | updateSellerPersonalData | adminMutation | adminMutation | userId: v.id("users"), name: v.string(), phone: v.string(), documentNumber: v.string(), address: v.string(), sellerLocation: v.string(), |
| admin_auth.ts | revokeSellerInvite | adminMutation | adminMutation | id: v.id("seller_invitations") }, handler: async (ctx, { id }) => { const invite = await ctx.db.get(id); if (!invite) throw new ConvexError("La invitación no existe."); if (invite.usedBy) { throw new ConvexError("La invitación ya fue utilizada."); |
| authz.ts | adminQuery | roleQuery | roleQuery | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | adminMutation | roleMutation | roleMutation | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | adminAction | roleAction | roleAction | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | staffQuery | roleQuery | roleQuery | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | staffMutation | roleMutation | roleMutation | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | sellerMutation | roleMutation | roleMutation | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | fleetCatalogQuery | roleQuery | roleQuery | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | customerQuery | roleQuery | roleQuery | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | customerMutation | roleMutation | roleMutation | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | sellerOrCustomerQuery | roleQuery | roleQuery | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | sellerOrCustomerMutation | roleMutation | roleMutation | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | currentUser | query | query | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) return null; const user = await ctx.db.get(userId); if (!user) return null; const profileImageUrl = user.profileImageStorageId ? await ctx.storage.getUrl(user.profileImageStorageId) : null; return { _id: user._id, name: user.name ?? "", email: user.email ?? "", profileImageUrl, sellerLocation: user.sellerLocation ?? null, role: user.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractD |
| authz.ts | generateProfileImageUploadUrl | sellerMutation | sellerMutation | }, handler: async (ctx) => ctx.storage.generateUploadUrl(), |
| authz.ts | updateProfileImage | sellerMutation | sellerMutation | storageId: v.id("_storage") }, handler: async (ctx, { storageId }) => { const userId = await getAuthUserId(ctx); if (!userId) throw new ConvexError("Inicia sesión para continuar."); const metadata = await ctx.storage.getMetadata(storageId); const allowedTypes = ["image/jpeg", "image/png", "image/webp"]; if ( !metadata \|\| !allowedTypes.includes(metadata.contentType ?? "") \|\| metadata.size > 5 * 1024 * 1024 ) { throw new ConvexError("La foto debe ser JPG, PNG o WebP y pesar hasta 5 MB."); |
| authz.ts | adminSetupStatus | query | query | }, handler: async (ctx) => { const admins = await ctx.db .query("users") .withIndex("by_role", (q) => q.eq("role", "admin")) .collect(); const admin = admins[0]; if (admins.length !== 1 \|\| !admin?.email) { return { adminExists: admins.length > 0, adminRecoveryAvailable: false, |
| authz.ts | roleForUser | internalQuery | internalQuery | userId: v.id("users") }, handler: async (ctx, { userId }) => { const user = await ctx.db.get(userId); return user?.role === "vendedor" && (user.sellerStatus === "terminated" \|\| user.sellerContractDeletedAt) ? null : user?.role ?? null; |
| categorias.ts | buscar | query | query | q: v.optional(v.string()), limit: v.optional(v.number()), cursor: v.optional(v.id("categorias")), |
| categorias.ts | crear | mutation | mutation | nombre: v.string() }, handler: async (ctx, { nombre }) => { const slug = slugify(nombre); const ya = await ctx.db .query("categorias") .filter((qb) => qb.eq(qb.field("slug"), slug)) .unique(); if (ya) return ya._id; return await ctx.db.insert("categorias", { nombre: nombre.trim(), slug, creadoEn: now(), actualizadoEn: now(), |
| categorias.ts | eliminar | mutation | mutation | id: v.id("categorias") }, handler: async (ctx, { id }) => { await ctx.db.delete(id); |
| choferes.ts | listar | query | query | }, handler: async (ctx) => { const choferes = await ctx.db.query("choferes").order("desc").collect(); // Agregamos nombreCompleto sin romper normalización return choferes.map((c) => ({ ...c, nombreCompleto: `${c.nombre} ${c.apellido}`, |
| choferes.ts | estadisticas | query | query | }, handler: async (ctx) => { const all = await ctx.db.query("choferes").collect(); const total = all.length; const activos = all.filter((c) => c.estado === "ACTIVO").length; const inactivos = total - activos; return { total, activos, inactivos }; |
| choferes.ts | crear | mutation | mutation | nombre: v.string(), apellido: v.string(), dni: v.string(), telefono: v.optional(v.string()), licencia: v.string(), estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")), |
| choferes.ts | actualizar | mutation | mutation | id: v.id("choferes"), nombre: v.string(), apellido: v.string(), dni: v.string(), telefono: v.optional(v.string()), licencia: v.string(), estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")), |
| choferes.ts | eliminar | mutation | mutation | id: v.id("choferes") }, handler: async (ctx, { id }) => { const existe = await ctx.db.get(id); if (!existe) throw new Error("Chofer no encontrado."); await ctx.db.delete(id); |
| choferes.ts | obtener | query | query | id: v.id("choferes") }, handler: async (ctx, { id }) => { const chofer = await ctx.db.get(id); if (!chofer) return null; return { ...chofer, nombreCompleto: `${chofer.nombre} ${chofer.apellido}` }; |
| clientes.ts | crear | mutation | mutation | nombre: v.string(), correo: v.string(), telefono: v.optional(v.string()), empresa: v.optional(v.string()), notas: v.optional(v.string()), |
| clientes.ts | listar | query | query | busqueda: v.optional(v.string()) }, handler: async (ctx, args) => { // order("desc") es válido (ordena por _creationTime). Si tu versión de Convex diera error, // reemplazalo por: const todos = await ctx.db.query("clientes").collect(); const todos = await ctx.db.query("clientes").order("desc").collect(); if (!args.busqueda) return todos; const b = args.busqueda.toLowerCase(); return todos.filter((c) => [c.nombre, c.correo, c.telefono ?? "", c.empresa ?? ""].some((t) => (t ?? "").toLowerCase().in |
| clientes.ts | obtener | query | query | id: v.id("clientes") }, handler: async (ctx, { id }) => { return await ctx.db.get(id); |
| clientes.ts | actualizar | mutation | mutation | id: v.id("clientes"), nombre: v.string(), correo: v.string(), telefono: v.optional(v.string()), empresa: v.optional(v.string()), notas: v.optional(v.string()), |
| clientes.ts | eliminar | mutation | mutation | id: v.id("clientes") }, handler: async (ctx, { id }) => { return await ctx.db.delete(id); |
| clientes.ts | eliminarCliente | mutation | mutation | id: v.id("clientes") }, handler: async (ctx: any, { id }: any) => { const cliente = await ctx.db.get(id); if (!cliente) throw new Error("Cliente no encontrado"); // 1) Contratos del cliente const contratos = await ctx.db .query("contratos") .withIndex("por_cliente", (q: any) => q.eq("clienteId", id)) .collect(); for (const c of contratos) { // 1.1) Adjuntos del contrato (+ borrar blobs) const adjuntos = await ctx.db .query("contratos_adjuntos") .withIndex("por_contrato", (q: any) => q.eq("contra |
| clientes_ventas.ts | crear | mutation | mutation | razonSocial: v.string(), alias: v.optional(v.string()), cuit: v.string(), direccion: v.string(), provincia: v.optional(v.string()), ciudad: v.optional(v.string()), codigoPostal: v.optional(v.string()), telefono: v.optional(v.string()), email: v.optional(v.string()), estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")), notas: v.optional(v.string()), creadoPor: v.optional(v.string()), |
| clientes_ventas.ts | listar | query | query | busqueda: v.optional(v.string()) }, handler: async (ctx, args) => { const todos = (await ctx.db.query("clientes_ventas").collect()).sort( (a, b) => b.creadoEn - a.creadoEn, ); if (!args.busqueda) return todos; const b = args.busqueda.toLowerCase(); return todos.filter((c) => [ c.razonSocial, c.alias, c.cuit, c.direccion, c.telefono, c.email, c.ciudad, c.provincia, c.canalRegistro, ].some((v) => (v ?? "").toLowerCase().includes(b)) ); |
| clientes_ventas.ts | obtener | query | query | id: v.id("clientes_ventas") }, handler: async (ctx, { id }) => { const cliente = await ctx.db.get(id); if (!cliente) throw new ConvexError("Cliente no encontrado"); return cliente; |
| clientes_ventas.ts | actualizar | mutation | mutation | id: v.id("clientes_ventas"), razonSocial: v.string(), alias: v.optional(v.string()), cuit: v.string(), direccion: v.string(), provincia: v.optional(v.string()), ciudad: v.optional(v.string()), codigoPostal: v.optional(v.string()), telefono: v.optional(v.string()), email: v.optional(v.string()), estado: v.union(v.literal("ACTIVO"), v.literal("INACTIVO")), notas: v.optional(v.string()), |
| clientes_ventas.ts | eliminar | mutation | mutation | id: v.id("clientes_ventas") }, handler: async (ctx, { id }) => { const cliente = await ctx.db.get(id); if (!cliente) throw new ConvexError("Cliente no encontrado"); const contratos = await ctx.db .query("contratos_servicios") .withIndex("byCliente", (q) => q.eq("clienteId", id)) .collect(); if (contratos.length > 0) { throw new ConvexError( "No se puede eliminar el cliente: tiene contratos asociados." ); |
| combos_pago.ts | listar | query | query | }, handler: async (ctx) => { return await ctx.db .query("combos_pago") .withIndex("byActivo", (q) => q.eq("activo", true)) .collect(); |
| combos_pago.ts | crear | mutation | mutation | nombre: v.string(), descripcion: v.optional(v.string()), componentes: v.array( v.object({ medio: v.union( v.literal("EFECTIVO"), v.literal("TRANSFERENCIA"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("OTRO") ), porcentaje: v.optional(v.number()), montoFijo: v.optional(v.number()), |
| combos_pago.ts | editar | mutation | mutation | id: v.id("combos_pago"), nombre: v.string(), descripcion: v.optional(v.string()), componentes: v.array( v.object({ medio: v.union( v.literal("EFECTIVO"), v.literal("TRANSFERENCIA"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("OTRO") ), porcentaje: v.optional(v.number()), montoFijo: v.optional(v.number()), |
| combos_pago.ts | desactivar | mutation | mutation | id: v.id("combos_pago") }, handler: async (ctx, { id }) => { await ctx.db.patch(id, { activo: false }); |
| comprobantes_prov.ts | crear | mutation | mutation | proveedorId: v.id("proveedores"), proveedorCuit: v.string(), // ⬅️ nuevo tipoComprobanteId: v.id("tipos_comprobante"), letra: v.string(), sucursal: v.string(), numero: v.string(), fecha: v.string(), hora: v.string(), items: v.array( v.object({ repuestoId: v.id("repuestos"), cantidad: v.number(), precioUnitario: v.number(), |
| comprobantes_prov.ts | listar | query | query | }, handler: async (ctx) => { const comps = await ctx.db.query("comprobantes_prov").collect(); return await Promise.all( comps.map(async (c) => { const proveedor = await ctx.db.get(c.proveedorId); const tipo = await ctx.db.get(c.tipoComprobanteId); return { ...c, proveedorNombre: proveedor?.nombre ?? "(sin proveedor)", tipoComprobanteNombre: tipo?.nombre ?? "(sin tipo)", |
| comprobantes_prov.ts | obtener | query | query | id: v.id("comprobantes_prov") }, handler: async (ctx, { id }) => { const cabecera = await ctx.db.get(id); if (!cabecera) throw new Error("Comprobante no encontrado"); // --- buscar datos adicionales --- const proveedor = cabecera.proveedorId ? await ctx.db.get(cabecera.proveedorId) : null; const tipoComprobante = cabecera.tipoComprobanteId ? await ctx.db.get(cabecera.tipoComprobanteId) : null; const detalleRaw = await ctx.db .query("detalle_comprobantes_prov") .withIndex("byComprobante", (q) =>  |
| comprobantes_prov.ts | proximoNumero | query | query | sucursal: v.string() }, handler: async (ctx, { sucursal }) => { const ult = await ctx.db .query("comprobantes_prov") .withIndex("byNumero", (q) => q.eq("sucursal", sucursal)) .order("desc") .first(); if (!ult) return "00000001"; const actual = parseInt(ult.numero, 10); const siguiente = (actual + 1).toString().padStart(8, "0"); return siguiente; |
| comprobantes_prov.ts | registrarPago | mutation | mutation | comprobanteId: v.id("comprobantes_prov"), pagos: v.array( v.object({ medio: v.union( v.literal("TRANSFERENCIA"), v.literal("EFECTIVO"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("OTRO") ), importe: v.number(), referencia: v.optional(v.string()), notas: v.optional(v.string()), |
| comprobantes_prov.ts | registrarPagoMultiple | mutation | mutation | facturasIds: v.array(v.id("comprobantes_prov")), pagos: v.array( v.object({ medio: v.union( v.literal("TRANSFERENCIA"), v.literal("EFECTIVO"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("OTRO") ), importe: v.number(), referencia: v.optional(v.string()), notas: v.optional(v.string()), |
| contratos.ts | crearContrato | mutation | mutation | clienteId: v.id("clientes"), titulo: v.string(), fechaInicio: v.string(), fechaFin: v.optional(v.string()), monto: v.number(), estado: v.string(), // pendiente \| activo \| finalizado \| cancelado notas: v.optional(v.string()), |
| contratos.ts | actualizarContrato | mutation | mutation | id: v.id("contratos"), titulo: v.string(), fechaInicio: v.string(), fechaFin: v.optional(v.string()), monto: v.number(), estado: v.string(), notas: v.optional(v.string()), |
| contratos.ts | contratosPorCliente | query | query | clienteId: v.id("clientes") }, handler: async (ctx, { clienteId }) => { return await ctx.db .query("contratos") .withIndex("por_cliente", (q) => q.eq("clienteId", clienteId)) .order("desc") .collect(); |
| contratos.ts | estadisticasContratos | query | query | }, handler: async (ctx) => { const contratos = await ctx.db.query("contratos").collect(); const total = contratos.length; const activos = contratos.filter((c) => c.estado === "activo").length; const montoTotal = contratos.reduce((a, c) => a + c.monto, 0); return { total, activos, montoTotal }; |
| contratos.ts | adjuntosPorContrato | query | query | contratoId: v.id("contratos") }, handler: async (ctx, { contratoId }) => { return await ctx.db .query("contratos_adjuntos") .withIndex("por_contrato", (q) => q.eq("contratoId", contratoId)) .order("desc") .collect(); |
| contratos.ts | agregarAdjunto | mutation | mutation | contratoId: v.id("contratos"), archivoId: v.id("_storage"), nombre: v.optional(v.string()), tipo: v.optional(v.string()), tamanio: v.optional(v.number()), |
| contratos.ts | eliminarAdjunto | mutation | mutation | adjuntoId: v.id("contratos_adjuntos") }, handler: async (ctx, { adjuntoId }) => { const adjunto = await ctx.db.get(adjuntoId); if (!adjunto) throw new Error("Adjunto no encontrado"); const anteriores = await ctx.db .query("contratos_adjuntos") .withIndex("por_contrato", (q) => q.eq("contratoId", adjunto.contratoId)) .collect(); await ctx.db.insert("contratos_historial", { contratoId: adjunto.contratoId, cambiadoEn: Date.now(), tipoCambio: "eliminar_adjunto", adjuntosAnteriores: anteriores.map((a |
| contratos.ts | historialPorContrato | query | query | contratoId: v.id("contratos") }, handler: async (ctx, { contratoId }) => { return await ctx.db .query("contratos_historial") .withIndex("por_contrato", (q) => q.eq("contratoId", contratoId)) .order("desc") .collect(); |
| contratos.ts | obtenerUrlSubida | action | action | }, handler: async (ctx) => { const url = await ctx.storage.generateUploadUrl(); return url; |
| contratos.ts | urlArchivo | query | query | archivoId: v.id("_storage") }, handler: async (ctx, { archivoId }) => { const url = await ctx.storage.getUrl(archivoId); return url; |
| contratos.ts | agregarAdjuntos | mutation | mutation | contratoId: v.id("contratos"), archivos: v.array( v.object({ archivoId: v.id("_storage"), nombre: v.optional(v.string()), tipo: v.optional(v.string()), tamanio: v.optional(v.number()), |
| contratos.ts | eliminarContrato | mutation | mutation | id: v.id("contratos") }, handler: async (ctx, { id }) => { const contrato = await ctx.db.get(id); if (!contrato) throw new Error("Contrato no encontrado"); // Borrar adjuntos, interacciones e historial const adjuntos = await ctx.db .query("contratos_adjuntos") .withIndex("por_contrato", (q) => q.eq("contratoId", id)) .collect(); for (const a of adjuntos) await ctx.db.delete(a._id); const interacciones = await ctx.db .query("interacciones") .withIndex("por_contrato", (q) => q.eq("contratoId", id) |
| contratos_choferes.ts | listar | query | query | }, handler: async (ctx) => { const contratos = await ctx.db.query("contratos_choferes").collect(); const contratosConChofer = await Promise.all( contratos.map(async (contrato) => { const chofer = await ctx.db.get(contrato.choferId); return { ...contrato, estado: "BORRADOR", choferNombre: chofer ? `${chofer.nombre} ${chofer.apellido}`.trim() : "Conductor no disponible", choferCi: ciConFormato(chofer?.dni), licencia: categoriaLicencia(chofer?.licencia), datosConFormato: chofer ? tieneDatosConForma |
| contratos_choferes.ts | obtener | query | query | id: v.id("contratos_choferes") }, handler: async (ctx, { id }) => { const contrato = await ctx.db.get(id); if (!contrato) throw new ConvexError("Borrador de contrato no encontrado."); const chofer = await ctx.db.get(contrato.choferId); if (!chofer) throw new ConvexError("Conductor asociado no encontrado."); if (!tieneDatosConFormato(chofer)) { throw new ConvexError( "Completa la CI real de 7 u 8 dígitos y la categoría de licencia del conductor." ); |
| contratos_choferes.ts | crearBorrador | mutation | mutation | choferId: v.id("choferes"), cargo: v.string(), fechaInicio: v.string(), fechaFin: v.string(), remuneracionBs: v.optional(v.number()), jornada: v.string(), |
| contratos_servicios.ts | listarConCliente | query | query | }, handler: async (ctx) => { const contratos = await ctx.db.query("contratos_servicios").collect(); const clientes = await ctx.db.query("clientes_ventas").collect(); return contratos.map((c) => { const cliente = clientes.find((cl) => cl._id === c.clienteId); return { ...c, clienteNombre: cliente?.alias?.trim() \|\| cliente?.razonSocial?.trim() \|\| "—", clienteCuit: cliente?.cuit ?? "", |
| contratos_servicios.ts | estadisticas | query | query | }, handler: async (ctx) => { const contratos = await ctx.db.query("contratos_servicios").collect(); const total = contratos.length; const vigentes = contratos.filter((c) => c.estado === "VIGENTE").length; const finalizados = contratos.filter((c) => c.estado === "FINALIZADO").length; const pendientes = contratos.filter((c) => c.estado === "PENDIENTE").length; return { total, vigentes, finalizados, pendientes }; |
| contratos_servicios.ts | obtener | query | query | id: v.id("contratos_servicios") }, handler: async (ctx, { id }) => { const contrato = await ctx.db.get(id); if (!contrato) throw new Error("Contrato no encontrado"); return contrato; |
| contratos_servicios.ts | crear | mutation | mutation | clienteId: v.id("clientes_ventas"), tipo: v.string(), tarifaBase: v.number(), fechaInicio: v.string(), fechaFin: v.optional(v.string()), estado: v.string(), // "VIGENTE" \| "FINALIZADO" \| "PENDIENTE" notas: v.optional(v.string()), |
| contratos_servicios.ts | actualizar | mutation | mutation | id: v.id("contratos_servicios"), clienteId: v.id("clientes_ventas"), tipo: v.string(), tarifaBase: v.number(), fechaInicio: v.string(), fechaFin: v.optional(v.string()), estado: v.string(), notas: v.optional(v.string()), |
| contratos_servicios.ts | eliminar | mutation | mutation | id: v.id("contratos_servicios") }, handler: async (ctx, { id }) => { const contrato = await ctx.db.get(id); if (!contrato) throw new Error("Contrato no encontrado"); await ctx.db.delete(id); return { ok: true }; |
| depositos.ts | listar | query | query | }, handler: async (ctx) => { return await ctx.db.query("depositos").collect(); |
| depositos.ts | obtener | query | query | id: v.id("depositos") }, handler: async (ctx, args) => { return await ctx.db.get(args.id); |
| depositos.ts | crear | mutation | mutation | nombre: v.string(), provincia: v.string(), ciudad: v.string(), calle: v.string(), codigoPostal: v.string(), capacidad_total: v.optional(v.number()), |
| depositos.ts | actualizar | mutation | mutation | id: v.id("depositos"), nombre: v.optional(v.string()), provincia: v.optional(v.string()), ciudad: v.optional(v.string()), calle: v.optional(v.string()), codigoPostal: v.optional(v.string()), capacidad_total: v.optional(v.number()), |
| depositos.ts | eliminar | mutation | mutation | id: v.id("depositos") }, handler: async (ctx, args) => { await ctx.db.delete(args.id); return args.id; |
| depositos.ts | buscarPorProvincia | query | query | provincia: v.string() }, handler: async (ctx, args) => { return await ctx.db .query("depositos") .withIndex("byProvincia", (q) => q.eq("provincia", args.provincia)) .collect(); |
| depositos.ts | buscarPorCiudad | query | query | ciudad: v.string() }, handler: async (ctx, args) => { return await ctx.db .query("depositos") .withIndex("byCiudad", (q) => q.eq("ciudad", args.ciudad)) .collect(); |
| depositos.ts | getDeposito | query | query | depositoId: v.id("depositos") }, handler: async (ctx, { depositoId }) => { return await ctx.db.get(depositoId); |
| depositos.ts | listarStockPorDeposito | query | query | depositoId: v.id("depositos") }, handler: async (ctx, { depositoId }) => { const stock = await ctx.db .query("repuestos_por_deposito") .filter((q) => q.eq(q.field("depositoId"), depositoId)) .collect(); const stockConRepuesto = await Promise.all( stock.map(async (s) => { const repuesto = await ctx.db.get(s.repuestoId); return { ...s, repuesto, |
| detalle_traspaso.ts | crear | mutation | mutation | traspasoId: v.id("traspasos"), repuestoId: v.id("repuestos"), cantidad: v.number(), |
| detalle_traspaso.ts | listarPorTraspaso | query | query | traspasoId: v.id("traspasos") }, handler: async (ctx, args) => { const detalles = await ctx.db .query("detalle_traspaso") .filter((q) => q.eq(q.field("traspasoId"), args.traspasoId)) .collect(); // Enriquecer con datos del repuesto return await Promise.all( detalles.map(async (d) => { const repuesto = await ctx.db.get(d.repuestoId); return { ...d, repuestoCodigo: repuesto?.codigo, repuestoNombre: repuesto?.nombre, |
| facturas_prov.ts | listar | query | query | proveedorId: v.optional(v.id("proveedores")), estado: v.optional( v.union( v.literal("PENDIENTE"), v.literal("PARCIAL"), v.literal("PAGADA"), v.literal("ANULADA") ) ), desde: v.optional(v.string()), hasta: v.optional(v.string()), buscar: v.optional(v.string()), |
| facturas_prov.ts | obtener | query | query | id: v.id("facturas_prov") }, handler: async (ctx, { id }) => { const fac = await ctx.db.get(id); if (!fac) throw new Error("Factura no encontrada"); const items = await ctx.db .query("facturas_prov_items") .withIndex("byFactura", q => q.eq("facturaId", id)) .collect(); return { fac, items }; |
| facturas_prov.ts | crearDesdeOC | mutation | mutation | ocId: v.id("ordenes_compra"), numeroProveedor: v.string(), fechaEmision: v.string(), fechaVencimiento: v.optional(v.string()), notas: v.optional(v.string()), |
| facturas_prov.ts | listarDeOC | query | query | ocId: v.id("ordenes_compra") }, handler: async (ctx, { ocId }) => { let facturas = (await ctx.db.query("facturas_prov").collect()).filter(f => f.ocId === ocId); facturas.sort((a, b) => (a.fechaEmision < b.fechaEmision ? 1 : -1)); const sumTotal = facturas.reduce((a, f) => a + (f.total ?? 0), 0); const sumSaldo = facturas.reduce((a, f) => a + (f.saldo ?? 0), 0); return { facturas, sumTotal, sumSaldo }; |
| facturas_prov.ts | resumenDeOC | query | query | ocId: v.id("ordenes_compra") }, handler: async (ctx, { ocId }) => { const oc = await ctx.db.get(ocId); if (!oc) throw new Error("OC no encontrada"); const facturas = (await ctx.db.query("facturas_prov").collect()).filter(f => f.ocId === ocId); const facturado = facturas.reduce((a, f) => a + (f.total ?? 0), 0); const pagado = facturas.reduce((a, f) => a + ((f.total ?? 0) - (f.saldo ?? 0)), 0); const saldoAPagar = facturas.reduce((a, f) => a + (f.saldo ?? 0), 0); return { oc, totalOC: oc.totalGene |
| facturas_prov.ts | registrarPago | mutation | mutation | facturaId: v.id("facturas_prov"), fechaPago: v.string(), medio: v.union( v.literal("TRANSFERENCIA"), v.literal("EFECTIVO"), v.literal("CHEQUE"), v.literal("TARJETA"), v.literal("TARJETA DE CREDITO"), v.literal("TARJETA DE DEBITO"), v.literal("OTRO") ), importe: v.number(), retIva: v.optional(v.number()), // opcional, si querés quitarlo del schema también retGanancias: v.optional(v.number()), retIIBB: v.optional(v.number()), referencia: v.optional(v.string()), notas: v.optional(v.string()), |
| facturas_prov.ts | anular | mutation | mutation | facturaId: v.id("facturas_prov"), motivo: v.optional(v.string()) }, handler: async (ctx, { facturaId, motivo }) => { const fac = await ctx.db.get(facturaId); if (!fac) throw new Error("Factura no encontrada"); if (fac.estado === "PAGADA") throw new Error("No se puede anular una factura ya pagada."); await ctx.db.patch(facturaId, { estado: "ANULADA", saldo: 0, notas: motivo ?? fac.notas, actualizadoEn: Date.now(), |
| facturas_prov.ts | aPagar | query | query | hasta: v.optional(v.string()), proveedorId: v.optional(v.id("proveedores")), |
| facturas_ventas.ts | crear | mutation | mutation | clienteId: v.id("clientes_ventas"), contratoId: v.optional(v.id("contratos_servicios")), numero: v.string(), tipoComprobante: v.union( v.literal("FACTURA_A"), v.literal("FACTURA_B"), v.literal("FACTURA_C") ), fecha: v.string(), hora: v.string(), items: v.array( v.object({ viajeId: v.id("viajes"), descripcion: v.string(), cantidad: v.number(), precioUnitario: v.number(), subtotal: v.number(), asiento: v.number(), pasajeroAlias: v.optional(v.string()), pasajeroNombre: v.optional(v.string()), pasaj |
| facturas_ventas.ts | listarConCliente | query | query | }, handler: async (ctx) => { const facturas = await ctx.db.query("facturas_ventas").order("desc").collect(); const clientes = await ctx.db.query("clientes_ventas").collect(); const clientePorId = new Map(clientes.map((cliente) => [cliente._id, cliente])); const vendedorIds = [...new Set(facturas.flatMap((factura) => factura.vendedorId ? [factura.vendedorId] : []))]; const vendedores = await Promise.all(vendedorIds.map((id) => ctx.db.get(id))); const vendedorPorId = new Map( vendedorIds.map((id,  |
| facturas_ventas.ts | estadisticas | query | query | }, handler: async (ctx) => { const facturas = await ctx.db.query("facturas_ventas").collect(); const facturasReales = facturas.filter( (factura) => factura.estado !== "PAGADA_SIMULADA" ); const totalFacturado = facturasReales.reduce((acc, f) => acc + f.total, 0); const emitidas = facturasReales.filter((f) => f.estado === "EMITIDA").length; const pagadas = facturasReales.filter((f) => f.estado === "PAGADA").length; const pendientes = facturasReales.filter((f) => f.estado === "PENDIENTE").length;  |
| facturas_ventas.ts | ultimoNumeroPorSucursal | query | query | sucursal: v.string() }, handler: async (ctx, { sucursal }) => { // Traemos las facturas ordenadas por número descendente (más nuevas primero) const facturas = await ctx.db.query("facturas_ventas").order("desc").take(100); // Filtramos en memoria las que pertenecen a la sucursal dada const facturasSucursal = facturas.filter((f) => f.numero.startsWith(sucursal)); if (facturasSucursal.length === 0) return sucursal + "00000000"; return facturasSucursal[0].numero; |
| interacciones.ts | registrarInteraccion | mutation | mutation | clienteId: v.id("clientes"), contratoId: v.optional(v.id("contratos")), tipo: v.string(), // 'llamada' \| 'correo' \| 'reunión' \| 'ticket' resumen: v.string(), proximaAccion: v.optional(v.string()), // ISO (yyyy-mm-dd) opcional |
| interacciones.ts | actualizarInteraccion | mutation | mutation | id: v.id("interacciones"), tipo: v.string(), resumen: v.string(), proximaAccion: v.optional(v.string()), |
| interacciones.ts | interaccionesPorCliente | query | query | clienteId: v.id("clientes") }, handler: async (ctx: any, { clienteId }: any) => { return await ctx.db .query("interacciones") .withIndex("por_cliente", (q: any) => q.eq("clienteId", clienteId)) .order("desc") .collect(); |
| mantenimientos.ts | listar | query | query | q: v.optional(v.string()), limit: v.optional(v.number()), |
| mantenimientos.ts | estadisticas | query | query | }, handler: async (ctx) => { const all = await ctx.db.query("mantenimientos").collect(); const total = all.length; const pendientes = all.filter((m) => m.estado === "PENDIENTE").length; const enCurso = all.filter((m) => m.estado === "EN_CURSO").length; const finalizados = all.filter((m) => m.estado === "FINALIZADO").length; return { total, pendientes, enCurso, finalizados }; |
| mantenimientos.ts | crear | mutation | mutation | vehiculoId: v.id("vehiculos"), tipo: v.string(), fecha: v.string(), // ISO date costo: v.optional(v.number()), descripcion: v.optional(v.string()), estado: v.union( v.literal("PENDIENTE"), v.literal("EN_CURSO"), v.literal("FINALIZADO") ), |
| mantenimientos.ts | actualizar | mutation | mutation | id: v.id("mantenimientos"), tipo: v.optional(v.string()), fecha: v.optional(v.string()), costo: v.optional(v.number()), descripcion: v.optional(v.string()), estado: v.optional( v.union( v.literal("PENDIENTE"), v.literal("EN_CURSO"), v.literal("FINALIZADO") ) ), |
| mantenimientos.ts | eliminar | mutation | mutation | id: v.id("mantenimientos") }, handler: async (ctx, { id }) => { await ctx.db.delete(id); |
| mantenimientos.ts | listarConVehiculo | query | query | q: v.optional(v.string()), limit: v.optional(v.number()) }, handler: async (ctx, { q, limit = 200 }) => { // Traemos todos los mantenimientos (filtrados o no) let mantenimientos = await ctx.db.query("mantenimientos").order("desc").take(limit); if (q) { const nq = q.toLowerCase(); mantenimientos = mantenimientos.filter( (m) => m.tipo?.toLowerCase().includes(nq) \|\| m.descripcion?.toLowerCase().includes(nq) ); |
| marcas.ts | buscar | query | query | q: v.optional(v.string()), limit: v.optional(v.number()), cursor: v.optional(v.id("marcas")), |
| marcas.ts | listar | query | query | }, handler: async (ctx) => { return await ctx.db.query("marcas").order("asc").collect(); |
| marcas.ts | crear | mutation | mutation | nombre: v.string() }, handler: async (ctx, { nombre }) => { const slug = slugify(nombre); const ya = await ctx.db .query("marcas") .filter((qb) => qb.eq(qb.field("slug"), slug)) .unique(); if (ya) return ya._id; return await ctx.db.insert("marcas", { nombre: nombre.trim(), slug, creadoEn: now(), actualizadoEn: now(), |
| marcas.ts | eliminar | mutation | mutation | id: v.id("marcas") }, handler: async (ctx, { id }) => { await ctx.db.delete(id); |
| marcas_vehiculos.ts | buscar | query | query | q: v.optional(v.string()), limit: v.optional(v.number()), cursor: v.optional(v.id("marcas_vehiculos")), |
| marcas_vehiculos.ts | listar | query | query | }, handler: async (ctx) => { return await ctx.db.query("marcas_vehiculos").order("asc").collect(); |
| marcas_vehiculos.ts | crear | mutation | mutation | nombre: v.string(), pais: v.optional(v.string()), descripcion: v.optional(v.string()), |
| marcas_vehiculos.ts | actualizar | mutation | mutation | id: v.id("marcas_vehiculos"), nombre: v.optional(v.string()), pais: v.optional(v.string()), descripcion: v.optional(v.string()), |
| marcas_vehiculos.ts | eliminar | mutation | mutation | id: v.id("marcas_vehiculos") }, handler: async (ctx, { id }) => { await ctx.db.delete(id); |
| modelos.ts | buscar | query | query | q: v.optional(v.string()), marcaId: v.optional(v.id("marcas")), vehiculoId: v.optional(v.id("vehiculos")), limit: v.optional(v.number()), cursor: v.optional(v.id("modelos")), |
| modelos.ts | crear | mutation | mutation | nombre: v.string(), marcaId: v.id("marcas"), vehiculoId: v.id("vehiculos"), |
| modelos.ts | eliminar | mutation | mutation | id: v.id("modelos") }, handler: async (ctx, { id }) => { await ctx.db.delete(id); |
| movimientos.ts | crearMovimiento | mutation | mutation | depositoId: v.id("depositos"), tipoComprobanteId: v.id("tipos_comprobante"), tipoMovimientoId: v.id("tipos_movimiento"), fecha_registro: v.string(), hora_registro: v.string(), |
| movimientos.ts | agregarDetalle | mutation | mutation | movimientoId: v.id("movimientos_stock"), repuestoDepositoId: v.id("repuestos_por_deposito"), cantidad: v.number(), |
| movimientos.ts | confirmarMovimiento | mutation | mutation | movimientoId: v.id("movimientos_stock") }, handler: async (ctx, args) => { const movimiento = await ctx.db.get(args.movimientoId); if (!movimiento) throw new Error("Movimiento no encontrado"); if (movimiento.confirmado) { throw new Error("El movimiento ya está confirmado"); |
| movimientos.ts | transferirEntreDepositos | mutation | mutation | depositoOrigenId: v.id("depositos"), depositoDestinoId: v.id("depositos"), tipoComprobanteId: v.id("tipos_comprobante"), repuestos: v.array( v.object({ repuestoOrigenId: v.id("repuestos_por_deposito"), cantidad: v.number(), |
| movimientos.ts | listarTodos | query | query | }, handler: async (ctx) => { const movimientos = await ctx.db.query("movimientos_stock").collect(); const resultados = await Promise.all( movimientos.map(async (m) => { const deposito = await ctx.db.get(m.depositoId); const tipoComprobante = m.tipoComprobanteId ? await ctx.db.get(m.tipoComprobanteId) : null; const tipoMovimiento = m.tipoMovimientoId ? await ctx.db.get(m.tipoMovimientoId) : null; return { ...m, deposito, tipoComprobante, tipoMovimiento, |
| movimientos.ts | listarMovimientosPorDeposito | query | query | depositoId: v.id("depositos") }, handler: async (ctx, { depositoId }) => { const movimientos = await ctx.db .query("movimientos_stock") .withIndex("byDeposito", (q) => q.eq("depositoId", depositoId)) .collect(); const result = await Promise.all( movimientos.map(async (m) => { const tipoComprobante = await ctx.db.get(m.tipoComprobanteId); const tipoMovimiento = await ctx.db.get(m.tipoMovimientoId); return { ...m, tipoComprobante, tipoMovimiento, |
| movimientos.ts | listarDetallesDeMovimiento | query | query | movimientoId: v.id("movimientos_stock") }, handler: async (ctx, { movimientoId }) => { const detalles = await ctx.db .query("detalle_movimiento") .withIndex("byMovimiento", (q) => q.eq("movimientoId", movimientoId)) .collect(); return Promise.all( detalles.map(async (d) => { const repDep = await ctx.db.get(d.repuestoDepositoId); const repuesto = repDep ? await ctx.db.get(repDep.repuestoId) : null; return { ...d, repuestoDeposito: repDep \|\| null, repuesto: repuesto \|\| null, stock_previo: d.stock_ |
| movimientos.ts | eliminarMovimiento | mutation | mutation | movimientoId: v.id("movimientos_stock") }, handler: async (ctx, args) => { const movimiento = await ctx.db.get(args.movimientoId); if (!movimiento) throw new Error("Movimiento no encontrado"); if (movimiento.confirmado) { throw new Error("No se puede eliminar un movimiento confirmado"); |
| movimientos.ts | obtenerMovimiento | query | query | movimientoId: v.id("movimientos_stock") }, handler: async (ctx, { movimientoId }) => { const mov = await ctx.db.get(movimientoId); if (!mov) return null; const deposito = await ctx.db.get(mov.depositoId); const tipoComprobante = await ctx.db.get(mov.tipoComprobanteId); const tipoMovimiento = await ctx.db.get(mov.tipoMovimientoId); return { ...mov, deposito, tipoComprobante, tipoMovimiento, |
| movimientos.ts | agregarDetalleMovimiento | mutation | mutation | movimientoId: v.id("movimientos_stock"), repuestoDepositoId: v.id("repuestos_por_deposito"), cantidad: v.number(), |
| movimientos.ts | eliminarDetalleMovimiento | mutation | mutation | detalleId: v.id("detalle_movimiento") }, handler: async (ctx, { detalleId }) => { const det = await ctx.db.get(detalleId); if (!det) return; const mov = await ctx.db.get(det.movimientoId); if (!mov) return; if (mov.confirmado) throw new Error("No se pueden modificar ítems confirmados."); await ctx.db.delete(detalleId); |
| movimientos.ts | listarRepuestosEnDeposito | query | query | depositoId: v.id("depositos") }, handler: async (ctx, { depositoId }) => { const repuestosDeposito = await ctx.db .query("repuestos_por_deposito") .withIndex("byDeposito", (q) => q.eq("depositoId", depositoId)) .collect(); return await Promise.all( repuestosDeposito.map(async (rd) => { const repuesto = await ctx.db.get(rd.repuestoId); return { _id: rd._id, stock_actual: rd.stock_actual, repuesto: repuesto ? { _id: repuesto._id, codigo: repuesto.codigo, nombre: repuesto.nombre } : null, |
| movimientos.ts | listarPorDeposito | query | query | depositoId: v.id("depositos") }, handler: async (ctx, { depositoId }) => { const movimientos = await ctx.db .query("movimientos_stock") .filter((q) => q.eq(q.field("depositoId"), depositoId)) .order("desc") .collect(); return Promise.all( movimientos.map(async (m) => { const tipoComprobante = await ctx.db.get(m.tipoComprobanteId); const tipoMovimiento = await ctx.db.get(m.tipoMovimientoId); const detallesRaw = await ctx.db .query("detalle_movimiento") .filter((q) => q.eq(q.field("movimientoId"), |
| notas.ts | registrar | mutation | mutation | clienteId: v.id("clientes"), contratoId: v.id("contratos"), tipo: v.union(v.literal("credito"), v.literal("debito")), monto: v.float64(), // ✅ CORREGIDO motivo: v.string(), |
| notas.ts | porCliente | query | query | clienteId: v.id("clientes") }, handler: async (ctx, args) => { return await ctx.db .query("notas_financieras") // ✅ CORREGIDO .filter((q) => q.eq(q.field("clienteId"), args.clienteId)) .order("desc") .collect(); |
| notasFinancieras.ts | registrar | mutation | mutation | clienteId: v.id("clientes"), contratoId: v.id("contratos"), tipo: v.union(v.literal("credito"), v.literal("debito")), monto: v.number(), motivo: v.string(), |
| notasFinancieras.ts | porCliente | query | query | clienteId: v.id("clientes") }, handler: async (ctx, { clienteId }) => { return await ctx.db .query("notas_financieras") .withIndex("por_cliente", (q) => q.eq("clienteId", clienteId)) .order("desc") .collect(); |
| notasFinancieras.ts | porContrato | query | query | contratoId: v.id("contratos") }, handler: async (ctx, { contratoId }) => { return await ctx.db .query("notas_financieras") .withIndex("por_contrato", (q) => q.eq("contratoId", contratoId)) .order("desc") .collect(); |
| ordenesCompra.ts | listar | query | query | estado: v.optional(v.string()), proveedorId: v.optional(v.id("proveedores")), desde: v.optional(v.string()), hasta: v.optional(v.string()), buscar: v.optional(v.string()), |
| ordenesCompra.ts | listarConNombres | query | query | estado: v.optional(v.string()), proveedorId: v.optional(v.id("proveedores")), desde: v.optional(v.string()), hasta: v.optional(v.string()), buscar: v.optional(v.string()), |
| ordenesCompra.ts | obtener | query | query | id: v.id("ordenes_compra") }, handler: async (ctx, { id }) => { const oc = await ctx.db.get(id); if (!oc) throw new Error("Orden de compra no encontrada"); const items = await ctx.db .query("detalle_ordenes_compra") .withIndex("por_oc", q => q.eq("ocId", id)) .collect(); return { oc, items }; |
| ordenesCompra.ts | obtenerConNombres | query | query | id: v.id("ordenes_compra") }, handler: async (ctx, { id }) => { const oc = await ctx.db.get(id); if (!oc) throw new Error("Orden de compra no encontrada"); const [prov, depo] = await Promise.all([ ctx.db.get(oc.proveedorId), ctx.db.get(oc.depositoEntregaId), ]); const items = await ctx.db .query("detalle_ordenes_compra") .withIndex("por_oc", q => q.eq("ocId", id)) .collect(); return { oc: { ...oc, proveedorNombre: prov?.nombre ?? "(Proveedor desconocido)", depositoNombre: depo?.nombre ?? "(Depós |
| ordenesCompra.ts | crear | mutation | mutation | proveedorId: v.id("proveedores"), fechaOrden: v.string(), fechaEsperada: v.optional(v.string()), depositoEntregaId: v.id("depositos"), direccionEntrega: v.optional(v.string()), moneda: v.union(v.literal("BOB"), v.literal("ARS"), v.literal("USD")), tipoCambio: v.optional(v.number()), condicionesPago: v.optional(v.string()), incoterm: v.optional(v.string()), notas: v.optional(v.string()), items: v.array( v.object({ repuestoId: v.id("repuestos"), descripcion: v.string(), unidadMedida: v.string(), c |
| ordenesCompra.ts | cambiarEstado | mutation | mutation | id: v.id("ordenes_compra"), estado: v.union( v.literal("BORRADOR"), v.literal("PENDIENTE_APROBACION"), v.literal("APROBADA"), v.literal("ENVIADA"), v.literal("PARCIALMENTE_RECIBIDA"), v.literal("CERRADA"), v.literal("CANCELADA") ), |
| ordenesCompra.ts | recibir | mutation | mutation | ocId: v.id("ordenes_compra"), items: v.array( v.object({ itemId: v.id("detalle_ordenes_compra"), cantidad: v.number(), remito: v.optional(v.string()), |
| pagos_comprobantes.ts | listar | query | query | }, handler: async (ctx) => { const pagos = await ctx.db.query("pagos_comprobantes").order("desc").collect(); // Enriquecemos cada pago con datos del proveedor y las facturas return await Promise.all( pagos.map(async (p) => { const proveedor = await ctx.db.get(p.proveedorId); const facturas = await Promise.all( (p.facturasIds ?? []).map((id) => ctx.db.get(id)) ); const proveedorNombre = proveedor?.nombre ?? "(sin proveedor)"; const facturasNumeros = facturas .filter(Boolean) .map((f) => `${f!.suc |
| pagos_comprobantes.ts | listarPorFactura | query | query | facturaId: v.id("comprobantes_prov") }, handler: async (ctx, { facturaId }) => { // Buscar todos los pagos que incluyan esta factura dentro del array facturasIds const todos = await ctx.db.query("pagos_comprobantes").collect(); return todos.filter((p) => p.facturasIds?.includes(facturaId)); |
| pagos_comprobantes.ts | obtener | query | query | id: v.id("pagos_comprobantes") }, handler: async (ctx, { id }) => { const pago = await ctx.db.get(id); if (!pago) throw new Error("Pago no encontrado"); // 🧾 Traer proveedor asociado const proveedor = await ctx.db.get(pago.proveedorId); // 🧩 Traer facturas asociadas let facturas: any[] = []; if (pago.facturasIds && pago.facturasIds.length > 0) { const fetched = await Promise.all( pago.facturasIds.map((fid) => ctx.db.get(fid)) ); facturas = fetched.filter(Boolean); |
| pagos_simulados.ts | listarPendientes | sellerOrCustomerQuery | sellerOrCustomerQuery | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); if (!userId) throw new ConvexError("Inicia sesión para continuar."); const user = await ctx.db.get(userId); if (!user) throw new ConvexError("No se encontró la cuenta."); let invoices: Doc<"facturas_ventas">[]; if (user.role === "cliente") { const customer = await ctx.db .query("clientes_ventas") .withIndex("by_user", (q) => q.eq("userId", userId)) .first(); if (!customer) return []; const batches = await Promise.all( estadosP |
| pagos_simulados.ts | confirmar | sellerOrCustomerMutation | sellerOrCustomerMutation | facturaId: v.id("facturas_ventas") }, handler: async (ctx, { facturaId }) => { const userId = await getAuthUserId(ctx); if (!userId) throw new ConvexError("Inicia sesión para continuar."); const user = await ctx.db.get(userId); const invoice = await ctx.db.get(facturaId); if (!user \|\| !invoice) { throw new ConvexError("No se encontró el recibo."); |
| portal_cliente.ts | miPerfil | customerQuery | customerQuery | }, handler: async (ctx) => { const { customer } = await getCustomerProfile(ctx); return customer; |
| portal_cliente.ts | crearPerfil | customerMutation | customerMutation | nombre: v.string(), alias: v.optional(v.string()), documento: v.string(), telefono: v.string(), direccion: v.optional(v.string()), |
| portal_cliente.ts | salidasDisponibles | customerQuery | customerQuery | }, handler: async (ctx) => { const now = Date.now(); const viajes = await ctx.db.query("viajes").collect(); const salidas = []; for (const viaje of viajes) { const departure = Date.parse( `${viaje.fecha ?? ""}T${viaje.horaSalida ?? ""}:00-04:00` ); if ( viaje.archivadoEn \|\| viaje.estado !== "PENDIENTE" \|\| !Number.isFinite(departure) \|\| departure <= now ) { continue; |
| portal_cliente.ts | misCompras | customerQuery | customerQuery | }, handler: async (ctx) => { const { customer } = await getCustomerProfile(ctx); if (!customer) return []; const invoices = await ctx.db .query("facturas_ventas") .withIndex("by_cliente", (q) => q.eq("clienteId", customer._id)) .order("desc") .collect(); return await Promise.all( invoices.map(async (invoice) => ({ ...invoice, items: await Promise.all( invoice.items.map(async (item) => { const trip = await ctx.db.get(item.viajeId); const [driver, vehicle] = trip ? await Promise.all([ ctx.db.get(t |
| portal_cliente.ts | reservarAsiento | customerMutation | customerMutation | viajeId: v.id("viajes"), pasajeros: v.array( v.object({ asiento: v.number(), nombre: v.string(), parentesco: v.string(), documento: v.string(), |
| proveedores.ts | listar | query | query | soloActivos: v.optional(v.boolean()), buscar: v.optional(v.string()), ordenarPor: v.optional( v.union( v.literal("nombre"), v.literal("contacto_principal"), v.literal("email"), v.literal("reputacion"), v.literal("telefono"), v.literal("direccion"), v.literal("notas"), v.literal("cuit"), v.literal("estado"), // sintético: activo/inactivo v.literal("codigo") ) ), orden: v.optional(v.union(v.literal("asc"), v.literal("desc"))), |
| proveedores.ts | obtener | query | query | id: v.id("proveedores") }, handler: async (ctx, { id }) => { const p = await ctx.db.get(id); if (!p) throw new Error("Proveedor no encontrado"); return p; |
| proveedores.ts | validarId | query | query | id: v.string() }, handler: async (ctx, { id }) => { if (!id) return false; try { const prov = await ctx.db.get(id as any); // si el get falla o no encuentra, prov será null return prov !== null; |
| proveedores.ts | editar | mutation | mutation | id: v.id("proveedores"), data: v.object({ nombre: v.optional(v.string()), contacto_principal: v.optional(v.string()), telefono: v.optional(v.string()), email: v.optional(v.string()), direccion: v.optional(v.string()), activo: v.optional(v.boolean()), reputacion: v.optional(v.number()), cuit: v.optional(v.string()), notas: v.optional(v.string()), codigo: v.optional(v.string()), |
| proveedores.ts | activar | mutation | mutation | id: v.id("proveedores") }, handler: async (ctx, { id }) => { await ctx.db.patch(id, { activo: true }); |
| proveedores.ts | desactivar | mutation | mutation | id: v.id("proveedores") }, handler: async (ctx, { id }) => { await ctx.db.patch(id, { activo: false }); |
| proveedores.ts | crear | mutation | mutation | nombre: v.string(), contacto_principal: v.string(), telefono: v.string(), email: v.string(), direccion: v.string(), activo: v.boolean(), reputacion: v.optional(v.number()), cuit : v.string(), notas: v.optional(v.string()), codigo: v.optional(v.string()), |
| repuestos.ts | crear | mutation | mutation | codigo: v.string(), nombre: v.string(), descripcion: v.optional(v.string()), precioUnitario: v.optional(v.number()), categoria: v.string(), vehiculo: v.string(), marca: v.optional(v.string()), modeloCompatible: v.optional(v.string()), |
| repuestos.ts | listar | query | query | }, handler: async (ctx) => { return await ctx.db.query("repuestos").collect(); |
| repuestos.ts | obtener | query | query | id: v.id("repuestos") }, handler: async (ctx, args) => { return await ctx.db.get(args.id); |
| repuestos.ts | actualizarRepuesto | mutation | mutation | id: v.id("repuestos"), codigo: v.optional(v.string()), nombre: v.optional(v.string()), descripcion: v.optional(v.string()), categoria: v.optional(v.string()), vehiculo: v.optional(v.string()), marca: v.optional(v.string()), modeloCompatible: v.optional(v.string()), precioUnitario: v.optional(v.number()), |
| repuestos.ts | eliminar | mutation | mutation | id: v.id("repuestos") }, handler: async (ctx, args) => { await ctx.db.delete(args.id); return { ok: true }; |
| repuestos.ts | asignarADeposito | mutation | mutation | repuestoId: v.id("repuestos"), depositoId: v.id("depositos"), stock_actual: v.number(), stock_minimo: v.optional(v.number()), stock_maximo: v.optional(v.number()), capacidad_maxima: v.optional(v.number()), |
| repuestos.ts | listarPorDeposito | query | query | depositoId: v.id("depositos") }, handler: async (ctx, args) => { const stock = await ctx.db .query("repuestos_por_deposito") .filter((qb) => qb.eq(qb.field("depositoId"), args.depositoId)) .collect(); // Enriquecer con datos del repuesto return await Promise.all( stock.map(async (s) => { const repuesto = await ctx.db.get(s.repuestoId); return { ...s, repuesto }; |
| repuestos.ts | buscarConStock | query | query | codigo: v.string() }, handler: async (ctx, args) => { const repuesto = await ctx.db .query("repuestos") .filter((qb) => qb.eq(qb.field("codigo"), args.codigo)) .unique(); if (!repuesto) return null; const stocks = await ctx.db .query("repuestos_por_deposito") .filter((qb) => qb.eq(qb.field("repuestoId"), repuesto._id)) .collect(); const stockTotal = stocks.reduce((acc, s) => acc + s.stock_actual, 0); return { ...repuesto, stockTotal, distribucion: stocks }; |
| repuestos.ts | obtenerPorCodigo | query | query | codigo: v.string() }, handler: async (ctx, args) => { return await ctx.db .query("repuestos") .filter((qb) => qb.eq(qb.field("codigo"), args.codigo)) .unique(); |
| repuestos.ts | actualizarPorCodigo | mutation | mutation | codigo: v.string(), nombre: v.optional(v.string()), descripcion: v.optional(v.string()), categoria: v.optional(v.string()), vehiculo: v.optional(v.string()), marca: v.optional(v.string()), modeloCompatible: v.optional(v.string()), precioUnitario: v.optional(v.number()), imagenUrl: v.optional(v.string()), |
| repuestos_por_deposito.ts | asignar | mutation | mutation | repuestoId: v.id("repuestos"), depositoId: v.id("depositos"), stockInicial: v.number(), |
| repuestos_por_deposito.ts | listarPorDeposito | query | query | depositoId: v.optional(v.id("depositos")) }, handler: async (ctx, args) => { let registros = ctx.db.query("repuestos_por_deposito"); if (args.depositoId) { registros = registros.filter((q) => q.eq(q.field("depositoId"), args.depositoId)); |
| repuestos_por_deposito.ts | ocupadoPorDeposito | query | query | depositoId: v.optional(v.id("depositos")) }, handler: async (ctx, args) => { let repuestosQuery = ctx.db.query("repuestos_por_deposito"); if (args.depositoId) { repuestosQuery = repuestosQuery.filter((q) => q.eq(q.field("depositoId"), args.depositoId) ); |
| repuestos_por_deposito.ts | actualizarCantidad | mutation | mutation | id: v.id("repuestos_por_deposito"), stock_actual: v.number(), |
| seed.ts | seedViajes | mutation | mutation | precioPasaje: v.number() }, handler: async ({ db }, { precioPasaje }) => { if (!Number.isFinite(precioPasaje) \|\| precioPasaje <= 0) { throw new ConvexError("El precio por pasaje debe ser mayor que cero."); |
| seed.ts | seedClientesVentas | mutation | mutation | (ver implementacion) |
| tipos_comprobante.ts | listar | query | query | }, handler: async (ctx) => { return await ctx.db.query("tipos_comprobante").collect(); |
| tipos_comprobante.ts | insertar | mutation | mutation | nombre: v.string(), |
| tipos_movimiento.ts | listar | query | query | }, handler: async (ctx) => { return await ctx.db.query("tipos_movimiento").collect(); |
| tipos_movimiento.ts | insertar | mutation | mutation | nombre: v.string(), ingreso_egreso: v.union(v.literal("ingreso"), v.literal("egreso")), |
| tipos_vehiculo.ts | listar | query | query | nombre: v.string(), |
| tipos_vehiculo.ts | crear | mutation | mutation | nombre: v.string(), |
| traspasos.ts | confirmarTraspaso | mutation | mutation | traspasoId: v.id("traspasos") }, handler: async (ctx, { traspasoId }) => { const traspaso = await ctx.db.get(traspasoId); if (!traspaso \|\| traspaso.estado !== "pendiente") throw new Error("No válido"); const detalles = await ctx.db .query("detalle_traspaso") .withIndex("byTraspaso", (q) => q.eq("traspasoId", traspasoId)) .collect(); for (const d of detalles) { // Descontar en origen const stockOrigen = await ctx.db .query("repuestos_por_deposito") .withIndex("byRepuesto", (q) => q.eq("repuestoId |
| traspasos.ts | listarTodos | query | query | }, handler: async (ctx) => { const traspasos = await ctx.db .query("traspasos") .order("desc") // ordenar por _creationTime (más eficiente que string fecha) .collect(); const resultados = await Promise.all( traspasos.map(async (t) => { const origen = await ctx.db.get(t.origenId); const destino = await ctx.db.get(t.destinoId); // Traer los detalles de cada traspaso const detalles = await ctx.db .query("detalle_traspaso") .withIndex("byTraspaso", (q) => q.eq("traspasoId", t._id)) .collect(); // En |
| traspasos.ts | crearTraspaso | mutation | mutation | origenId: v.id("depositos"), destinoId: v.id("depositos"), usuario: v.string(), detalles: v.array( v.object({ repuestoId: v.id("repuestos"), cantidad: v.number(), |
| traspasos.ts | listarTraspasos | query | query | }, handler: async (ctx) => { const traspasos = await ctx.db.query("traspasos").order("desc").collect(); return Promise.all( traspasos.map(async (t) => { const origen = await ctx.db.get(t.origenId); const destino = await ctx.db.get(t.destinoId); const detallesRaw = await ctx.db .query("detalle_traspaso") .withIndex("byTraspaso", (q) => q.eq("traspasoId", t._id)) .collect(); const detalles = await Promise.all( detallesRaw.map(async (d) => { const repuesto = await ctx.db.get(d.repuestoId); return { |
| traspasos.ts | listarTraspasosPendientes | query | query | }, handler: async (ctx) => { const traspasos = await ctx.db .query("traspasos") .filter((q) => q.eq(q.field("estado"), "pendiente")) .order("desc") .collect(); return Promise.all( traspasos.map(async (t) => { const detalles = await ctx.db .query("detalle_traspaso") .withIndex("byTraspaso", (q) => q.eq("traspasoId", t._id)) .collect(); return { ...t, detalles }; |
| traspasos.ts | listarPendientesPorDeposito | query | query | depositoId: v.id("depositos") }, handler: async (ctx, { depositoId }) => { const traspasos = await ctx.db .query("traspasos") .withIndex("byEstado", (q) => q.eq("estado", "pendiente")) .order("desc") .collect(); const filtrados = traspasos.filter((t) => t.destinoId === depositoId); return Promise.all( filtrados.map(async (t) => { const origen = await ctx.db.get(t.origenId); const destino = await ctx.db.get(t.destinoId); const detalles = await ctx.db .query("detalle_traspaso") .withIndex("byTrasp |
| traspasos.ts | listarPorDeposito | query | query | depositoId: v.id("depositos") }, handler: async (ctx, { depositoId }) => { const todos = await ctx.db.query("traspasos").order("desc").collect(); const relacionados = todos.filter( (t) => t.origenId === depositoId \|\| t.destinoId === depositoId ); return Promise.all( relacionados.map(async (t) => { const origen = await ctx.db.get(t.origenId); const destino = await ctx.db.get(t.destinoId); const detallesRaw = await ctx.db .query("detalle_traspaso") .withIndex("byTraspaso", (q) => q.eq("traspasoId" |
| vehiculos.ts | generarUrlImagen | mutation | mutation | }, handler: async (ctx) => ctx.storage.generateUploadUrl(), |
| vehiculos.ts | eliminarImagenTemporal | mutation | mutation | storageId: v.id("_storage") }, handler: async (ctx, { storageId }) => { await ctx.storage.delete(storageId); |
| vehiculos.ts | buscar | staffQuery | staffQuery | q: v.optional(v.string()), marcaVehiculoId: v.optional(v.id("marcas_vehiculos")), marcaNombre: v.optional(v.string()), limit: v.optional(v.number()), cursor: v.optional(v.id("vehiculos")), incluirArchivados: v.optional(v.boolean()), |
| vehiculos.ts | listar | query | query | }, handler: async (ctx) => { const vehiculos = await ctx.db.query("vehiculos").order("desc").collect(); return await Promise.all( vehiculos.map(async (vehiculo) => { const [vehiculoConFotos, tipo] = await Promise.all([ adjuntarUrls(ctx, vehiculo), ctx.db.get(vehiculo.tipoVehiculoId), ]); const seatLayout = resolveVehicleSeatLayout( vehiculo.capacidad, vehiculo.asientosPiso1, tipo?.nombre ?? "", ); return { ...vehiculoConFotos, tipoVehiculoNombre: tipo?.nombre ?? "", pisos: seatLayout.floors, asi |
| vehiculos.ts | crear | mutation | mutation | nombre: v.string(), marcaVehiculoId: v.id("marcas_vehiculos"), tipoVehiculoId: v.id("tipos_vehiculo"), // ✅ nuevo campo obligatorio patente: v.optional(v.string()), capacidad: v.optional(v.number()), pisos: v.optional(v.number()), asientosPiso1: v.optional(v.number()), anio: v.optional(v.number()), descripcion: v.optional(v.string()), caracteristicas: v.optional(v.array(v.string())), fotoExteriorStorageId: v.optional(v.id("_storage")), fotoInteriorStorageId: v.optional(v.id("_storage")), estado: |
| vehiculos.ts | actualizar | mutation | mutation | id: v.id("vehiculos"), nombre: v.string(), marcaVehiculoId: v.id("marcas_vehiculos"), tipoVehiculoId: v.optional(v.id("tipos_vehiculo")), patente: v.optional(v.string()), capacidad: v.optional(v.number()), pisos: v.optional(v.number()), asientosPiso1: v.optional(v.number()), anio: v.optional(v.number()), descripcion: v.optional(v.string()), caracteristicas: v.optional(v.array(v.string())), fotoExteriorStorageId: v.optional(v.id("_storage")), fotoInteriorStorageId: v.optional(v.id("_storage")), e |
| vehiculos.ts | eliminar | mutation | mutation | id: v.id("vehiculos") }, handler: async (ctx, { id }) => { const vehiculo = await ctx.db.get(id); if (!vehiculo) throw new ConvexError("Vehículo no encontrado."); const [viajes, mantenimientos, modelos, repuestos] = await Promise.all([ ctx.db .query("viajes") .withIndex("byVehiculo", (q) => q.eq("vehiculoId", id)) .collect(), ctx.db .query("mantenimientos") .withIndex("byVehiculo", (q) => q.eq("vehiculoId", id)) .collect(), ctx.db .query("modelos") .withIndex("by_vehiculo", (q) => q.eq("vehiculo |
| vehiculos.ts | restaurar | mutation | mutation | id: v.id("vehiculos") }, handler: async (ctx, { id }) => { const vehiculo = await ctx.db.get(id); if (!vehiculo) throw new ConvexError("Vehículo no encontrado."); if (!vehiculo.archivadoEn) { throw new ConvexError("El bus no está archivado."); |
| vehiculos.ts | estadisticas | query | query | }, handler: async (ctx) => { const vehiculos = await ctx.db.query("vehiculos").collect(); const total = vehiculos.length; const operativos = vehiculos.filter( (v) => v.estado === "OPERATIVO" ).length; const mantenimiento = vehiculos.filter( (v) => v.estado === "MANTENIMIENTO" ).length; const fuera = vehiculos.filter( (v) => v.estado === "FUERA_SERVICIO" ).length; return { total, operativos, mantenimiento, fuera }; |
| viajes.ts | crear | mutation | mutation | clienteId: v.optional(v.id("clientes_ventas")), choferId: v.id("choferes"), vehiculoId: v.optional(v.id("vehiculos")), // ✅ agregado origen: v.string(), destino: v.string(), precioPasaje: v.optional(v.number()), tarifasServicio: v.optional(v.array(tarifaServicioValidator)), fecha: v.string(), horaSalida: v.string(), |
| viajes.ts | actualizar | mutation | mutation | id: v.id("viajes"), clienteId: v.optional(v.id("clientes_ventas")), choferId: v.optional(v.id("choferes")), vehiculoId: v.optional(v.id("vehiculos")), // ✅ agregado origen: v.optional(v.string()), destino: v.optional(v.string()), precioPasaje: v.optional(v.number()), tarifasServicio: v.optional(v.array(tarifaServicioValidator)), fecha: v.optional(v.string()), horaSalida: v.optional(v.string()), estado: v.optional( v.union( v.literal("PENDIENTE"), v.literal("EN_CURSO"), v.literal("FINALIZADO"), v |
| viajes.ts | listarConNombres | query | query | }, handler: async (ctx) => { const userId = await getAuthUserId(ctx); const user = userId ? await ctx.db.get(userId) : null; const todosLosViajes = await ctx.db.query("viajes").order("desc").collect(); const viajes = user?.role === "admin" ? todosLosViajes : todosLosViajes.filter((viaje) => !viaje.archivadoEn); const cacheClientes = new Map(); const cacheChoferes = new Map(); const cacheVehiculos = new Map(); const cacheTipos = new Map(); const resultados = await Promise.all( viajes.map(async (v |
| viajes.ts | obtener | query | query | id: v.id("viajes") }, handler: async (ctx, a) => { const viaje = await ctx.db.get(a.id); if (!viaje) throw new ConvexError("Viaje no encontrado."); return viaje; |
| viajes.ts | archivar | mutation | mutation | id: v.id("viajes") }, handler: async (ctx, { id }) => { const viaje = await ctx.db.get(id); if (!viaje) throw new ConvexError("Viaje no encontrado."); if (viaje.estado !== "FINALIZADO" && viaje.estado !== "CANCELADO") { throw new ConvexError("Finaliza o cancela el viaje antes de archivarlo."); |
| viajes.ts | restaurar | mutation | mutation | id: v.id("viajes") }, handler: async (ctx, { id }) => { const viaje = await ctx.db.get(id); if (!viaje) throw new ConvexError("Viaje no encontrado."); if (!viaje.archivadoEn) throw new ConvexError("El viaje no está archivado."); await ctx.db.patch(id, { archivadoEn: undefined, actualizadoEn: Date.now(), |
| viajes.ts | historialDeViaje | adminQuery | adminQuery | viajeId: v.id("viajes") }, handler: async (ctx, { viajeId }) => { return await ctx.db .query("viajes_historial") .withIndex("by_viaje", (q) => q.eq("viajeId", viajeId)) .order("desc") .collect(); |
| viajes.ts | estadisticas | query | query | }, handler: async (ctx) => { const viajes = await ctx.db.query("viajes").collect(); const activos = viajes.filter((viaje) => !viaje.archivadoEn); return { total: activos.length, pendientes: activos.filter((viaje) => viaje.estado === "PENDIENTE").length, enCurso: activos.filter((viaje) => viaje.estado === "EN_CURSO").length, finalizados: activos.filter((viaje) => viaje.estado === "FINALIZADO").length, cancelados: activos.filter((viaje) => viaje.estado === "CANCELADO").length, |
| viajes.ts | listarConVehiculoYPrecio | query | query | (ver implementacion) |
| viajes.ts | asientosDelViaje | query | query | viajeId: v.id("viajes") }, handler: async (ctx, { viajeId }) => { const viaje = await ctx.db.get(viajeId); if (!viaje) throw new ConvexError("Salida no encontrada."); const vehiculo = viaje.vehiculoId ? await ctx.db.get(viaje.vehiculoId) : null; const [pasajes, tipoVehiculo] = await Promise.all([ ctx.db .query("pasajes") .withIndex("byViaje", (q) => q.eq("viajeId", viajeId)) .collect(), vehiculo ? ctx.db.get(vehiculo.tipoVehiculoId) : null, ]); const ventasAnteriores = viaje.clienteId ? await ct |
| viajes.ts | manifiesto | query | query | id: v.id("viajes") }, handler: async (ctx, { id }) => { const viaje = await ctx.db.get(id); if (!viaje) throw new ConvexError("Viaje no encontrado."); const userId = await getAuthUserId(ctx); const user = userId ? await ctx.db.get(userId) : null; if (user?.role === "vendedor" && viaje.archivadoEn) { throw new ConvexError("No se puede consultar el manifiesto de un viaje archivado."); |

## Consumidores frontend

| Archivo/pagina | Funcion consumida |
|---|---|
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
| src/app/clientes/[id]/page.tsx | api.contratos.urlArchivo |
| src/app/clientes/[id]/page.tsx | api.clientes.obtener |
| src/app/clientes/[id]/page.tsx | api.contratos.contratosPorCliente |
| src/app/clientes/[id]/page.tsx | api.notasFinancieras.porCliente |
| src/app/clientes/[id]/page.tsx | api.interacciones.interaccionesPorCliente |
| src/app/clientes/[id]/page.tsx | api.contratos.crearContrato |
| src/app/clientes/[id]/page.tsx | api.contratos.actualizarContrato |
| src/app/clientes/[id]/page.tsx | api.contratos.eliminarContrato |
| src/app/clientes/[id]/page.tsx | api.notasFinancieras.registrar |
| src/app/clientes/[id]/page.tsx | api.interacciones.registrarInteraccion |
| src/app/clientes/[id]/page.tsx | api.interacciones.actualizarInteraccion |
| src/app/clientes/[id]/page.tsx | api.contratos.obtenerUrlSubida |
| src/app/clientes/[id]/page.tsx | api.contratos.eliminarAdjunto |
| src/app/clientes/[id]/page.tsx | api.contratos.agregarAdjuntos |
| src/app/clientes/[id]/page.tsx | api.clientes.eliminarCliente |
| src/app/clientes/[id]/page.tsx | api.contratos.historialPorContrato |
| src/app/clientes/[id]/page.tsx | api.contratos.adjuntosPorContrato |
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
| src/app/dashboard/page.tsx | api.vehiculos.listar |
| src/app/dashboard/page.tsx | api.facturas_ventas.listarConCliente |
| src/app/dashboard/page.tsx | api.comprobantes_prov.listar |
| src/app/dashboard/page.tsx | api.viajes.listarConNombres |
| src/app/dashboard/page.tsx | api.ordenesCompra.listarConNombres |
| src/app/dashboard/page.tsx | api.facturas_prov.listar |
| src/app/dashboard/page.tsx | api.choferes.listar |
| src/app/dashboard/page.tsx | api.clientes_ventas.listar |
| src/app/dashboard/page.tsx | api.proveedores.listar |
| src/app/depositos/[id]/editar/page.tsx | api.depositos.obtener |
| src/app/depositos/[id]/editar/page.tsx | api.depositos.actualizar |
| src/app/depositos/[id]/editar/page.tsx | api.traspasos.listarPorDeposito |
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
| src/app/facturas-ventas/[id]/page.tsx | api.facturas_ventas.listarConCliente |
| src/app/facturas-ventas/nueva/page.tsx | api.clientes_ventas.listar |
| src/app/facturas-ventas/nueva/page.tsx | api.viajes.listarConVehiculoYPrecio |
| src/app/facturas-ventas/nueva/page.tsx | api.facturas_ventas.ultimoNumeroPorSucursal |
| src/app/facturas-ventas/nueva/page.tsx | api.viajes.asientosDelViaje |
| src/app/facturas-ventas/nueva/page.tsx | api.facturas_ventas.crear |
| src/app/facturas-ventas/nueva/page.tsx | api.clientes_ventas.crear |
| src/app/facturas-ventas/page.tsx | api.facturas_ventas.listarConCliente |
| src/app/facturas-ventas/page.tsx | api.facturas_ventas.estadisticas |
| src/app/facturas-ventas/page.tsx | api.authz.currentUser |
| src/app/mantenimientos/[id]/editar/page.tsx | api.mantenimientos.listar |
| src/app/mantenimientos/[id]/editar/page.tsx | api.vehiculos.listar |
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
| src/app/ventas/page.tsx | api.facturas_ventas.listarConCliente |
| src/app/ventas/page.tsx | api.facturas_ventas.estadisticas |
| src/app/viajes/[id]/manifiesto/page.tsx | api.viajes.manifiesto |
| src/app/viajes/[id]/page.tsx | api.viajes.obtener |
| src/app/viajes/[id]/page.tsx | api.viajes.actualizar |
| src/app/viajes/[id]/page.tsx | api.viajes.archivar |
| src/app/viajes/[id]/page.tsx | api.viajes.historialDeViaje |
| src/app/viajes/[id]/page.tsx | api.choferes.listar |
| src/app/viajes/[id]/page.tsx | api.vehiculos.listar |
| src/app/viajes/nuevo/page.tsx | api.viajes.crear |
| src/app/viajes/nuevo/page.tsx | api.choferes.listar |
| src/app/viajes/nuevo/page.tsx | api.vehiculos.listar |
| src/app/viajes/page.tsx | api.viajes.listarConNombres |
| src/app/viajes/page.tsx | api.viajes.estadisticas |
| src/app/viajes/page.tsx | api.authz.currentUser |
| src/app/viajes/page.tsx | api.viajes.actualizar |
| src/app/viajes/page.tsx | api.viajes.archivar |
| src/app/viajes/page.tsx | api.viajes.restaurar |
| src/components/app-shell.tsx | api.authz.currentUser |
| src/components/login-form.tsx | api.authz.currentUser |
| src/components/login-form.tsx | api.authz.adminSetupStatus |
| src/components/selectores/SelectCategoria.tsx | api.categorias.buscar |
| src/components/selectores/SelectCategoria.tsx | api.categorias.crear |
| src/components/selectores/SelectMarca.tsx | api.marcas.buscar |
| src/components/selectores/SelectMarca.tsx | api.marcas.crear |
| src/components/selectores/SelectMarcaVehiculo.tsx | api.marcas_vehiculos.buscar |
| src/components/selectores/SelectModelo.tsx | api.modelos.buscar |
| src/components/selectores/SelectModelo.tsx | api.modelos.crear |
| src/components/selectores/SelectVehiculo.tsx | api.vehiculos.buscar |

## Relaciones entre tablas (v.id)

```mermaid
erDiagram
  users { }
  seller_invitations { }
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
