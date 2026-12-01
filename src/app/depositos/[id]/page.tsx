"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
// Asumiendo que esta es una importación local de tu proyecto, no la modifico
import { Button } from "@/components/ui/button"; 
import { useState } from "react";
import type { Id } from "../../../../convex/_generated/dataModel";


type Filtro = "todos" | "pendiente" | "confirmado";

export default function DepositoPage() {
  const { id } = useParams<{ id: Id<"depositos"> }>();
  
  // === DATA ===
  const deposito = useQuery(api.depositos.getDeposito, { depositoId: id });
  const stock = useQuery(api.depositos.listarStockPorDeposito, { depositoId: id });
  const traspasos = useQuery(api.traspasos.listarPorDeposito, { depositoId: id });
  const movimientos = useQuery(api.movimientos.listarPorDeposito, { depositoId: id });

  const confirmarTraspaso = useMutation(api.traspasos.confirmarTraspaso);

  const [filtro, setFiltro] = useState<Filtro>("todos");

  // Ajuste el color de fondo para la carga
  if (!deposito || !stock || !traspasos || !movimientos) return <div className="min-h-screen bg-[#faf9f7] text-stone-800 p-6">Cargando...</div>;

  // === COMBINAR ITEMS ===
  type Item = 
    | (typeof traspasos[number] & { tipo: "traspaso" })
    | (typeof movimientos[number] & { tipo: "movimiento" });

  const items: Item[] = [
    ...traspasos.map((t) => ({ ...t, tipo: "traspaso" } as const)),
    ...movimientos.map((m) => ({ ...m, tipo: "movimiento" } as const)),
  ];

  const itemsFiltrados = items.filter((i) => {
    if (i.tipo === "traspaso") {
      if (filtro === "todos") return true;
      return i.estado === filtro;
    }
    return true;
  });

  return (
    // Fondo principal: Usamos el color oscuro `#faf9f7`
    <div className="min-h-screen bg-[#faf9f7] p-6 space-y-6 text-stone-800">
      <h1 className="text-2xl font-bold text-stone-800">🏭 Depósito {deposito.nombre}</h1>
      
      {/* Botón Volver ajustado a la estética oscura (bg-[#ffffff] y border-[#e7e5e4]) */}
      <Button 
        className="bg-[#ffffff] border border-[#e7e5e4] text-stone-800 hover:bg-[#e7e5e4]"
        variant="outline" 
        onClick={() => window.history.back()}
      >
        Volver
      </Button>

      {/* ===== STOCK ===== */}
      {/* Contenedor de stock - Usamos el color de caja/fondo secundario: `#ffffff` */}
      <div className="border border-[#e7e5e4] rounded-xl p-4 shadow-lg bg-[#ffffff]">
        <h2 className="text-xl font-semibold mb-2 text-white">📦 Stock de Repuestos</h2>
        {stock.length === 0 ? (
          <p className="text-red-400">No hay repuestos en este depósito</p>
        ) : (
          <ul className="space-y-1">
            {stock.map((s) => (
              <li key={s._id} className="flex items-center border-b border-[#e7e5e4] py-1 text-sm">
                <span className="text-stone-600">🔧 {s.repuesto?.nombre ?? "Desconocido"}</span>
                <span className="font-semibold pl-5 text-green-500">x{s.stock_actual}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ===== TRASPASOS + MOVIMIENTOS ===== */}
      {/* Contenedor principal - Usamos el color de caja/fondo secundario: `#ffffff` */}
      <div className="border border-[#e7e5e4] rounded-xl p-4 shadow-lg bg-[#ffffff]">
        <h2 className="text-xl font-semibold mb-2 text-stone-900">📦 Traspasos y Movimientos</h2>

        {/* Filtros - Ajustados para usar el color de fondo como 'default' */}
        <div className="flex gap-2 mb-4">
          <Button 
            variant={filtro === "todos" ? "default" : "outline"} 
            className={filtro === "todos" ? "bg-[#c62828] hover:bg-[#b91c1c] text-white" : "bg-transparent border-[#e7e5e4] text-stone-600 hover:bg-[#e7e5e4]"}
            onClick={() => setFiltro("todos")}
          >
            Todos
          </Button>
          <Button 
            variant={filtro === "pendiente" ? "default" : "outline"} 
            className={filtro === "pendiente" ? "bg-[#c62828] hover:bg-[#b91c1c] text-white" : "bg-transparent border-[#e7e5e4] text-stone-600 hover:bg-[#e7e5e4]"}
            onClick={() => setFiltro("pendiente")}
          >
            Pendientes
          </Button>
          <Button 
            variant={filtro === "confirmado" ? "default" : "outline"} 
            className={filtro === "confirmado" ? "bg-[#c62828] hover:bg-[#b91c1c] text-white" : "bg-transparent border-[#e7e5e4] text-stone-600 hover:bg-[#e7e5e4]"}
            onClick={() => setFiltro("confirmado")}
          >
            Confirmados
          </Button>
        </div>

        {itemsFiltrados.length === 0 ? (
          <p className="text-red-400">No hay items con este filtro</p>
        ) : (
          <div className="space-y-4">
            {itemsFiltrados.map((i) => (
              // Caja individual de item - Mantenemos el fondo de la caja, ajustamos el borde
              <div key={i._id} className="border rounded-xl p-4 shadow-sm flex flex-col gap-2 border-[#e7e5e4] bg-[#fef2f2]">
                <div className="flex justify-between">
                  <div>
                    {i.tipo === "traspaso" ? (
                      <>
                        <p><b className="text-stone-800">Origen:</b> <span className="text-stone-600">{i.origenNombre} </span></p>
                        <p><b className="text-stone-800">Destino:</b> <span className="text-stone-600">{i.destinoNombre}</span></p>
                        <p>
                          <b className="text-stone-800">Estado:</b>{" "}
                          <span className={i.estado === "confirmado" ? "text-green-500 font-medium" : "text-yellow-500 font-medium"}>
                            {i.estado}
                          </span>
                        </p>
                      </>
                    ) : (
                      <>
                        <p><b className="text-stone-800">Movimiento:</b> <span className="text-stone-600">{i.tipoMovimiento}</span></p>
                        <p><b className="text-stone-800">Comprobante:</b> <span className="text-stone-600">{i.tipoComprobante}</span></p>
                        <p><b className="text-stone-800">Fecha:</b> <span className="text-stone-600">{i.fecha_registro}</span></p>
                      </>
                    )}
                  </div>

                  {i.tipo === "traspaso" && i.estado === "pendiente" && (
                    <Button 
                    // Botón de confirmación ajustado al color de acento teal
                    className="bg-[#c62828] hover:bg-[#b91c1c] text-white"
                    onClick={() => confirmarTraspaso({ traspasoId: i._id })}>
                      ✅ Confirmar
                    </Button>
                  )}
                </div>

                <div>
                  <b className="text-white">Detalles:</b>
                  <ul className="space-y-1 mt-2">
                    {i.detalles.map((d) => (
                      <li
                        key={d._id}
                        className="flex items-center border-b border-[#e7e5e4] py-1 text-sm"
                      >
                        <span className="mr-2">🔧</span>
                        <span className="text-stone-800">
                          {i.tipo === "traspaso"
                            ? d.repuestoNombre
                            : d.repuestoNombre /* movimientos usan repuestoNombre directamente */}
                        </span>
                        <span className="font-semibold text-green-500 pl-2">x{d.cantidad}</span>
                      </li>
                    ))}
                  </ul>

                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}