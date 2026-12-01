"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import type { PieLabelRenderProps } from "recharts";
import { Truck, TrendingUp, Wallet, DollarSign, AlertTriangle, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

/* 🎨 Paletas */
const COLORS = [
  "#2dd4bf",
  "#60a5fa",
  "#fbbf24",
  "#fb7185",
  "#c4b5fd",
  "#22d3ee",
  "#bef264",
  "#f472b6",
];
const GASTOS_COLORS = [
  "#fb7185",
  "#fbbf24",
  "#60a5fa",
  "#2dd4bf",
  "#c4b5fd",
  "#cbd5e1",
];

type ReportePeriodo = "dia" | "semana" | "mes" | "trimestre" | "personalizado";
type TipoRelacion = "Venta" | "Orden de compra" | "Factura proveedor" | "Comprobante proveedor";
type RelacionOperativa = {
  id: string;
  fecha: string;
  tipo: TipoRelacion;
  documento: string;
  externos: string[];
  internos: string[];
  detalles: string[];
  estado: string;
  monto: number;
  moneda: string;
};

function fechaEnBolivia(valor: string | number | undefined): string {
  if (valor === undefined || valor === "") return "";
  if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "";
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/La_Paz",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fecha);
  const parte = (tipo: string) => partes.find((item) => item.type === tipo)?.value ?? "";
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
}

function moverFecha(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia + dias)).toISOString().slice(0, 10);
}

/* ===========================================
   🔹 DASHBOARD PAGE DINÁMICO
   =========================================== */
export default function DashboardPage() {
  const exportRef = useRef<HTMLDivElement>(null);
  const [exportando, setExportando] = useState(false);
  const [periodoRelaciones, setPeriodoRelaciones] = useState<ReportePeriodo>("mes");
  const [desdePersonalizado, setDesdePersonalizado] = useState(() => fechaEnBolivia(Date.now()));
  const [hastaPersonalizado, setHastaPersonalizado] = useState(() => fechaEnBolivia(Date.now()));
  const [tipoRelacionSeleccionado, setTipoRelacionSeleccionado] = useState("todos");
  const [busquedaRelaciones, setBusquedaRelaciones] = useState("");
  const [paginaRelaciones, setPaginaRelaciones] = useState(0);
  // 🔹 Selector de período (semana | mes | trimestre)
  const [periodo, setPeriodo] = useState<"semana" | "mes" | "trimestre">("mes");
  // 🔹 Selectores por gráfico
  const [periodoBalance, setPeriodoBalance] = useState<"semana" | "mes" | "trimestre">("mes");
  const [periodoGastos, setPeriodoGastos] = useState<"semana" | "mes" | "trimestre">("mes");
  const [periodoRutas, setPeriodoRutas] = useState<"semana" | "mes" | "trimestre">("mes");
  const [periodoIngresosCliente, setPeriodoIngresosCliente] = useState<"semana" | "mes" | "trimestre">("mes");
  const [periodoRankingChoferes, setPeriodoRankingChoferes] = useState<"semana" | "mes" | "trimestre">("mes");
  const [periodoHeatmap, setPeriodoHeatmap] = useState<"semana" | "mes" | "trimestre">("mes");

  // 🔹 Consultas reales desde Convex
  const vehiculosQuery = useQuery(api.vehiculos.listar, {});
  const vehiculos = useMemo(() => vehiculosQuery ?? [], [vehiculosQuery]);
  const facturasQuery = useQuery(api.facturas_ventas.listarConCliente, {});
  const facturas = useMemo(() => facturasQuery ?? [], [facturasQuery]);
  const facturasReales = useMemo(
    () => facturas.filter((factura) => factura.estado !== "PAGADA_SIMULADA"),
    [facturas]
  );
  const comprobantesQuery = useQuery(api.comprobantes_prov.listar, {});
  const comprobantes = useMemo(() => comprobantesQuery ?? [], [comprobantesQuery]);
  const viajesQuery = useQuery(api.viajes.listarConNombres, {});
  const viajes = useMemo(() => viajesQuery ?? [], [viajesQuery]);
  const ordenesCompraQuery = useQuery(api.ordenesCompra.listarConNombres, {});
  const ordenesCompra = useMemo(() => ordenesCompraQuery ?? [], [ordenesCompraQuery]);
  const facturasProveedorQuery = useQuery(api.facturas_prov.listar, {});
  const facturasProveedor = useMemo(() => facturasProveedorQuery ?? [], [facturasProveedorQuery]);
  type ViajeDashboard = (typeof viajes)[number] & {
    chofer_id?: string;
    chofer_nombre?: string;
    chofer?: { id?: string; nombreCompleto?: string; nombre?: string };
    vehiculo_id?: string;
    vehiculo?: { id?: string };
  };
  type FacturaDashboard = (typeof facturasReales)[number] & {
    clienteNombre?: string;
    cliente_nombre?: string;
    clienteDenominacion?: string;
    clienteFantasia?: string;
    cliente?: {
      nombreCompleto?: string;
      razonSocial?: string;
      nombre?: string;
      denominacion?: string;
      fantasia?: string;
    };
  };
  type VehiculoDashboard = (typeof vehiculos)[number] & {
    id?: string;
    alias?: string;
  };

  const rangoRelaciones = useMemo(() => {
    const hoy = fechaEnBolivia(Date.now());
    const fechaActual = new Date(`${hoy}T12:00:00Z`);
    let desde = hoy;
    let hasta = hoy;

    if (periodoRelaciones === "semana") {
      const diaSemana = fechaActual.getUTCDay() || 7;
      desde = moverFecha(hoy, -(diaSemana - 1));
    } else if (periodoRelaciones === "mes") {
      desde = `${hoy.slice(0, 7)}-01`;
    } else if (periodoRelaciones === "trimestre") {
      desde = new Date(
        Date.UTC(fechaActual.getUTCFullYear(), fechaActual.getUTCMonth() - 2, 1)
      ).toISOString().slice(0, 10);
    } else if (periodoRelaciones === "personalizado") {
      desde = desdePersonalizado;
      hasta = hastaPersonalizado;
    }

    return { desde, hasta, valido: Boolean(desde && hasta && desde <= hasta) };
  }, [periodoRelaciones, desdePersonalizado, hastaPersonalizado]);

  const filasRelaciones = useMemo<RelacionOperativa[]>(() => {
    if (!rangoRelaciones.valido) return [];
    const dentroDelRango = (valor: string | number | undefined) => {
      const dia = fechaEnBolivia(valor);
      return dia >= rangoRelaciones.desde && dia <= rangoRelaciones.hasta;
    };
    const viajesPorId = new Map(viajes.map((viaje) => [String(viaje._id), viaje]));
    const ordenesPorId = new Map(ordenesCompra.map((orden) => [String(orden._id), orden]));
    const filas: RelacionOperativa[] = [];

    for (const factura of facturas) {
      if (!dentroDelRango(factura.fecha || factura.creadoEn)) continue;
      const itemsRelacionados = factura.items.map((item) => {
        const viaje = viajesPorId.get(String(item.viajeId));
        const nombrePasajero = item.pasajeroNombre?.trim() || "Pasajero no registrado";
        const parentesco = item.pasajeroParentesco?.trim();
        const ruta = viaje
          ? `${viaje.origen || "Origen no registrado"} → ${viaje.destino || "Destino no registrado"}`
          : item.descripcion || "Viaje no disponible";
        return {
          nombrePasajero,
          chofer: viaje?.choferNombre || "",
          detalle: [
            `${nombrePasajero}${parentesco ? ` · ${parentesco}` : ""}${item.asiento ? ` · asiento ${item.asiento}` : ""}`,
            ruta,
            viaje?.choferNombre ? `Chofer: ${viaje.choferNombre}` : "Chofer no registrado",
            viaje?.vehiculoNombre ? `Bus: ${viaje.vehiculoNombre}` : "Bus no registrado",
          ].join(" · "),
        };
      });
      const choferesRelacionados = [...new Set(
        itemsRelacionados.map((item) => item.chofer).filter(Boolean)
      )];
      filas.push({
        id: String(factura._id),
        fecha: fechaEnBolivia(factura.fecha || factura.creadoEn),
        tipo: "Venta",
        documento: `Factura ${factura.numero || "sin número"}`,
        externos: [
          `Cliente: ${factura.clienteRazonSocial || "No identificado"}`,
          ...[...new Set(itemsRelacionados.map((item) => item.nombrePasajero))].map(
            (nombre) => `Pasajero: ${nombre}`
          ),
        ],
        internos: [
          `Vendedor: ${factura.vendedorNombre || "No registrado"}`,
          ...choferesRelacionados.map((nombre) => `Chofer: ${nombre}`),
        ],
        detalles: itemsRelacionados.length
          ? itemsRelacionados.map((item) => item.detalle)
          : ["Sin detalle de viaje o pasajero"],
        estado: factura.estado,
        monto: factura.total,
        moneda: "BOB",
      });
    }

    for (const orden of ordenesCompra) {
      if (!dentroDelRango(orden.fechaOrden)) continue;
      filas.push({
        id: String(orden._id),
        fecha: fechaEnBolivia(orden.fechaOrden),
        tipo: "Orden de compra",
        documento: `Orden ${orden.numeroOrden}`,
        externos: [`Proveedor: ${orden.proveedorNombre}`],
        internos: ["Responsable: no registrado en la orden"],
        detalles: [`Depósito: ${orden.depositoNombre}`, "Etapa de compra; no sumar como factura pagada"],
        estado: orden.estado,
        monto: orden.totalGeneral,
        moneda: orden.moneda,
      });
    }

    for (const factura of facturasProveedor) {
      if (!dentroDelRango(factura.fechaEmision)) continue;
      const ordenRelacionada = factura.ocId
        ? ordenesPorId.get(String(factura.ocId))
        : undefined;
      filas.push({
        id: String(factura._id),
        fecha: fechaEnBolivia(factura.fechaEmision),
        tipo: "Factura proveedor",
        documento: `Factura ${factura.numeroProveedor}`,
        externos: [`Proveedor: ${factura.proveedorNombre}`],
        internos: ["Responsable: no registrado en la factura"],
        detalles: [
          ordenRelacionada
            ? `Orden relacionada: ${ordenRelacionada.numeroOrden}`
            : "Sin orden de compra relacionada",
          `Saldo: ${new Intl.NumberFormat("es-BO", {
            style: "currency",
            currency: factura.moneda,
          }).format(factura.saldo)}`,
        ],
        estado: factura.estado,
        monto: factura.total,
        moneda: factura.moneda,
      });
    }

    for (const comprobante of comprobantes) {
      if (!dentroDelRango(comprobante.fecha || comprobante.creadoEn)) continue;
      filas.push({
        id: String(comprobante._id),
        fecha: fechaEnBolivia(comprobante.fecha || comprobante.creadoEn),
        tipo: "Comprobante proveedor",
        documento: `Comprobante ${comprobante.letra}-${comprobante.sucursal}-${comprobante.numero}`,
        externos: [`Proveedor: ${comprobante.proveedorNombre || "No identificado"}`],
        internos: ["Responsable: no registrado en el comprobante"],
        detalles: ["Documento del flujo de comprobantes de proveedor"],
        estado: comprobante.estado,
        monto: comprobante.total,
        moneda: "BOB",
      });
    }

    return filas.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.documento.localeCompare(b.documento));
  }, [rangoRelaciones, facturas, viajes, ordenesCompra, facturasProveedor, comprobantes]);

  const filasRelacionesFiltradas = useMemo(() => {
    const busqueda = busquedaRelaciones.trim().toLocaleLowerCase("es");
    return filasRelaciones.filter((fila) => {
      if (tipoRelacionSeleccionado !== "todos" && fila.tipo !== tipoRelacionSeleccionado) {
        return false;
      }
      if (!busqueda) return true;
      return [
        fila.fecha,
        fila.tipo,
        fila.documento,
        fila.externos.join(" "),
        fila.internos.join(" "),
        fila.detalles.join(" "),
        fila.estado,
      ].join(" ").toLocaleLowerCase("es").includes(busqueda);
    });
  }, [filasRelaciones, tipoRelacionSeleccionado, busquedaRelaciones]);

  const totalVentasRelaciones = filasRelaciones
    .filter((fila) => fila.tipo === "Venta")
    .reduce((total, fila) => total + fila.monto, 0);
  const filasProveedorRelaciones = filasRelaciones.filter((fila) => fila.tipo !== "Venta").length;
  const paginasRelaciones = Math.max(1, Math.ceil(filasRelacionesFiltradas.length / 20));
  const paginaRelacionesActual = Math.min(paginaRelaciones, paginasRelaciones - 1);
  const filasPaginaRelaciones = filasRelacionesFiltradas.slice(
    paginaRelacionesActual * 20,
    paginaRelacionesActual * 20 + 20
  );
  const reporteRelacionesCargando = [
    facturasQuery,
    comprobantesQuery,
    viajesQuery,
    ordenesCompraQuery,
    facturasProveedorQuery,
  ].some((resultado) => resultado === undefined);

  useEffect(() => {
    setPaginaRelaciones(0);
  }, [
    periodoRelaciones,
    desdePersonalizado,
    hastaPersonalizado,
    tipoRelacionSeleccionado,
    busquedaRelaciones,
  ]);

  // Tooltips oscuros con contraste para las tarjetas del dashboard.
  const tooltipStyles = {
    contentStyle: { backgroundColor: "#1e293b", border: "1px solid #475569", color: "#f8fafc" },
    labelStyle: { color: "#e7e5e4" },
    itemStyle: { color: "#f5f5f4" },
  } as const;

  const exportarPdf = async () => {
    setExportando(true);
    try {
      // Helper local para crear rango e inRange por período
      const rBalance = rango(periodoBalance);
      const rGastos = rango(periodoGastos);
      const rRutas = rango(periodoRutas);
      const rRanking = rango(periodoRankingChoferes);
      const rIngresos = rango(periodoIngresosCliente);
      const rHeatmap = rango(periodoHeatmap);

      const inRange = (d: string | number, from: Date, to: Date) => {
        const x = new Date(d);
        return x >= from && x < to;
      };

      // Balance diario (según periodoBalance)
      const balance: { fecha: string; ingresos: number; egresos: number; neto: number }[] = [];
      {
        const cursor = new Date(rBalance.from);
        while (cursor < rBalance.to) {
          const key = cursor.toLocaleDateString('es-BO');
          const ingresos = facturasReales
            .filter((f) => f?.creadoEn && inRange(f.creadoEn, rBalance.from, rBalance.to) && new Date(f.creadoEn).toLocaleDateString('es-BO') === key)
            .reduce((a: number, b) => a + (b.total || 0), 0);
          const egresos = comprobantes
            .filter((c) => c?.creadoEn && inRange(c.creadoEn, rBalance.from, rBalance.to) && c.estado === 'PAGADO' && new Date(c.creadoEn).toLocaleDateString('es-BO') === key)
            .reduce((a: number, b) => a + (b.total || 0), 0);
          balance.push({ fecha: key, ingresos, egresos, neto: ingresos - egresos });
          cursor.setDate(cursor.getDate() + 1);
        }
      }

      // Gastos por tipo (según periodoGastos)
      const gastosMap: Record<string, number> = {};
      comprobantes
        .filter((c) => c?.creadoEn && inRange(c.creadoEn, rGastos.from, rGastos.to) && c.estado === 'PAGADO')
        .forEach((c) => {
          const tipo = c.tipoComprobanteNombre || 'Otros';
          gastosMap[tipo] = (gastosMap[tipo] || 0) + (c.total || 0);
        });
      const gastos = Object.entries(gastosMap)
        .map(([nombre, valor]) => ({ nombre, valor }))
        .sort((a, b) => b.valor - a.valor);

      // Rutas (según periodoRutas)
      const rutasAgg: Record<string, number> = {};
      viajes
        .filter((v) => v?.creadoEn && inRange(v.creadoEn, rRutas.from, rRutas.to))
        .forEach((v) => {
          const ruta = `${v.origen} - ${v.destino}`;
          rutasAgg[ruta] = (rutasAgg[ruta] || 0) + 1;
        });
      const rutas = Object.entries(rutasAgg)
        .map(([ruta, cantidadViajes]) => ({ ruta, viajes: cantidadViajes }))
        .sort((a, b) => b.viajes - a.viajes);

      // Ranking (según periodoRankingChoferes)
      const rMap: Record<string, { nombre: string; viajes: number }> = {};
      viajes
        .filter((v) => v?.creadoEn && inRange(v.creadoEn, rRanking.from, rRanking.to))
        .forEach((v) => {
          const viaje = v as ViajeDashboard;
          const id = String(viaje.choferId ?? viaje.chofer_id ?? viaje.chofer?.id ?? 's/n');
          const nombre = viaje.choferNombre || viaje.chofer_nombre || viaje.chofer?.nombreCompleto || viaje.chofer?.nombre || `Chofer ${id.slice(-4)}`;
          if (!rMap[id]) rMap[id] = { nombre, viajes: 0 };
          rMap[id].viajes += 1;
        });
      const ranking = Object.values(rMap).sort((a, b) => b.viajes - a.viajes);

      // Ingresos por cliente (según periodoIngresosCliente)
      const icMap: Record<string, number> = {};
      facturasReales
        .filter((f) => f?.creadoEn && inRange(f.creadoEn, rIngresos.from, rIngresos.to))
        .forEach((f) => {
          const factura = f as FacturaDashboard;
          const nombre = factura.clienteNombre || factura.cliente?.nombreCompleto || factura.cliente?.razonSocial || factura.cliente?.nombre || 'No identificado';
          icMap[nombre] = (icMap[nombre] || 0) + (f.total || 0);
        });
      const ingresosCliente = Object.entries(icMap)
        .map(([nombre, valor]) => ({ nombre, valor }))
        .sort((a, b) => b.valor - a.valor);

      // Heatmap (según periodoHeatmap y vehículo)
      let heatmap: { matrix: number[][]; max: number } | undefined = undefined;
      if (vehiculoHeatmap) {
        const matrix: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
        viajes
          .filter((v) => v?.creadoEn && inRange(v.creadoEn, rHeatmap.from, rHeatmap.to))
          .forEach((v) => {
            const viaje = v as ViajeDashboard;
            const id = String(viaje.vehiculoId ?? viaje.vehiculo_id ?? viaje.vehiculo?.id ?? '');
            if (String(vehiculoHeatmap) !== id) return;
            const d = new Date(v.creadoEn);
            let dow = d.getDay();
            dow = dow === 0 ? 6 : dow - 1;
            const h = d.getHours();
            if (dow >= 0 && dow < 7 && h >= 0 && h < 24) matrix[dow][h]++;
          });
        const max = matrix.flat().reduce((a, b) => Math.max(a, b), 0) || 1;
        heatmap = { matrix, max };
      }

      const { generarReporteTransportePDF } = await import("./_utils/pdfReport");
      await generarReporteTransportePDF({
        balance,
        gastos,
        rutas,
        ranking,
        ingresosCliente,
        heatmap,
        meta: { fecha: new Date().toLocaleDateString('es-BO') },
      });
    } finally {
      setExportando(false);
    }
  };

  /* ========================================================
     📊 CÁLCULOS DINÁMICOS
     ======================================================== */

  // — Helper de rango por período
  const rango = (p: "semana" | "mes" | "trimestre") => {
    const hoy = new Date();
    if (p === "semana") {
      const day = hoy.getDay() || 7; // 1..7, Lunes=1
      const desde = new Date(hoy);
      desde.setDate(hoy.getDate() - (day - 1));
      const hasta = new Date(desde);
      hasta.setDate(desde.getDate() + 7);
      return { from: desde, to: hasta };
    }
    if (p === "mes") {
      const desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      const hasta = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1);
      return { from: desde, to: hasta };
    }
    // últimos 3 meses (incluye mes actual)
    const desde = new Date(hoy.getFullYear(), hoy.getMonth() - 2, 1);
    const hasta = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1);
    return { from: desde, to: hasta };
  };

  // — Rango de fechas según período global (alineado a pro-salud)
  const { from: rangoFrom, to: rangoTo } = useMemo(() => rango(periodo), [periodo]);

  // — Helpers de filtrado por rango
  const enRango = useCallback((d: string | number) => {
    const fecha = new Date(d);
    return fecha >= rangoFrom && fecha < rangoTo;
  }, [rangoFrom, rangoTo]);

  // — Colecciones filtradas por período
  const facturasRango = useMemo(
    () => facturasReales.filter((f) => f?.creadoEn && enRango(f.creadoEn)),
    [facturasReales, enRango]
  );
  const comprobantesRango = useMemo(
    () => comprobantes.filter((c) => c?.creadoEn && enRango(c.creadoEn)),
    [comprobantes, enRango]
  );
  const viajesRango = useMemo(
    () => viajes.filter((v) => v?.creadoEn && enRango(v.creadoEn)),
    [viajes, enRango]
  );

  // — Totales
  const totalFacturado = facturasRango.reduce((a: number, f) => a + (f.total || 0), 0);
  const totalEgresos = comprobantesRango
    .filter((c) => c.estado === "PAGADO")
    .reduce((a: number, c) => a + (c.total || 0), 0);
  const totalGanancia = totalFacturado - totalEgresos;

  const totalVehiculos = vehiculos.length;
  const totalViajes = viajes.length;
  // — Tasa de utilización
  const flotaOperativa = vehiculos.filter((v) => v.estado === "OPERATIVO").length || 0;
  const tasaUtilizacion = totalVehiculos ? Math.round((flotaOperativa / totalVehiculos) * 100) : 0;

  // — Serie temporal (por día) de ingresos / egresos / neto según período (propio del gráfico)
  const balanceTemporal = useMemo(() => {
    const { from, to } = rango(periodoBalance);
    // inicializar todos los días del rango
    const cursor = new Date(from);
    const out: { fecha: string; ingresos: number; egresos: number; neto: number }[] = [];
    const keyOf = (d: Date) => d.toLocaleDateString("es-BO");
    const map: Record<string, number> = {};

    while (cursor < to) {
      const k = keyOf(cursor);
      map[k] = out.length;
      out.push({ fecha: k, ingresos: 0, egresos: 0, neto: 0 });
      cursor.setDate(cursor.getDate() + 1);
    }

    const add = (fecha: number | string, tipo: "ingresos" | "egresos", total: number) => {
      const d = new Date(fecha);
      const k = keyOf(d);
      const idx = map[k];
      if (idx !== undefined) {
        out[idx][tipo] += total;
      }
    };
    facturasReales
      .filter((f) => f?.creadoEn && new Date(f.creadoEn) >= from && new Date(f.creadoEn) < to)
      .forEach((f) => add(f.creadoEn, "ingresos", f.total || 0));
    comprobantes
      .filter((c) => c?.creadoEn && new Date(c.creadoEn) >= from && new Date(c.creadoEn) < to)
      .filter((c) => c.estado === "PAGADO")
      .forEach((c) => add(c.creadoEn, "egresos", c.total || 0));

    out.forEach((d) => (d.neto = d.ingresos - d.egresos));
    return out;
  }, [facturasReales, comprobantes, periodoBalance]);

  // — Líneas visibles en el gráfico (ingresos, egresos, neto)
  const [lineasVisibles, setLineasVisibles] = useState<{
    ingresos: boolean;
    egresos: boolean;
    neto: boolean;
  }>({ ingresos: true, egresos: true, neto: true });

  // — Dominio + ticks del eje Y con paso fijo de 500.000
  const { yDomainFixed, yTicksFixed } = useMemo(() => {
    const step = 500_000;
    const valores: number[] = [];
    for (const d of balanceTemporal) {
      if (lineasVisibles.ingresos) valores.push(d.ingresos);
      if (lineasVisibles.egresos) valores.push(d.egresos);
      if (lineasVisibles.neto) valores.push(d.neto);
    }
    let min = 0;
    let max = 0;
    if (valores.length) {
      min = Math.min(...valores);
      max = Math.max(...valores);
    }
    if (min === max) {
      // expandir simétricamente alrededor del valor para que se vea la línea
      min = min - step;
      max = max + step;
    }
    const niceMin = Math.floor(min / step) * step;
    let niceMax = Math.ceil(max / step) * step;
    if (niceMin === niceMax) niceMax = niceMin + step;
    const ticks: number[] = [];
    for (let t = niceMin; t <= niceMax; t += step) ticks.push(t);
    return { yDomainFixed: [niceMin, niceMax] as [number, number], yTicksFixed: ticks };
  }, [balanceTemporal, lineasVisibles]);

  // — Distribución de gastos (dinámica desde tipo de comprobante)
  const gastosDistribucion = useMemo(() => {
    const { from, to } = rango(periodoGastos);
    const agrupado: Record<string, number> = {};
    comprobantes
      .filter((c) => c?.creadoEn && new Date(c.creadoEn) >= from && new Date(c.creadoEn) < to)
      .filter((c) => c.estado === "PAGADO")
      .forEach((c) => {
        const tipo = c.tipoComprobanteNombre || "Otros";
        agrupado[tipo] = (agrupado[tipo] || 0) + (c.total || 0);
      });
    return Object.entries(agrupado).map(([nombre, valor]) => ({ nombre, valor }));
  }, [comprobantes, periodoGastos]);

  // — Distribución de ingresos por cliente (periodo seleccionado)
  const ingresosPorCliente = useMemo(() => {
    const { from, to } = rango(periodoIngresosCliente);
    const pickNombre = (f: FacturaDashboard) => {
      const candidatos = [
        f.clienteNombre,
        f.cliente_nombre,
        f.clienteRazonSocial,
        f.clienteDenominacion,
        f.clienteFantasia,
        f.cliente?.nombreCompleto,
        f.cliente?.razonSocial,
        f.cliente?.denominacion,
        f.cliente?.fantasia,
        f.cliente?.nombre,
      ].filter(
        (v): v is string => typeof v === "string" && v.trim().length > 0
      );
      if (candidatos.length) return candidatos[0];
      if (f.clienteId) return `Cliente ${String(f.clienteId).slice(-4)}`;
      return "No identificado";
    };
    const map: Record<string, number> = {};
    facturasReales
      .filter((f) => f?.creadoEn && new Date(f.creadoEn) >= from && new Date(f.creadoEn) < to)
      .forEach((f) => {
      const nombre = pickNombre(f);
      const total = Number(f.total || 0);
      map[nombre] = (map[nombre] || 0) + total;
    });
    const pares = Object.entries(map)
      .map(([nombre, valor]) => ({ nombre, valor }))
      .sort((a, b) => b.valor - a.valor);

    // Top N + Otros
    const TOP = 7;
    const top = pares.slice(0, TOP);
    const resto = pares.slice(TOP);
    const otrosTotal = resto.reduce((a, r) => a + r.valor, 0);
    return otrosTotal > 0 ? [...top, { nombre: "Otros", valor: otrosTotal }] : top;
  }, [facturasReales, periodoIngresosCliente]);

  const ingresosPorClienteTotal = useMemo(
    () => ingresosPorCliente.reduce((a, i) => a + (i.valor || 0), 0),
    [ingresosPorCliente]
  );

  // — Cantidad de salidas por ruta
  const rendimientoRutas = useMemo(() => {
    const { from, to } = rango(periodoRutas);
    const agrupado: Record<string, number> = {};
    viajes
      .filter((v) => v?.creadoEn && new Date(v.creadoEn) >= from && new Date(v.creadoEn) < to)
      .forEach((v) => {
        const ruta = `${v.origen} - ${v.destino}`;
        agrupado[ruta] = (agrupado[ruta] || 0) + 1;
      });
    return Object.entries(agrupado)
      .map(([ruta, cantidadViajes]) => ({ ruta, viajes: cantidadViajes }))
      .sort((a, b) => b.viajes - a.viajes);
  }, [viajes, periodoRutas]);

  // — Ranking de choferes por cantidad de viajes
  const rankingChoferes = useMemo(() => {
    const { from, to } = rango(periodoRankingChoferes);
    const map: Record<string, { nombre: string; viajes: number }> = {};
    viajes
      .filter((v) => v?.creadoEn && new Date(v.creadoEn) >= from && new Date(v.creadoEn) < to)
      .forEach((v) => {
      const viaje = v as ViajeDashboard;
      const id = String(viaje.choferId ?? viaje.chofer_id ?? viaje.chofer?.id ?? "s/n");
      const nombre =
        viaje.choferNombre || viaje.chofer_nombre || viaje.chofer?.nombreCompleto || viaje.chofer?.nombre || `Chofer ${id.slice(-4)}`;
      if (!map[id]) map[id] = { nombre, viajes: 0 };
      map[id].viajes += 1;
    });
    return Object.values(map)
      .sort((a, b) => b.viajes - a.viajes)
      .slice(0, 10);
  }, [viajes, periodoRankingChoferes]);

  // — Selección de vehículo para heatmap
  const [vehiculoHeatmap, setVehiculoHeatmap] = useState<string>("");

  // — Heatmap de utilización (día x hora, usando fecha creación del viaje)
  const heatmapUtilizacion = useMemo(() => {
    const { from, to } = rango(periodoHeatmap);
    const vehIdSel = vehiculoHeatmap ? String(vehiculoHeatmap) : "";
    const viajesFiltrados = vehIdSel
      ? viajes
          .filter((v) => v?.creadoEn && new Date(v.creadoEn) >= from && new Date(v.creadoEn) < to)
          .filter((v) => {
          const viaje = v as ViajeDashboard;
          const id = String(viaje.vehiculoId ?? viaje.vehiculo_id ?? viaje.vehiculo?.id ?? "");
          return id === vehIdSel;
        })
      : [];
    const matrix: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
    viajesFiltrados.forEach((v) => {
      const d = new Date(v.creadoEn);
      // 0=domingo...6=sábado -> convertimos a 0=Lunes..6=Domingo
      let dow = d.getDay();
      dow = dow === 0 ? 6 : dow - 1;
      const hour = d.getHours();
      if (dow >= 0 && dow < 7 && hour >= 0 && hour < 24) matrix[dow][hour]++;
    });
    const max = matrix.flat().reduce((a, b) => Math.max(a, b), 0) || 1;
    return { matrix, max };
  }, [viajes, vehiculoHeatmap, periodoHeatmap]);

  // — Resumen del heatmap (sumas por día y por hora)
  const heatmapResumen = useMemo(() => {
    const days = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;
    const daySums = heatmapUtilizacion.matrix.map((row) => row.reduce((a, b) => a + b, 0));
    const hourSums = Array.from({ length: 24 }, (_, h) =>
      heatmapUtilizacion.matrix.reduce((a, row) => a + row[h], 0)
    );
    const total = daySums.reduce((a, b) => a + b, 0);
    const topDias = daySums
      .map((v, i) => ({ dia: days[i], valor: v }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 5);
    const topHoras = hourSums
      .map((v, i) => ({ hora: i, valor: v }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 5);
    return { daySums, hourSums, total, topDias, topHoras };
  }, [heatmapUtilizacion]);

  // — Hover/click info en el heatmap
  const [hmInfo, setHmInfo] = useState<{ dia: string; hora: number; valor: number } | null>(null);

  // — Últimos viajes
  const ultimosViajes = useMemo(
    () =>
      [...viajesRango]
        .sort((a, b) => (b.creadoEn || 0) - (a.creadoEn || 0))
        .slice(0, 5),
    [viajesRango]
  );

  // — Alertas dinámicas (sin tabla extra)
  const hoyIso = new Date().toISOString();
  const alertasActivas = useMemo(() => {
    const out: { descripcion: string; prioridad: "ALTA" | "MEDIA" | "BAJA"; fecha: string }[] = [];

    // Vehículos fuera de servicio o en mantenimiento
    vehiculos
      .filter((v) => v.estado && v.estado !== "OPERATIVO")
      .forEach((v) =>
        out.push({
          descripcion: `Vehículo "${v.nombre}" en estado: ${v.estado}`,
          prioridad: v.estado === "MANTENIMIENTO" ? "MEDIA" : "ALTA",
          fecha: new Date(v.actualizadoEn || v.creadoEn || Date.now()).toLocaleDateString("es-BO"),
        })
      );

    // Comprobantes proveedor vencidos (si 'fecha' < hoy y no pagado)
    comprobantes
      .filter((c) => c.estado !== "PAGADO" && c.fecha && c.fecha < hoyIso)
      .forEach((c) =>
        out.push({
          descripcion: `Comprobante prov. ${c.letra}-${c.sucursal}-${c.numero} vencido`,
          prioridad: "ALTA",
          fecha: new Date(c.fecha).toLocaleDateString("es-BO"),
        })
      );

    return out.slice(0, 5);
  }, [vehiculos, comprobantes, hoyIso]);

  /* ========================================================
     🧭 RENDERIZADO
     ======================================================== */
  return (
    <main className="min-h-screen bg-[#faf9f7] text-[#292524] p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-baseline md:justify-between">
        <h1 className="text-3xl font-bold text-[#c62828] tracking-tight">Dashboard Ejecutivo</h1>
        <div className="flex items-baseline gap-4">
          <button
            onClick={exportarPdf}
            disabled={exportando}
            className="rounded-full bg-[#c62828] text-white hover:bg-[#9f1d1d] disabled:opacity-60 px-4 h-8 text-sm"
          >
            {exportando ? "Exportando…" : "Exportar PDF"}
          </button>
          <div className="flex items-baseline gap-2">
            <span className="text-sm text-stone-600">Período</span>
            <select
              value={periodo}
              onChange={(e) =>
                setPeriodo(e.target.value as "semana" | "mes" | "trimestre")
              }
              className="bg-[#0f1c20] border border-[#607780] rounded-full px-3 h-8 text-sm text-stone-100 shadow-inner hover:border-[#8aa2aa] focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            >
              <option value="semana">Semana actual</option>
              <option value="mes">Mes actual</option>
              <option value="trimestre">Últimos 3 meses</option>
            </select>
          </div>
          <span className="hidden md:block h-4 w-px bg-[#143337]" />
          <p className="text-xs md:text-sm text-stone-600 whitespace-nowrap leading-none">
            Última actualización: {new Date().toLocaleDateString("es-BO")}
          </p>
        </div>
      </div>

      {/* Contenido exportable */}
      <div ref={exportRef} data-export className="space-y-8">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-6">
        <KpiCard title="Vehículos" value={totalVehiculos} icon={<Truck />} />
        <KpiCard title="Viajes" value={totalViajes} icon={<TrendingUp />} />
        <KpiCard title="Facturación total" value={`Bs ${totalFacturado.toLocaleString("es-BO")}`} icon={<DollarSign />} />
        <KpiCard title="Egresos pagados" value={`Bs ${totalEgresos.toLocaleString("es-BO")}`} icon={<Wallet />} color="red" />
        <KpiCard
          title="Ganancia neta"
          value={`Bs ${totalGanancia.toLocaleString("es-BO")}`}
          icon={<BarChart3 />}
          color={totalGanancia >= 0 ? "green" : "red"}
        />
        <KpiCard title="Tasa de utilización" value={`${tasaUtilizacion}%`} icon={<Truck />} />
      </div>

      <Card className="bg-[#172a30] border border-[#425b64] rounded-2xl">
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-1">
            <CardTitle className="text-red-200 text-xl">Relaciones operativas y comerciales</CardTitle>
            <p className="text-sm text-stone-200">
              Consulta por periodo quién participó en cada venta, viaje, compra y documento de proveedor.
            </p>
            <p className="text-xs text-stone-300">
              Órdenes y facturas de una misma compra se muestran como etapas separadas; sus montos no se consolidan para evitar duplicidades.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <label className="flex flex-col gap-1 text-sm font-medium text-stone-100">
              Periodo
              <select
                value={periodoRelaciones}
                onChange={(event) => setPeriodoRelaciones(event.target.value as ReportePeriodo)}
                className="h-10 rounded-lg border border-[#607780] bg-[#0f1c20] px-3 text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
              >
                <option value="dia">Hoy</option>
                <option value="semana">Semana actual</option>
                <option value="mes">Mes actual</option>
                <option value="trimestre">Últimos 3 meses</option>
                <option value="personalizado">Rango personalizado</option>
              </select>
            </label>
            {periodoRelaciones === "personalizado" ? (
              <>
                <label className="flex flex-col gap-1 text-sm font-medium text-stone-100">
                  Desde
                  <input
                    type="date"
                    value={desdePersonalizado}
                    onChange={(event) => setDesdePersonalizado(event.target.value)}
                    className="h-10 rounded-lg border border-[#607780] bg-[#0f1c20] px-3 text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-stone-100">
                  Hasta
                  <input
                    type="date"
                    value={hastaPersonalizado}
                    onChange={(event) => setHastaPersonalizado(event.target.value)}
                    className="h-10 rounded-lg border border-[#607780] bg-[#0f1c20] px-3 text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
                  />
                </label>
              </>
            ) : null}
            <label className="flex flex-col gap-1 text-sm font-medium text-stone-100">
              Tipo de registro
              <select
                value={tipoRelacionSeleccionado}
                onChange={(event) => setTipoRelacionSeleccionado(event.target.value)}
                className="h-10 rounded-lg border border-[#607780] bg-[#0f1c20] px-3 text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
              >
                <option value="todos">Todos</option>
                <option value="Venta">Ventas</option>
                <option value="Orden de compra">Órdenes de compra</option>
                <option value="Factura proveedor">Facturas de proveedor</option>
                <option value="Comprobante proveedor">Comprobantes de proveedor</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-stone-100 sm:col-span-2 xl:col-span-4">
              Buscar participante, documento, ruta o estado
              <input
                type="search"
                value={busquedaRelaciones}
                onChange={(event) => setBusquedaRelaciones(event.target.value)}
                placeholder="Ej.: pasajero, vendedor, proveedor, ruta..."
                className="h-10 rounded-lg border border-[#607780] bg-[#0f1c20] px-3 text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-red-300"
              />
            </label>
          </div>
          <p className="text-sm font-medium text-stone-200">
            Periodo aplicado: {rangoRelaciones.desde || "—"} al {rangoRelaciones.hasta || "—"}
            {!rangoRelaciones.valido ? " · El rango de fechas no es válido." : ""}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#607780] bg-[#172a30] p-4">
              <p className="text-sm text-stone-300">Facturas de venta</p>
              <p className="mt-1 text-xl font-semibold text-white">
                {filasRelaciones.filter((fila) => fila.tipo === "Venta").length}
              </p>
              <p className="mt-1 text-sm font-medium text-teal-200">
                {new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB" }).format(totalVentasRelaciones)}
              </p>
            </div>
            <div className="rounded-xl border border-[#607780] bg-[#172a30] p-4">
              <p className="text-sm text-stone-300">Registros de compras y proveedores</p>
              <p className="mt-1 text-xl font-semibold text-white">{filasProveedorRelaciones}</p>
              <p className="mt-1 text-sm text-stone-200">Órdenes y documentos diferenciados por etapa</p>
            </div>
            <div className="rounded-xl border border-[#607780] bg-[#172a30] p-4">
              <p className="text-sm text-stone-300">Registros en el periodo</p>
              <p className="mt-1 text-xl font-semibold text-white">{filasRelaciones.length}</p>
              <p className="mt-1 text-sm text-stone-200">Mostrando {filasRelacionesFiltradas.length} tras los filtros</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#425b64]">
            <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
              <thead className="bg-[#263c43] text-stone-100">
                <tr>
                  <th scope="col" className="px-3 py-3">Fecha</th>
                  <th scope="col" className="px-3 py-3">Tipo / documento</th>
                  <th scope="col" className="px-3 py-3">Participantes externos</th>
                  <th scope="col" className="px-3 py-3">Personal interno</th>
                  <th scope="col" className="px-3 py-3">Relación / operación</th>
                  <th scope="col" className="px-3 py-3">Estado</th>
                  <th scope="col" className="px-3 py-3 text-right">Monto</th>
                </tr>
              </thead>
              <tbody>
                {reporteRelacionesCargando ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-stone-200">Cargando relaciones y documentos...</td>
                  </tr>
                ) : filasPaginaRelaciones.length ? (
                  filasPaginaRelaciones.map((fila, indice) => (
                    <tr
                      key={`${fila.tipo}-${fila.id}`}
                      className={`${indice % 2 === 0 ? "bg-[#14262c]" : "bg-[#192d34]"} border-t border-[#425b64] align-top text-stone-100`}
                    >
                      <td className="whitespace-nowrap px-3 py-3 font-medium">
                        {fila.fecha
                          ? new Date(`${fila.fecha}T12:00:00-04:00`).toLocaleDateString("es-BO", { timeZone: "America/La_Paz" })
                          : "Fecha no registrada"}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-white">{fila.tipo}</p>
                        <p className="mt-1 break-words text-stone-200">{fila.documento}</p>
                      </td>
                      <td className="px-3 py-3">
                        {fila.externos.map((participante) => (
                          <p key={participante} className="mb-1 last:mb-0">{participante}</p>
                        ))}
                      </td>
                      <td className="px-3 py-3">
                        {fila.internos.map((participante) => (
                          <p key={participante} className="mb-1 last:mb-0">{participante}</p>
                        ))}
                      </td>
                      <td className="max-w-sm px-3 py-3">
                        {fila.detalles.map((detalle) => (
                          <p key={detalle} className="mb-1 last:mb-0 text-stone-200">{detalle}</p>
                        ))}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          ["PAGADA", "PAGADO", "CERRADA"].includes(fila.estado)
                            ? "bg-emerald-100 text-emerald-900"
                            : ["ANULADA", "ANULADO", "CANCELADA"].includes(fila.estado)
                              ? "bg-rose-100 text-rose-900"
                              : "bg-amber-100 text-amber-950"
                        }`}>
                          {fila.estado}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-white">
                        {new Intl.NumberFormat("es-BO", {
                          style: "currency",
                          currency: fila.moneda,
                        }).format(fila.monto)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-stone-200">
                      No hay registros para el periodo y los filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 text-sm text-stone-200">
            <span>
              Página {paginaRelacionesActual + 1} de {paginasRelaciones} · {filasRelacionesFiltradas.length} registros
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPaginaRelaciones((pagina) => Math.max(0, pagina - 1))}
                disabled={paginaRelacionesActual === 0}
                className="rounded-lg border border-[#607780] px-3 py-2 font-medium text-white hover:bg-[#263c43] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setPaginaRelaciones((pagina) => Math.min(paginasRelaciones - 1, pagina + 1))}
                disabled={paginaRelacionesActual >= paginasRelaciones - 1}
                className="rounded-lg border border-[#607780] px-3 py-2 font-medium text-white hover:bg-[#263c43] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Siguiente
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Balance temporal (según período) */}
      <Card className="bg-[#172a30] border border-[#425b64] rounded-2xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-red-300">Balance financiero</CardTitle>
            <select
              value={periodoBalance}
              onChange={(e) =>
                setPeriodoBalance(e.target.value as "semana" | "mes" | "trimestre")
              }
              className="bg-[#0f1c20] border border-[#607780] rounded-full px-3 h-8 text-sm text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
            >
              <option value="semana">Semana actual</option>
              <option value="mes">Mes actual</option>
              <option value="trimestre">Últimos 3 meses</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="h-80">
          {/* Filtros de series */}
          <div className="flex gap-2 mb-3">
            {([
              { key: "ingresos", label: "Facturación total", color: "#14b8a6" },
              { key: "egresos", label: "Egresos", color: "#f97316" },
              { key: "neto", label: "Ganancia neta", color: "#60a5fa" },
            ] as const).map(({ key, label, color }) => (
              <button
                key={key}
                onClick={() =>
                  setLineasVisibles((p) => ({ ...p, [key]: !p[key] }))
                }
                className={`px-3 py-1.5 text-sm rounded-lg border transition ${
                  lineasVisibles[key]
                    ? "bg-[#0f2c2e]"
                    : "bg-transparent opacity-60"
                }`}
                style={{ borderColor: color, color }}
              >
                {label}
              </button>
            ))}
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={balanceTemporal} id="chart-balance">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="fecha" stroke="#cbd5e1" />
              <YAxis
                stroke="#cbd5e1"
                domain={yDomainFixed}
                ticks={yTicksFixed}
                allowDecimals={false}
                width={90}
                tickMargin={8}
                tickFormatter={(v) =>
                  `Bs ${Number(v).toLocaleString("es-BO", { maximumFractionDigits: 0 })}`
                }
              />
              <Tooltip
                contentStyle={tooltipStyles.contentStyle}
                labelStyle={tooltipStyles.labelStyle}
                itemStyle={tooltipStyles.itemStyle}
                formatter={(value) =>
                  Number(value).toLocaleString("es-BO", {
                    style: "currency",
                    currency: "BOB",
                    maximumFractionDigits: 0,
                  })
                }
              />
              {lineasVisibles.ingresos && (
                <Line type="monotone" dataKey="ingresos" stroke="#14b8a6" strokeWidth={2.5} dot={false} />
              )}
              {lineasVisibles.egresos && (
                <Line type="monotone" dataKey="egresos" stroke="#f97316" strokeWidth={2.5} dot={false} />
              )}
              {lineasVisibles.neto && (
                <Line type="monotone" dataKey="neto" stroke="#60a5fa" strokeWidth={2.5} dot={false} />
              )}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Gastos y rutas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribución de gastos */}
        <Card className="bg-[#172a30] border border-[#425b64] rounded-2xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-red-300">Distribución de gastos</CardTitle>
            <select
              value={periodoGastos}
              onChange={(e) =>
                setPeriodoGastos(e.target.value as "semana" | "mes" | "trimestre")
              }
              className="bg-[#0f1c20] border border-[#607780] rounded-full px-3 h-8 text-sm text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
            >
              <option value="semana">Semana actual</option>
              <option value="mes">Mes actual</option>
              <option value="trimestre">Últimos 3 meses</option>
            </select>
          </div>
        </CardHeader>
          <CardContent className="h-72 flex justify-center items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart id="chart-gastos">
                <Pie
                  data={gastosDistribucion}
                  dataKey="valor"
                  nameKey="nombre"
                  outerRadius={100}
                  label={renderGastoLabel}
                >
                  {gastosDistribucion.map((_, i) => (
                    <Cell key={i} fill={GASTOS_COLORS[i % GASTOS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={tooltipStyles.contentStyle}
                  labelStyle={tooltipStyles.labelStyle}
                  itemStyle={tooltipStyles.itemStyle}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Salidas por ruta */}
        <Card className="bg-[#172a30] border border-[#425b64] rounded-2xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-red-300">Salidas por ruta</CardTitle>
            <select
              value={periodoRutas}
              onChange={(e) =>
                setPeriodoRutas(e.target.value as "semana" | "mes" | "trimestre")
              }
              className="bg-[#0f1c20] border border-[#607780] rounded-full px-3 h-8 text-sm text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
            >
              <option value="semana">Semana actual</option>
              <option value="mes">Mes actual</option>
              <option value="trimestre">Últimos 3 meses</option>
            </select>
          </div>
        </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rendimientoRutas} id="chart-rutas">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="ruta" stroke="#cbd5e1" />
                <YAxis stroke="#cbd5e1" />
                <Tooltip
                  contentStyle={tooltipStyles.contentStyle}
                  labelStyle={tooltipStyles.labelStyle}
                  itemStyle={tooltipStyles.itemStyle}
                />
                <Bar dataKey="viajes" name="Viajes" fill="#0f766e" radius={6} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Ranking de choferes */}
      <Card className="bg-[#172a30] border border-[#425b64] rounded-2xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-red-300">Ranking de choferes</CardTitle>
            <select
              value={periodoRankingChoferes}
              onChange={(e) =>
                setPeriodoRankingChoferes(e.target.value as "semana" | "mes" | "trimestre")
              }
              className="bg-[#0f1c20] border border-[#607780] rounded-full px-3 h-8 text-sm text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
            >
              <option value="semana">Semana actual</option>
              <option value="mes">Mes actual</option>
              <option value="trimestre">Últimos 3 meses</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rankingChoferes} layout="vertical" margin={{ left: 80 }} id="chart-ranking">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis type="number" stroke="#cbd5e1" />
              <YAxis type="category" dataKey="nombre" stroke="#cbd5e1" width={120} />
              <Tooltip
                contentStyle={tooltipStyles.contentStyle}
                labelStyle={tooltipStyles.labelStyle}
                itemStyle={tooltipStyles.itemStyle}
                formatter={(value) => Number(value)}
              />
              <Bar dataKey="viajes" name="Viajes" fill="#2563eb" radius={6} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Heatmap de utilización */}
      <Card className="bg-[#172a30] border border-[#425b64] rounded-2xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-red-300">Mapa de calor de vehículos</CardTitle>
            <div className="flex items-center gap-2">
              <select
                value={periodoHeatmap}
                onChange={(e) =>
                  setPeriodoHeatmap(e.target.value as "semana" | "mes" | "trimestre")
                }
                className="bg-[#0f1c20] border border-[#607780] rounded-full px-3 h-8 text-sm text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
              >
                <option value="semana">Semana actual</option>
                <option value="mes">Mes actual</option>
                <option value="trimestre">Últimos 3 meses</option>
              </select>
              <span className="text-sm text-stone-300">Vehículo</span>
              <select
                value={vehiculoHeatmap}
                onChange={(e) => setVehiculoHeatmap(e.target.value)}
                className="bg-[#0f1c20] border border-[#607780] rounded-full px-3 h-8 text-sm text-stone-100 shadow-inner hover:border-[#8aa2aa] focus:outline-none focus:ring-2 focus:ring-[#c62828]"
              >
                <option value="">Seleccionar…</option>
                {vehiculos.map((v) => {
                  const vehicle = v as VehiculoDashboard;
                  return (
                    <option
                      key={String(vehicle._id || vehicle.id)}
                      value={String(vehicle._id || vehicle.id)}
                    >
                      {vehicle.nombre ||
                        vehicle.patente ||
                        vehicle.alias ||
                        `Vehículo ${String(vehicle._id || vehicle.id).slice(-4)}`}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="min-w-[720px]">
              <div className="mb-2 text-sm text-stone-300 min-h-5">
                {hmInfo ? (
                  <span>
                    {hmInfo.dia} {hmInfo.hora}:00 — {hmInfo.valor} {hmInfo.valor === 1 ? "viaje" : "viajes"}
                  </span>
                ) : (
                  <span className="text-stone-400">Pasa el mouse o haz click en una celda</span>
                )}
              </div>
              <div className="grid grid-cols-[80px_repeat(24,1fr)] gap-1">
                <div></div>
                {Array.from({ length: 24 }).map((_, h) => (
                  <div key={h} className="text-center text-xs text-stone-300">{h}</div>
                ))}
                {(["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const).map((dLabel, dIdx) => (
                  <div key={`row-${dIdx}`} className="contents">
                    <div className="text-right pr-2 text-xs text-stone-300 flex items-center justify-end">
                      {dLabel}
                    </div>
                    {Array.from({ length: 24 }).map((_, h) => {
                      const c = heatmapUtilizacion.matrix[dIdx][h];
                      const pct = c / heatmapUtilizacion.max;
                      const bg = `rgba(0, 184, 169, ${0.1 + pct * 0.9})`;
                      return (
                        <button
                          key={`c-${dIdx}-${h}`}
                          onMouseEnter={() => setHmInfo({ dia: dLabel, hora: h, valor: c })}
                          onFocus={() => setHmInfo({ dia: dLabel, hora: h, valor: c })}
                          onClick={() => setHmInfo({ dia: dLabel, hora: h, valor: c })}
                          title={`${dLabel} ${h}:00 — ${c} viajes`}
                          className="h-6 rounded-sm focus:outline-none"
                          style={{ backgroundColor: bg }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs text-stone-300">
                <span>Menor</span>
                <div className="h-3 w-16 rounded" style={{ background: "linear-gradient(to right, rgba(0,184,169,0.1), rgba(0,184,169,1))" }} />
                <span>Mayor</span>
              </div>
              {!vehiculoHeatmap && (
                <p className="mt-2 text-xs text-yellow-400">Selecciona un vehículo para ver su utilización.</p>
              )}
              {vehiculoHeatmap && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-stone-300 mb-2">Top días</p>
                    <table className="w-full text-sm">
                      <tbody>
                        {heatmapResumen.topDias.map((d, i) => (
                          <tr key={i} className="border-t border-[#1a2b2e]">
                            <td className="py-1 text-stone-300">{d.dia}</td>
                            <td className="py-1 text-right text-stone-100">{d.valor}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <p className="text-sm text-stone-300 mb-2">Top horas</p>
                    <table className="w-full text-sm">
                      <tbody>
                        {heatmapResumen.topHoras.map((h, i) => (
                          <tr key={i} className="border-t border-[#1a2b2e]">
                            <td className="py-1 text-stone-300">{h.hora}:00</td>
                            <td className="py-1 text-right text-stone-100">{h.valor}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <p className="text-sm text-stone-300 mb-2">Totales</p>
                    <div className="text-sm text-stone-100">Viajes en período: {heatmapResumen.total}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Distribución de ingresos por cliente */}
      <Card className="bg-[#172a30] border border-[#425b64] rounded-2xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-red-300">Distribución de ingresos por cliente</CardTitle>
            <select
              value={periodoIngresosCliente}
              onChange={(e) =>
                setPeriodoIngresosCliente(e.target.value as "semana" | "mes" | "trimestre")
              }
              className="bg-[#0f1c20] border border-[#607780] rounded-full px-3 h-8 text-sm text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-300"
            >
              <option value="semana">Semana actual</option>
              <option value="mes">Mes actual</option>
              <option value="trimestre">Últimos 3 meses</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart id="chart-ingresos">
                  <Pie
                    data={ingresosPorCliente}
                    dataKey="valor"
                    nameKey="nombre"
                    outerRadius={110}
                    label={({ name, percent }) =>
                      `${String(name ?? "")}: ${(Number(percent ?? 0) * 100).toFixed(1)}%`
                    }
                  >
                    {ingresosPorCliente.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyles.contentStyle}
                    labelStyle={tooltipStyles.labelStyle}
                    itemStyle={tooltipStyles.itemStyle}
                    formatter={(value, name) => [
                      `Bs ${Number(value).toLocaleString("es-BO", { maximumFractionDigits: 0 })}`,
                      name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-stone-300">
                    <th className="text-left pb-2">Cliente</th>
                    <th className="text-right pb-2">Monto</th>
                    <th className="text-right pb-2">%</th>
                  </tr>
                </thead>
                <tbody>
                  {ingresosPorCliente.map((item, idx) => {
                    const pct = ingresosPorClienteTotal
                      ? (item.valor / ingresosPorClienteTotal) * 100
                      : 0;
                    return (
                      <tr key={idx} className="border-t border-[#1a2b2e] hover:bg-[#102528]">
                        <td className="py-2 pr-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-block w-3 h-3 rounded-sm"
                              style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                            />
                            <span className="text-stone-100">{item.nombre}</span>
                          </div>
                        </td>
                        <td className="py-2 text-right text-stone-100">
                          {`Bs ${Number(item.valor).toLocaleString("es-BO", { maximumFractionDigits: 0 })}`}
                        </td>
                        <td className="py-2 text-right text-stone-100">{pct.toFixed(1)}%</td>
                      </tr>
                    );
                  })}
                  <tr className="border-t border-[#1a2b2e]">
                    <td className="py-2 text-[#a7c7c9]">Total</td>
                    <td className="py-2 text-right text-[#a7c7c9]">
                      {`Bs ${Number(ingresosPorClienteTotal).toLocaleString("es-BO", { maximumFractionDigits: 0 })}`}
                    </td>
                    <td className="py-2 text-right text-[#a7c7c9]">100%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alertas */}
      <Card className="bg-[#172a30] border border-[#425b64] rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-300">
            <AlertTriangle className="text-yellow-400" /> Alertas operativas
          </CardTitle>
        </CardHeader>
        <CardContent>
          {alertasActivas.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#1a2b2e] text-stone-300">
                  <th className="text-left py-2">Descripción</th>
                  <th>Prioridad</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {alertasActivas.map((a, i) => (
                  <tr key={i} className="border-b border-[#425b64] hover:bg-[#263c43]">
                    <td>{a.descripcion}</td>
                    <td className={`${a.prioridad === "ALTA" ? "text-red-400" : a.prioridad === "MEDIA" ? "text-yellow-400" : "text-green-400" } font-semibold`}>
                      {a.prioridad}
                    </td>
                    <td>{a.fecha}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-stone-300">Sin alertas registradas.</p>
          )}
        </CardContent>
      </Card>

      {/* Últimos viajes */}
      {/* Últimos viajes */}
<Card className="bg-[#172a30] border border-[#425b64] rounded-2xl shadow-lg">
  <CardHeader className="flex flex-row items-center justify-between pb-3">
    <CardTitle className="text-red-300 flex items-center gap-2">
      <Truck className="w-5 h-5 text-red-300" />
      Últimos viajes
    </CardTitle>
    <Link
      href="/viajes"
      className="text-sm text-red-300 hover:underline hover:text-teal-300 transition"
    >
      Ver todos →
    </Link>
  </CardHeader>

  <CardContent className="overflow-x-auto">
    {ultimosViajes.length > 0 ? (
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-[#1a2b2e] text-stone-300 uppercase tracking-wider text-xs">
            <th className="text-left py-2 px-3">Cliente</th>
            <th className="text-left py-2 px-3">Origen</th>
            <th className="text-left py-2 px-3">Destino</th>
            <th className="text-left py-2 px-3">Vehículo</th>
            <th className="text-center py-2 px-3">Fecha</th>
          </tr>
        </thead>
        <tbody>
          {ultimosViajes.map((v, i: number) => (
            <tr
              key={v._id}
              className={`${
                i % 2 === 0 ? "bg-[#0f1c20]" : "bg-[#101e22]"
              } hover:bg-gradient-to-r hover:from-[#263c43] hover:to-[#31535a] transition-colors`}
            >
              <td className="py-2 px-3 font-medium text-stone-100">
                {v.clienteNombre}
              </td>
              <td className="py-2 px-3 text-stone-300">{v.origen}</td>
              <td className="py-2 px-3 text-stone-300">{v.destino}</td>
              <td className="py-2 px-3 text-stone-300">
                {v.vehiculoNombre || "—"}
              </td>
              <td className="py-2 px-3 text-center text-stone-300">
                {new Date(v.creadoEn).toLocaleDateString("es-BO")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : (
      <p className="text-stone-300 text-sm italic">No hay viajes recientes registrados.</p>
    )}
  </CardContent>
 </Card>

      </div>
    </main>
  );
}

/* ========================================================
   🔹 Helpers
   ======================================================== */

// Label tipado para el Pie (evita error TS-2322/18046)
function renderGastoLabel({ name, value }: PieLabelRenderProps & { name?: string }) {
  const v = Number(value ?? 0);
  const n = name ?? "";
  return `${n}: ${v.toLocaleString("es-BO", { style: "currency", currency: "BOB", maximumFractionDigits: 0 })}`;
}

/* 🔹 Componente KPI Dinámico */
function KpiCard({
  title,
  value,
  icon,
  color = "teal",
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color?: "teal" | "red" | "green";
}) {
  const styles = {
    teal: { border: "#0e7490", text: "#a5f3fc", background: "#164e63" },
    red: { border: "#b91c1c", text: "#fecaca", background: "#7f1d1d" },
    green: { border: "#16a34a", text: "#bbf7d0", background: "#166534" },
  }[color];

  return (
    <Card className="bg-[#172a30] border-2 rounded-2xl transition hover:scale-[1.02]" style={{ borderColor: styles.border }}>
      <CardContent className="flex justify-between items-center p-6">
        <div>
          <p className="text-sm text-stone-300">{title}</p>
          <h2 className="text-2xl font-bold mt-1 whitespace-nowrap" style={{ color: styles.text }}>
            {value}
          </h2>
        </div>
        <div className="p-3 rounded-xl" style={{ color: styles.text, backgroundColor: styles.background }}>
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}
