"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import Link from "next/link";

type PassengerDetails = {
  alias: string;
  nombre: string;
  documento: string;
  telefono: string;
  direccion: string;
  email: string;
  provincia: string;
  ciudad: string;
  codigoPostal: string;
};

function formatCurrency(value: number) {
  return value.toLocaleString("es-BO", {
    style: "currency",
    currency: "BOB",
  });
}

function errorMessage(cause: unknown, fallback: string) {
  return cause instanceof Error
    ? cause.message.replace(/^Uncaught Error:\s*/, "")
    : fallback;
}

function maskedDocument(documento?: string) {
  return documento ? `****${documento.slice(-4)}` : "";
}

export default function ClientePage() {
  const profile = useQuery(api.portal_cliente.miPerfil, {});
  const departures = useQuery(api.portal_cliente.salidasDisponibles, {}) ?? [];
  const purchases = useQuery(api.portal_cliente.misCompras, {}) ?? [];
  const createProfile = useMutation(api.portal_cliente.crearPerfil);
  const reserveSeat = useMutation(api.portal_cliente.reservarAsiento);
  const [selectedDeparture, setSelectedDeparture] = useState<string>("");
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [passengers, setPassengers] = useState<Record<number, PassengerDetails>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const supportWhatsApp = (process.env.NEXT_PUBLIC_COMPANY_WHATSAPP ?? "").replace(
    /\D/g,
    ""
  );

  const departure = departures.find((trip) => trip._id === selectedDeparture);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const formData = new FormData(event.currentTarget);

    try {
      await createProfile({
        nombre: String(formData.get("nombre") ?? ""),
        alias: String(formData.get("alias") ?? ""),
        documento: String(formData.get("documento") ?? ""),
        telefono: String(formData.get("telefono") ?? ""),
        direccion: String(formData.get("direccion") ?? ""),
        provincia: String(formData.get("provincia") ?? ""),
        ciudad: String(formData.get("ciudad") ?? ""),
        codigoPostal: String(formData.get("codigoPostal") ?? ""),
      });
      setNotice("Perfil registrado. Ya puedes elegir una salida.");
    } catch (cause) {
      setError(errorMessage(cause, "No se pudo guardar el perfil."));
    } finally {
      setSaving(false);
    }
  }

  async function reserve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!departure || selectedSeats.length === 0) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await reserveSeat({
        viajeId: departure._id,
        pasajeros: selectedSeats.map((asiento) => ({
          asiento,
          alias: passengers[asiento]?.alias ?? "",
          nombre: passengers[asiento]?.nombre ?? "",
          documento: passengers[asiento]?.documento ?? "",
          telefono: passengers[asiento]?.telefono ?? "",
          direccion: passengers[asiento]?.direccion ?? "",
          ...(passengers[asiento]?.email
            ? { email: passengers[asiento].email }
            : {}),
          ...(passengers[asiento]?.provincia
            ? { provincia: passengers[asiento].provincia }
            : {}),
          ...(passengers[asiento]?.ciudad
            ? { ciudad: passengers[asiento].ciudad }
            : {}),
          ...(passengers[asiento]?.codigoPostal
            ? { codigoPostal: passengers[asiento].codigoPostal }
            : {}),
        })),
      });
      setNotice(
        `${result.cantidadPasajeros} pasaje(s) reservado(s). Recibo interno ${result.numero} por ${formatCurrency(result.total)}. El pago se confirma en la empresa.`
      );
      setSelectedSeats([]);
      setPassengers({});
    } catch (cause) {
      setError(errorMessage(cause, "No se pudo reservar los asientos."));
    } finally {
      setSaving(false);
    }
  }

  function updatePassenger(
    seat: number,
    field: keyof PassengerDetails,
    value: string
  ) {
    setPassengers((current) => ({
      ...current,
      [seat]: { ...current[seat], [field]: value },
    }));
  }

  function passengerFromProfile(): PassengerDetails {
    return {
      alias: profile?.alias ?? "",
      nombre: profile?.razonSocial ?? "",
      documento: profile?.cuit ?? "",
      telefono: profile?.telefono ?? "",
      direccion: profile?.direccion ?? "",
      email: profile?.email ?? "",
      provincia: profile?.provincia ?? "",
      ciudad: profile?.ciudad ?? "",
      codigoPostal: profile?.codigoPostal ?? "",
    };
  }

  function emptyPassenger(): PassengerDetails {
    return {
      alias: "",
      nombre: "",
      documento: "",
      telefono: "",
      direccion: "",
      email: "",
      provincia: "",
      ciudad: "",
      codigoPostal: "",
    };
  }

  if (profile === undefined) {
    return <p className="py-12 text-center text-stone-600">Cargando tu cuenta…</p>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="rounded-2xl border border-stone-200 border-t-4 border-t-[#c62828] bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c62828]">
          Área del cliente
        </p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">
          Compra y reserva de pasajes
        </h1>
        <p className="mt-2 text-stone-600">
          Consulta las próximas salidas, elige tu asiento y revisa tus recibos.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {notice}
        </p>
      )}

      <section className="grid gap-4 rounded-xl border border-stone-200 bg-white p-6 shadow-sm md:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Atención al pasajero</h2>
          <p className="mt-1 text-sm leading-6 text-stone-600">
            ¿Necesitas ayuda con una salida o reserva? Comunícate con la empresa
            para confirmar horarios, equipaje y condiciones del viaje.
          </p>
          {supportWhatsApp ? (
            <a
              href={`https://wa.me/${supportWhatsApp}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Contactar por WhatsApp
            </a>
          ) : (
            <p className="mt-3 text-sm font-medium text-stone-700">
              Solicita a la empresa su número oficial de WhatsApp.
            </p>
          )}
        </div>
        <div className="rounded-lg bg-stone-50 p-4">
          <h3 className="font-semibold text-stone-900">Antes de viajar</h3>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-stone-600">
            <li>La reserva queda pendiente hasta confirmar el pago.</li>
            <li>Registra el nombre de cada persona que ocupará un asiento.</li>
            <li>La distribución del bus que se muestra es referencial.</li>
          </ul>
        </div>
      </section>

      {!profile ? (
        <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-stone-900">Registra tus datos de pasajero</h2>
          <p className="mt-1 text-sm text-stone-600">
            Estos datos se usan para asociar tus reservas y emitir tus recibos.
          </p>
          <form onSubmit={saveProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-stone-700">
              Nombre para el boleto (opcional)
              <input name="alias" autoComplete="nickname" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Nombre completo
              <input name="nombre" autoComplete="name" required minLength={2} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              CI / documento
              <input name="documento" inputMode="numeric" autoComplete="off" required minLength={5} maxLength={15} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Celular
              <input name="telefono" type="tel" autoComplete="tel" required className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700 sm:col-span-2">
              Dirección
              <input name="direccion" autoComplete="street-address" required className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Departamento (opcional)
              <input name="provincia" autoComplete="address-level1" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Ciudad (opcional)
              <input name="ciudad" autoComplete="address-level2" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Código postal (opcional)
              <input name="codigoPostal" autoComplete="postal-code" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#c62828] px-4 py-2.5 font-semibold text-white hover:bg-[#a61f1f] disabled:opacity-60 sm:col-span-2 sm:justify-self-start">
              {saving ? "Guardando…" : "Guardar perfil"}
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="text-xl font-semibold text-stone-900">Salidas disponibles</h2>
              <p className="text-sm text-stone-600">
                Cuenta: <span className="font-medium">{profile.razonSocial}</span>
              </p>
            </div>

            {departures.length === 0 ? (
              <p className="mt-5 rounded-lg bg-stone-50 p-4 text-sm text-stone-600">
                Por el momento no hay salidas futuras disponibles.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {departures.map((trip) => {
                  const selected = trip._id === selectedDeparture;
                  const freeSeats = Array.from(
                    { length: trip.capacidad },
                    (_, index) => index + 1
                  ).filter((seat) => !trip.asientosOcupados.includes(seat));

                  return (
                    <article key={trip._id} className={`rounded-xl border p-4 ${selected ? "border-red-300 bg-red-50/40" : "border-stone-200"}`}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="font-semibold text-stone-900">
                            {trip.origen} → {trip.destino}
                          </h3>
                          <p className="mt-1 text-sm text-stone-600">
                            {trip.fecha} · {trip.horaSalida} · {trip.tipoVehiculoNombre}
                          </p>
                          <p className="text-sm text-stone-600">
                            Unidad: {trip.vehiculoNombre} · {trip.capacidad} asientos
                          </p>
                          <p className="text-sm text-stone-600">
                            Conductor: {trip.choferNombre}
                          </p>
                          <p className="text-sm text-stone-600">
                            {freeSeats.length} asientos disponibles
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="text-sm text-stone-600">
                            Precio base:{" "}
                            {trip.precioPasaje > 0
                              ? formatCurrency(trip.precioPasaje)
                              : "Por configurar"}
                          </p>
                          <p className="font-semibold text-stone-900">
                            {trip.total === null
                              ? "Precio por confirmar"
                              : `Total con cargos: ${formatCurrency(trip.total)}`}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDeparture(selected ? "" : trip._id);
                              setSelectedSeats([]);
                              setPassengers({});
                              setError("");
                            }}
                            disabled={freeSeats.length === 0 || trip.total === null}
                            className="mt-2 rounded-lg bg-[#c62828] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a61f1f] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {selected ? "Cerrar asientos" : "Elegir asiento"}
                          </button>
                        </div>
                      </div>

                      {selected && (
                        <div className="mt-5 border-t border-stone-200 pt-4">
                          <p className="mb-3 text-sm font-medium text-stone-700">
                            Selecciona uno o varios asientos
                          </p>
                          <div className="mx-auto max-w-sm rounded-2xl border border-stone-200 bg-stone-50 p-4">
                            <div className="mb-3 flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs font-semibold text-stone-600">
                              <span>Frente del bus</span>
                              <span>Conductor</span>
                            </div>
                            <div className="grid auto-rows-[2.75rem] grid-cols-[repeat(5,minmax(0,1fr))] gap-2">
                              {Array.from(
                                { length: trip.capacidad },
                                (_, index) => index + 1
                              ).map((seat) => {
                                const occupied = trip.asientosOcupados.includes(seat);
                                const active = selectedSeats.includes(seat);
                                const columns = [1, 2, 4, 5];
                                return (
                                  <button
                                    key={seat}
                                    type="button"
                                    disabled={occupied}
                                    aria-pressed={active}
                                    aria-label={`Asiento ${seat}${occupied ? ", ocupado" : ""}`}
                                    onClick={() => {
                                      if (occupied) return;
                                      if (active) {
                                        setSelectedSeats((current) =>
                                          current.filter((value) => value !== seat)
                                        );
                                        setPassengers((current) => {
                                          const next = { ...current };
                                          delete next[seat];
                                          return next;
                                        });
                                      } else {
                                        setSelectedSeats((current) =>
                                          [...current, seat].sort((a, b) => a - b)
                                        );
                                        setPassengers((current) => ({
                                          ...current,
                                          [seat]:
                                            selectedSeats.length === 0
                                              ? passengerFromProfile()
                                              : emptyPassenger(),
                                        }));
                                      }
                                    }}
                                    style={{
                                      gridColumn: columns[(seat - 1) % 4],
                                      gridRow: Math.floor((seat - 1) / 4) + 1,
                                    }}
                                    className={`w-full rounded-lg border text-sm font-semibold ${
                                      occupied
                                        ? "cursor-not-allowed border-stone-200 bg-stone-200 text-stone-400"
                                        : active
                                          ? "border-[#c62828] bg-[#c62828] text-white"
                                          : "border-stone-300 bg-white text-stone-700 hover:border-red-400"
                                    }`}
                                  >
                                    {seat}
                                  </button>
                                );
                              })}
                            </div>
                            <p className="mt-3 text-center text-xs text-stone-500">
                              Esquema referencial 2 + 2; puede variar según la unidad.
                            </p>
                          </div>
                          {selectedSeats.length > 0 && (
                            <form onSubmit={reserve} className="mt-5 space-y-4">
                              <h3 className="font-medium text-stone-800">
                                Datos de cada viajero
                              </h3>
                              <p className="text-sm text-stone-600">
                                El primer asiento se completa con los datos de tu perfil; verifica que correspondan a quien viajará. Los siguientes asientos se registran por separado.
                              </p>
                              {selectedSeats.map((seat) => (
                                <fieldset
                                  key={seat}
                                  className="grid gap-3 rounded-lg border border-stone-200 p-4 sm:grid-cols-2 lg:grid-cols-3"
                                >
                                  <legend className="px-1 text-sm font-semibold text-stone-700">
                                    Asiento {seat}
                                  </legend>
                                  <label className="text-sm font-medium text-stone-700">
                                    Nombre para el boleto (opcional)
                                    <input
                                      autoComplete="nickname"
                                      value={passengers[seat]?.alias ?? ""}
                                      onChange={(event) =>
                                        updatePassenger(seat, "alias", event.target.value)
                                      }
                                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                                    />
                                  </label>
                                  <label className="text-sm font-medium text-stone-700">
                                    Nombre completo
                                    <input
                                      required
                                      minLength={2}
                                      autoComplete="name"
                                      value={passengers[seat]?.nombre ?? ""}
                                      onChange={(event) =>
                                        updatePassenger(seat, "nombre", event.target.value)
                                      }
                                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                                    />
                                  </label>
                                  <label className="text-sm font-medium text-stone-700">
                                    CI / documento
                                    <input
                                      inputMode="numeric"
                                      autoComplete="off"
                                      required
                                      minLength={5}
                                      maxLength={15}
                                      value={passengers[seat]?.documento ?? ""}
                                      onChange={(event) =>
                                        updatePassenger(seat, "documento", event.target.value)
                                      }
                                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                                    />
                                  </label>
                                  <label className="text-sm font-medium text-stone-700">
                                    Celular
                                    <input
                                      type="tel"
                                      autoComplete="tel"
                                      required
                                      value={passengers[seat]?.telefono ?? ""}
                                      onChange={(event) =>
                                        updatePassenger(seat, "telefono", event.target.value)
                                      }
                                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                                    />
                                  </label>
                                  <label className="text-sm font-medium text-stone-700 sm:col-span-2 lg:col-span-3">
                                    Dirección
                                    <input
                                      autoComplete="street-address"
                                      required
                                      value={passengers[seat]?.direccion ?? ""}
                                      onChange={(event) =>
                                        updatePassenger(seat, "direccion", event.target.value)
                                      }
                                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                                    />
                                  </label>
                                  <label className="text-sm font-medium text-stone-700">
                                    Correo electrónico (opcional)
                                    <input
                                      type="email"
                                      autoComplete="email"
                                      value={passengers[seat]?.email ?? ""}
                                      onChange={(event) =>
                                        updatePassenger(seat, "email", event.target.value)
                                      }
                                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                                    />
                                  </label>
                                  <label className="text-sm font-medium text-stone-700">
                                    Departamento (opcional)
                                    <input
                                      autoComplete="address-level1"
                                      value={passengers[seat]?.provincia ?? ""}
                                      onChange={(event) =>
                                        updatePassenger(seat, "provincia", event.target.value)
                                      }
                                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                                    />
                                  </label>
                                  <label className="text-sm font-medium text-stone-700">
                                    Ciudad (opcional)
                                    <input
                                      autoComplete="address-level2"
                                      value={passengers[seat]?.ciudad ?? ""}
                                      onChange={(event) =>
                                        updatePassenger(seat, "ciudad", event.target.value)
                                      }
                                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                                    />
                                  </label>
                                  <label className="text-sm font-medium text-stone-700">
                                    Código postal (opcional)
                                    <input
                                      autoComplete="postal-code"
                                      value={passengers[seat]?.codigoPostal ?? ""}
                                      onChange={(event) =>
                                        updatePassenger(seat, "codigoPostal", event.target.value)
                                      }
                                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                                    />
                                  </label>
                                </fieldset>
                              ))}
                              <button
                                type="submit"
                                disabled={saving}
                                className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-700 disabled:opacity-50"
                              >
                                {saving
                                  ? "Registrando…"
                                  : `Reservar ${selectedSeats.length} asiento(s)`}
                              </button>
                            </form>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-stone-900">Mis reservas y recibos</h2>
              {purchases.some(
                (purchase) =>
                  purchase.estado === "PENDIENTE" || purchase.estado === "EMITIDA"
              ) && (
                <Link
                  href="/pagos-qr"
                  className="rounded-lg bg-[#c62828] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a61f1f]"
                >
                  Generar QR de pago
                </Link>
              )}
            </div>
            {purchases.length === 0 ? (
              <p className="mt-3 text-sm text-stone-600">Todavía no tienes reservas.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {purchases.map((purchase) => (
                  <article key={purchase._id} className="rounded-lg border border-stone-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-stone-900">Recibo {purchase.numero}</p>
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                        {purchase.estado === "PENDIENTE"
                          ? "Pendiente de pago"
                          : purchase.estado === "EMITIDA"
                            ? "Emitida · pago pendiente"
                            : purchase.estado === "PAGADA_SIMULADA"
                              ? "Pagada (simulada)"
                              : purchase.estado}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">
                      {purchase.fecha} · {formatCurrency(purchase.total)}
                    </p>
                    <ul className="mt-3 space-y-1 text-sm text-stone-700">
                      {purchase.items.map((item, index) => (
                        <li
                          key={`${purchase._id}-${index}`}
                          className="rounded-lg bg-stone-50 p-3"
                        >
                          <p className="font-semibold text-stone-800">
                            {item.origen} → {item.destino} · {item.fechaSalida} {item.horaSalida}
                          </p>
                          <p className="mt-1">
                            Viajero: {item.pasajeroNombre || profile?.razonSocial || "—"}
                            {item.pasajeroAlias ? ` (${item.pasajeroAlias})` : ""}
                            {item.pasajeroDocumento
                              ? ` · Documento ${maskedDocument(item.pasajeroDocumento)}`
                              : ""}
                            {" · Asiento "}{item.asiento}
                          </p>
                          <p className="text-stone-600">
                            Bus: {item.vehiculoNombre} ({item.tipoVehiculoNombre})
                            {" · Conductor: "}{item.choferNombre}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <p className="text-xs leading-5 text-stone-500">
        La plataforma registra reservas y genera recibos internos; no procesa pagos en línea ni emite facturas fiscales del SIAT.
      </p>
    </div>
  );
}
