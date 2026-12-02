"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BusFront,
  CircleCheck,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

type PassengerDetails = {
  nombres: string;
  apellidos: string;
  documento: string;
  parentesco: string;
};

const relationships = [
  "Yo mismo/a",
  "Hijo",
  "Hija",
  "Padre",
  "Madre",
  "Abuelo",
  "Abuela",
  "Hermano",
  "Hermana",
  "Tío",
  "Tía",
  "Sobrino",
  "Sobrina",
  "Nieto",
  "Nieta",
  "Pareja",
  "Otro",
];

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

function normalizeDocument(documento: string) {
  return documento.replace(/\D/g, "");
}

export default function ClientePage() {
  const router = useRouter();
  const profile = useQuery(api.portal_cliente.miPerfil, {});
  const departures = useQuery(api.portal_cliente.salidasDisponibles, {}) ?? [];
  const createProfile = useMutation(api.portal_cliente.crearPerfil);
  const reserveSeat = useMutation(api.portal_cliente.reservarAsiento);
  const [selectedDeparture, setSelectedDeparture] = useState<string>("");
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [selectedFloor, setSelectedFloor] = useState(1);
  const [seatStep, setSeatStep] = useState<"seats" | "passengers">("seats");
  const [passengers, setPassengers] = useState<Record<number, PassengerDetails>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const supportPhone = (
    process.env.NEXT_PUBLIC_COMPANY_WHATSAPP || "73877972"
  ).replace(/\D/g, "");
  const supportWhatsApp =
    supportPhone.length === 8 ? `591${supportPhone}` : supportPhone;
  const supportPhoneDisplay = supportWhatsApp.startsWith("591")
    ? `+591 ${supportWhatsApp.slice(3)}`
    : `+${supportWhatsApp}`;

  const departure = departures.find((trip) => trip._id === selectedDeparture);

  const duplicatePassengerDocument = selectedSeats.some((seat, index) => {
    const documento = normalizeDocument(passengers[seat]?.documento ?? "");
    return (
      documento.length > 0 &&
      selectedSeats
        .slice(index + 1)
        .some(
          (otherSeat) =>
            normalizeDocument(passengers[otherSeat]?.documento ?? "") ===
            documento
        )
    );
  });

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const formData = new FormData(event.currentTarget);

    try {
      await createProfile({
        nombre: [
          String(formData.get("nombres") ?? ""),
          String(formData.get("apellidos") ?? ""),
        ]
          .map((value) => value.trim())
          .filter(Boolean)
          .join(" "),
        documento: String(formData.get("documento") ?? ""),
        telefono: String(formData.get("telefono") ?? ""),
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
    if (duplicatePassengerDocument) {
      setError(
        "Cada asiento debe corresponder a una persona distinta. Revisa los documentos ingresados."
      );
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await reserveSeat({
        viajeId: departure._id,
        pasajeros: selectedSeats.map((asiento) => ({
          asiento,
          nombre: [
            passengers[asiento]?.nombres ?? "",
            passengers[asiento]?.apellidos ?? "",
          ]
            .map((value) => value.trim())
            .filter(Boolean)
            .join(" "),
          parentesco: passengers[asiento]?.parentesco ?? "",
          documento: passengers[asiento]?.documento ?? "",
        })),
      });
      setNotice(`Reserva ${result.numero} creada. Abriendo el pago…`);
      router.push(
        `/pagos-qr?facturaId=${encodeURIComponent(String(result.facturaId))}&origen=cliente`
      );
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

  function closeSeatSelection() {
    setSelectedDeparture("");
    setSelectedSeats([]);
    setPassengers({});
    setSeatStep("seats");
    setError("");
  }

  function passengerFromProfile(): PassengerDetails {
    const profileName = profile?.razonSocial.trim().split(/\s+/) ?? [];
    return {
      nombres:
        profileName.length > 1
          ? profileName.slice(0, -1).join(" ")
          : profileName[0] ?? "",
      apellidos: profileName.length > 1 ? profileName[profileName.length - 1] : "",
      documento: profile?.cuit ?? "",
      parentesco: "Yo mismo/a",
    };
  }

  function emptyPassenger(): PassengerDetails {
    return {
      nombres: "",
      apellidos: "",
      documento: "",
      parentesco: "",
    };
  }

  if (profile === undefined) {
    return <p className="py-12 text-center text-stone-600">Cargando tu cuenta…</p>;
  }

  return (
    <div className="mx-auto max-w-screen-2xl space-y-8">
      <header className="client-welcome relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-stone-950 via-red-950 to-red-800 px-6 py-8 text-white shadow-xl sm:px-10 sm:py-10">
        <div
          aria-hidden="true"
          className="client-welcome-orb absolute -right-10 -top-20 h-72 w-72 rounded-full bg-red-400/25 blur-3xl"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 640 220"
          className="pointer-events-none absolute -bottom-2 right-0 hidden h-52 w-[min(56%,640px)] text-white/[0.08] sm:block"
          fill="none"
        >
          <path d="M0 190 135 65l80 74 105-112 135 127 85-72 100 92v46H0Z" fill="currentColor" />
          <path d="M0 190h640" stroke="currentColor" strokeWidth="4" />
          <path className="client-welcome-route" d="M110 190c100-40 220-40 360 0" stroke="currentColor" strokeDasharray="12 14" strokeWidth="5" />
        </svg>
        <div className="relative flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="client-welcome-copy max-w-2xl">
            <div className="mb-6 flex items-center gap-3">
              <span className="brand-emblem">
                <BusFront size={25} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold tracking-[0.16em]">TESLA</p>
                <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-red-100">
                  TRANSPORTE · POTOSÍ
                </p>
              </div>
            </div>
            <p className="flex items-center gap-2 text-sm font-semibold text-red-100">
              <Sparkles size={16} aria-hidden="true" />
              Tu viaje empieza aquí
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              ¡Bienvenido{profile?.razonSocial ? `, ${profile.alias || profile.razonSocial}` : ""}!
            </h1>
            <p className="mt-3 max-w-xl leading-7 text-red-50/90">
              Encuentra tu próxima salida, elige tu asiento y viaja con la tranquilidad
              de tener tus datos y recibos siempre a mano.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium text-white/95">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-2">
                <CircleCheck size={15} aria-hidden="true" />
                Reserva clara y sencilla
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-2">
                <ShieldCheck size={15} aria-hidden="true" />
                Recibos en tu cuenta
              </span>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="client-welcome-art relative hidden shrink-0 items-center justify-center pr-8 sm:flex"
          >
            <div className="absolute inset-3 rounded-full border border-white/15" />
            <div className="absolute inset-0 rounded-full border border-dashed border-white/20" />
            <BusFront className="relative h-36 w-36 text-white/90 drop-shadow-lg" strokeWidth={1.2} />
            <span className="absolute -right-1 top-4 h-3 w-3 rounded-full bg-amber-300 shadow-[0_0_18px_5px_rgba(252,211,77,0.55)]" />
          </div>
        </div>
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
          <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900">
            <MessageCircle className="text-emerald-700" size={20} aria-hidden="true" />
            Atención al pasajero
          </h2>
          <p className="mt-1 text-sm leading-6 text-stone-600">
            ¿Necesitas ayuda con una salida o reserva? Comunícate con la empresa
            para confirmar horarios, equipaje y condiciones del viaje.
          </p>
          {supportWhatsApp ? (
            <a
              href={`https://wa.me/${supportWhatsApp}?text=${encodeURIComponent("Hola, necesito ayuda con una salida o reserva de Transporte Tesla.")}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-emerald-800"
            >
              <MessageCircle size={17} aria-hidden="true" />
              Contactar por WhatsApp
              <span className="text-emerald-100">{supportPhoneDisplay}</span>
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
            <li>El diagrama es una guía visual; los pisos y rangos corresponden a la unidad.</li>
          </ul>
        </div>
      </section>

      {!profile ? (
        <section className="client-section-enter rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-stone-900">Registra tus datos de pasajero</h2>
          <p className="mt-1 text-sm text-stone-600">
            Solo necesitamos estos datos para identificarte y contactarte sobre tu viaje.
          </p>
          <form onSubmit={saveProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-stone-700">
              Nombres
              <input name="nombres" autoComplete="given-name" required minLength={2} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Apellidos
              <input name="apellidos" autoComplete="family-name" required minLength={2} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              CI / documento
              <input name="documento" inputMode="numeric" autoComplete="off" required minLength={5} maxLength={15} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Celular
              <input name="telefono" type="tel" autoComplete="tel" required className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" />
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
                  const tarifasServicio = trip.tarifasServicio?.length
                    ? trip.tarifasServicio
                    : [
                        {
                          nombre: "Tarifa general",
                          asientoDesde: 1,
                          asientoHasta: trip.capacidad,
                          precio: trip.precioPasaje ?? 0,
                        },
                      ];
                  const tarifaParaAsiento = (asiento: number) =>
                    tarifasServicio.find(
                      (tarifa) =>
                        asiento >= tarifa.asientoDesde &&
                        asiento <= tarifa.asientoHasta,
                    );
                  const totalSeleccionado = selectedSeats.reduce(
                    (total, asiento) =>
                      total + (tarifaParaAsiento(asiento)?.precio ?? 0),
                    0,
                  );
                  const lowerFloorSeats =
                    trip.pisos === 2
                      ? trip.asientosPiso1 ?? Math.ceil(trip.capacidad / 2)
                      : trip.capacidad;
                  const floorMaps =
                    trip.pisos === 2
                      ? [
                          {
                            floor: 1,
                            label: "Piso inferior",
                            seats: Array.from(
                              { length: lowerFloorSeats },
                              (_, index) => index + 1
                            ),
                          },
                          {
                            floor: 2,
                            label: "Piso superior",
                            seats: Array.from(
                              { length: trip.capacidad - lowerFloorSeats },
                              (_, index) => lowerFloorSeats + index + 1
                            ),
                          },
                        ]
                      : [
                          {
                            floor: 1,
                            label: "Piso único",
                            seats: Array.from(
                              { length: trip.capacidad },
                              (_, index) => index + 1
                            ),
                          },
                        ];
                  const freeSeats = Array.from(
                    { length: trip.capacidad },
                    (_, index) => index + 1
                  ).filter((seat) => !trip.asientosOcupados.includes(seat));

                  return (
                    <article key={trip._id} className={`client-section-enter rounded-xl border p-4 ${selected ? "border-red-300 bg-red-50/40" : "border-stone-200"}`}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="font-semibold text-stone-900">
                            {trip.origen} → {trip.destino}
                          </h3>
                          <p className="mt-1 text-sm text-stone-600">
                            {trip.fecha} · {trip.horaSalida}
                          </p>
                          <p className="text-sm text-stone-600">
                            Unidad: {trip.vehiculoNombre} · {trip.capacidad} asientos ·{" "}
                            {trip.pisos === 2 ? "2 pisos" : "1 piso"}
                          </p>
                          <p className="text-sm text-stone-600">
                            Servicio: {trip.tipoVehiculoNombre}
                          </p>
                          <p className="text-sm font-medium text-stone-700">
                            {trip.pisos === 2
                              ? `Piso inferior: 1–${lowerFloorSeats} · Piso superior: ${lowerFloorSeats + 1}–${trip.capacidad}`
                              : `Piso único: asientos 1–${trip.capacidad}`}
                          </p>
                          <p className="text-sm text-stone-600">
                            Conductor: {trip.choferNombre}
                          </p>
                          <p className="text-sm text-stone-600">
                            {freeSeats.length} asientos disponibles
                          </p>
                          {(trip.fotoExteriorUrl || trip.fotoInteriorUrl) && (
                            <div className="mt-4 grid max-w-xl grid-cols-2 gap-3">
                              {trip.fotoExteriorUrl && (
                                <figure className="group overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                                  <Image
                                    src={trip.fotoExteriorUrl}
                                    alt={`Exterior del bus ${trip.vehiculoNombre}`}
                                    width={480}
                                    height={270}
                                    unoptimized
                                    className="h-28 w-full object-cover transition duration-500 group-hover:scale-105"
                                  />
                                  <figcaption className="px-3 py-1.5 text-xs font-medium text-stone-600">
                                    Exterior del bus
                                  </figcaption>
                                </figure>
                              )}
                              {trip.fotoInteriorUrl && (
                                <figure className="group overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                                  <Image
                                    src={trip.fotoInteriorUrl}
                                    alt={`Interior del bus ${trip.vehiculoNombre}`}
                                    width={480}
                                    height={270}
                                    unoptimized
                                    className="h-28 w-full object-cover transition duration-500 group-hover:scale-105"
                                  />
                                  <figcaption className="px-3 py-1.5 text-xs font-medium text-stone-600">
                                    Interior del bus
                                  </figcaption>
                                </figure>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="text-sm text-stone-600">
                            Precio desde (IVA incluido):{" "}
                            {trip.precioPasaje > 0
                              ? formatCurrency(trip.precioPasaje)
                              : "Por configurar"}
                          </p>
                          <p className="font-semibold text-stone-900">
                            {trip.total === null
                              ? "Tarifas por confirmar"
                              : `Desde ${formatCurrency(trip.total)} por pasaje`}
                          </p>
                          <div className="mt-2 space-y-1 text-left sm:text-right">
                            {tarifasServicio.map((tarifa) => {
                              const libres = Array.from(
                                {
                                  length:
                                    tarifa.asientoHasta -
                                    tarifa.asientoDesde +
                                    1,
                                },
                                (_, index) => tarifa.asientoDesde + index,
                              ).filter(
                                (asiento) =>
                                  !trip.asientosOcupados.includes(asiento),
                              ).length;
                              return (
                                <p
                                  key={`${tarifa.nombre}-${tarifa.asientoDesde}`}
                                  className="text-xs text-stone-600"
                                >
                                  <span className="font-semibold text-stone-800">
                                    {tarifa.nombre}
                                  </span>
                                  {" · Asientos "}
                                  {tarifa.asientoDesde}–{tarifa.asientoHasta}
                                  {" · "}
                                  {libres} libres
                                  {" · "}
                                  {tarifa.precio > 0
                                    ? formatCurrency(tarifa.precio)
                                    : "Precio por configurar"}
                                </p>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (selected) {
                                closeSeatSelection();
                              } else {
                                setSelectedDeparture(trip._id);
                                setSelectedFloor(1);
                                setSelectedSeats([]);
                                setPassengers({});
                                setSeatStep("seats");
                                setError("");
                                setNotice("");
                              }
                            }}
                            disabled={freeSeats.length === 0 || trip.total === null}
                            className="mt-2 rounded-lg bg-[#c62828] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#a61f1f] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {selected ? "Cerrar asientos" : "Elegir asientos"}
                          </button>
                        </div>
                      </div>

                      {selected && (
                        <section
                          aria-labelledby={`seat-dialog-title-${trip._id}`}
                          className="mt-6 w-full border-t border-stone-200 pt-6"
                        >
                          <div
                            className="w-full rounded-2xl border border-red-200 bg-white shadow-lg"
                          >
                            <header className="flex items-start justify-between gap-4 border-b border-stone-200 px-4 py-4 sm:px-7">
                              <div>
                                <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-700">
                                  Selección de asientos
                                </p>
                                <h2
                                  id={`seat-dialog-title-${trip._id}`}
                                  className="mt-1 text-lg font-bold text-stone-900 sm:text-2xl"
                                >
                                  {trip.origen} → {trip.destino}
                                </h2>
                                <p className="mt-1 text-sm text-stone-600">
                                  {trip.fecha} · {trip.horaSalida} · {trip.vehiculoNombre} · Servicio: {trip.tipoVehiculoNombre}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={closeSeatSelection}
                                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                              >
                                Cerrar selector
                                <X size={22} aria-hidden="true" />
                              </button>
                            </header>

                            <div className="space-y-6 p-4 sm:p-7">
                              {error && (
                                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                                  {error}
                                </p>
                              )}
                              {notice && (
                                <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                                  {notice}
                                </p>
                              )}
                              <div className="grid gap-3 rounded-2xl bg-stone-50 p-4 sm:grid-cols-2 xl:grid-cols-4">
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Unidad</p>
                                  <p className="mt-1 font-semibold text-stone-900">{trip.vehiculoNombre}</p>
                                  <p className="text-sm text-stone-600">
                                    {trip.capacidad} asientos · {trip.pisos === 2 ? "2 pisos" : "1 piso"}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Conductor</p>
                                  <p className="mt-1 font-semibold text-stone-900">{trip.choferNombre}</p>
                                </div>
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Disponibles</p>
                                  <p className="mt-1 font-semibold text-stone-900">{freeSeats.length} asientos</p>
                                  <p className="text-sm text-stone-600" aria-live="polite">
                                    Seleccionados: {selectedSeats.length}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Tarifa desde</p>
                                  <p className="mt-1 font-semibold text-stone-900">{formatCurrency(trip.total ?? trip.precioPasaje)}</p>
                                  <p className="text-sm text-stone-600">El precio depende de la clase del asiento</p>
                                </div>
                              </div>

                              <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1 sm:grid-cols-2">
                                <div className={`rounded-lg px-3 py-2 text-center text-sm font-semibold ${seatStep === "seats" ? "bg-white text-red-800 shadow-sm" : "text-stone-500"}`}>
                                  1. Elige asientos
                                </div>
                                <div className={`rounded-lg px-3 py-2 text-center text-sm font-semibold ${seatStep === "passengers" ? "bg-white text-red-800 shadow-sm" : "text-stone-500"}`}>
                                  2. Datos de pasajeros
                                </div>
                              </div>

                              {seatStep === "seats" ? (
                                <>
                                  <section aria-label="Mapa de asientos">
                                    <div className="mb-4">
                                      <h3 className="text-lg font-bold text-stone-900 sm:text-xl">
                                        Selecciona tu piso y asiento
                                      </h3>
                                      <p className="mt-1 text-sm text-stone-600">
                                        El bus se muestra de frente a fondo, de izquierda a derecha. Toca un asiento libre; el pasillo separa los dos lados.
                                      </p>
                                    </div>
                                    <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Piso del bus">
                                      {floorMaps.map((floorMap) => {
                                        const activeFloorTab = selectedFloor === floorMap.floor;
                                        const availableFloorSeats = floorMap.seats.filter(
                                          (seat) => !trip.asientosOcupados.includes(seat),
                                        ).length;
                                        return (
                                          <button
                                            key={floorMap.floor}
                                            type="button"
                                            role="tab"
                                            aria-selected={activeFloorTab}
                                            onClick={() => setSelectedFloor(floorMap.floor)}
                                            className={`min-w-40 rounded-xl border px-4 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 ${
                                              activeFloorTab
                                                ? "border-red-700 bg-red-50 text-red-900 shadow-sm"
                                                : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                                            }`}
                                          >
                                            <span className="block font-semibold">{floorMap.label}</span>
                                            <span className="mt-0.5 block text-xs">
                                              {availableFloorSeats} libres · {floorMap.seats.length} asientos
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                    {floorMaps.filter((floorMap) => floorMap.floor === selectedFloor).map((floorMap) => (
                                      <section
                                        key={floorMap.floor}
                                        role="tabpanel"
                                        aria-label={floorMap.label}
                                        className="client-section-enter mx-auto max-w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 shadow-sm sm:p-5"
                                      >
                                        <div className="mb-3 flex items-center justify-between gap-3">
                                          <div>
                                            <h4 className="font-bold text-slate-900">{floorMap.label}</h4>
                                            <p className="text-sm text-slate-600">
                                              Asientos {floorMap.seats[0]}–{floorMap.seats[floorMap.seats.length - 1]}
                                            </p>
                                          </div>
                                          <BusFront size={25} aria-hidden="true" className="text-red-700" />
                                        </div>
                                        <div className="overflow-x-auto rounded-2xl border-2 border-slate-300 bg-white p-3 sm:p-4">
                                          <div
                                            style={{
                                              minWidth: `max(100%, ${Math.ceil(floorMap.seats.length / 3) * 4.5}rem)`,
                                            }}
                                          >
                                            <div className="mb-3 flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 text-xs font-bold uppercase tracking-wider text-red-800">
                                              <span className="flex items-center gap-2">
                                                <BusFront size={17} aria-hidden="true" />
                                                Frente del bus
                                              </span>
                                              <span className="text-slate-600">Parte trasera</span>
                                            </div>
                                            <div
                                              className="grid gap-x-2 gap-y-2 sm:gap-x-3"
                                              style={{
                                                gridTemplateColumns: `repeat(${Math.ceil(floorMap.seats.length / 3)}, minmax(4.5rem, 1fr))`,
                                                gridTemplateRows: "3.25rem 3.25rem 1.5rem 3.25rem",
                                              }}
                                            >
                                              <div
                                                aria-hidden="true"
                                                className="flex items-center justify-center border-y border-dashed border-slate-300 text-[10px] font-semibold uppercase tracking-wider text-slate-500"
                                                style={{
                                                  gridColumn: `1 / span ${Math.ceil(floorMap.seats.length / 3)}`,
                                                  gridRow: 3,
                                                }}
                                              >
                                                Pasillo
                                              </div>
                                              {floorMap.seats.map((seat, index) => {
                                                const occupied = trip.asientosOcupados.includes(seat);
                                                const active = selectedSeats.includes(seat);
                                                const positionInRow = index % 3;
                                                const seatLocation =
                                                  positionInRow === 0
                                                    ? "Ventana"
                                                    : positionInRow === 1
                                                      ? "Pasillo"
                                                      : "Ventana y pasillo";
                                                const seatLocationDescription =
                                                  positionInRow === 0
                                                    ? "junto a la ventana"
                                                    : positionInRow === 1
                                                      ? "junto al pasillo"
                                                      : "junto a la ventana y al pasillo";
                                                const seatFare = tarifaParaAsiento(seat);
                                                return (
                                                  <button
                                                    key={seat}
                                                    type="button"
                                                    disabled={occupied}
                                                    aria-pressed={active}
                                                    aria-label={`Piso ${floorMap.floor}, asiento ${seat}, ${seatLocationDescription}${seatFare ? `, servicio ${seatFare.nombre}, ${formatCurrency(seatFare.precio)}` : ""}${occupied ? ", ocupado" : active ? ", seleccionado" : ", disponible"}`}
                                                    title={`Asiento ${seat}: ${seatLocation}${seatFare ? ` · ${seatFare.nombre} · ${formatCurrency(seatFare.precio)}` : ""}`}
                                                    onClick={() => {
                                                      if (occupied) return;
                                                      if (active) {
                                                        setSelectedSeats((current) => current.filter((value) => value !== seat));
                                                        setPassengers((current) => {
                                                          const next = { ...current };
                                                          delete next[seat];
                                                          return next;
                                                        });
                                                      } else {
                                                        setSelectedSeats((current) => [...current, seat].sort((a, b) => a - b));
                                                        setPassengers((current) => ({
                                                          ...current,
                                                          [seat]: selectedSeats.length === 0
                                                            ? passengerFromProfile()
                                                            : emptyPassenger(),
                                                        }));
                                                      }
                                                    }}
                                                    style={{
                                                      gridColumn: Math.floor(index / 3) + 1,
                                                      gridRow: [1, 2, 4][positionInRow],
                                                    }}
                                                    className={`mx-auto flex h-12 w-full max-w-24 flex-col items-center justify-center rounded-xl border font-bold shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 sm:h-13 ${
                                                      occupied
                                                        ? "cursor-not-allowed border-stone-300 bg-stone-200 text-stone-400"
                                                        : active
                                                          ? "border-[#c62828] bg-[#c62828] text-white shadow-md shadow-red-200"
                                                          : "border-stone-300 bg-white text-stone-700 hover:border-red-500 hover:bg-red-50"
                                                    }`}
                                                  >
                                                    <span className="text-sm leading-4">{seat}</span>
                                                    <span className="text-[9px] font-medium leading-3">
                                                      {positionInRow === 2 ? "Ventana + pasillo" : seatLocation}
                                                    </span>
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        </div>
                                      </section>
                                    ))}
                                  </section>

                                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-stone-700">
                                    <span className="flex items-center gap-2">
                                      <i className="h-4 w-4 rounded border border-stone-400 bg-white" />
                                      Libre
                                    </span>
                                    <span className="flex items-center gap-2">
                                      <i className="h-4 w-4 rounded border border-[#c62828] bg-[#c62828]" />
                                      Elegido
                                    </span>
                                    <span className="flex items-center gap-2">
                                      <i className="h-4 w-4 rounded border border-stone-400 bg-stone-200" />
                                      Ocupado
                                    </span>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setSeatStep("seats")}
                                    className="text-sm font-semibold text-red-800 underline underline-offset-4"
                                  >
                                    Volver al mapa de asientos
                                  </button>
                                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                                    <p className="text-sm font-semibold text-stone-800">
                                      Asientos elegidos: {selectedSeats.join(", ")}
                                    </p>
                                    <p className="mt-1 text-sm text-stone-600">
                                      Total: {formatCurrency(totalSeleccionado)}
                                    </p>
                                  </div>
                                  {duplicatePassengerDocument && (
                                    <p
                                      role="alert"
                                      className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
                                    >
                                      Cada persona debe tener un documento distinto.
                                    </p>
                                  )}
                                  <form id="reserve-form" onSubmit={reserve} className="space-y-4">
                                    <div>
                                      <h3 className="text-lg font-bold text-stone-900">
                                        Datos de cada pasajero
                                      </h3>
                                      <p className="mt-1 text-sm text-stone-600">
                                        Completa nombres, documento y parentesco para cada asiento.
                                      </p>
                                    </div>
                                    {selectedSeats.map((seat) => (
                                      <fieldset
                                        key={seat}
                                        className="client-section-enter grid gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:grid-cols-2"
                                      >
                                        <legend className="px-1 text-sm font-semibold text-stone-700">
                                          Asiento {seat} · {tarifaParaAsiento(seat)?.nombre ?? "Servicio"} · {formatCurrency(tarifaParaAsiento(seat)?.precio ?? 0)} · {trip.pisos === 2
                                            ? `Piso ${seat > lowerFloorSeats ? "superior" : "inferior"}`
                                            : "Piso único"}
                                        </legend>
                                        <label className="text-sm font-medium text-stone-700">
                                          Nombres
                                          <input
                                            autoComplete="given-name"
                                            required
                                            minLength={2}
                                            value={passengers[seat]?.nombres ?? ""}
                                            onChange={(event) => updatePassenger(seat, "nombres", event.target.value)}
                                            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5"
                                          />
                                        </label>
                                        <label className="text-sm font-medium text-stone-700">
                                          Apellidos
                                          <input
                                            required
                                            minLength={2}
                                            autoComplete="family-name"
                                            value={passengers[seat]?.apellidos ?? ""}
                                            onChange={(event) => updatePassenger(seat, "apellidos", event.target.value)}
                                            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5"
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
                                            onChange={(event) => updatePassenger(seat, "documento", event.target.value)}
                                            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5"
                                          />
                                        </label>
                                        <label className="text-sm font-medium text-stone-700">
                                          Parentesco contigo
                                          <select
                                            required
                                            value={passengers[seat]?.parentesco ?? ""}
                                            onChange={(event) => updatePassenger(seat, "parentesco", event.target.value)}
                                            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5"
                                          >
                                            <option value="" disabled>Elige una opción</option>
                                            {relationships.map((relationship) => (
                                              <option key={relationship} value={relationship}>
                                                {relationship}
                                              </option>
                                            ))}
                                          </select>
                                        </label>
                                      </fieldset>
                                    ))}
                                    <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
                                      Al continuar se registrará la reserva y se abrirá el QR demostrativo. Este pago no mueve dinero; si lo dejas pendiente, podrás retomarlo desde “Mis reservas y recibos”.
                                    </p>
                                  </form>
                                </>
                              )}
                            </div>
                            <footer className="flex flex-col gap-3 border-t border-stone-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                              <p className="text-sm font-medium text-stone-700" aria-live="polite">
                                {seatStep === "seats"
                                  ? `${selectedSeats.length} asiento(s) · ${formatCurrency(totalSeleccionado)}`
                                  : "Revisa los datos y continúa al pago."}
                              </p>
                              {seatStep === "seats" ? (
                                <button
                                  type="button"
                                  onClick={() => setSeatStep("passengers")}
                                  disabled={selectedSeats.length === 0}
                                  className="rounded-xl bg-[#c62828] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a61f1f] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  Continuar con los pasajeros
                                </button>
                              ) : (
                                <button
                                  type="submit"
                                  form="reserve-form"
                                  disabled={saving || duplicatePassengerDocument}
                                  className="rounded-xl bg-[#c62828] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a61f1f] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {saving
                                    ? "Registrando…"
                                    : `Reservar y continuar al pago · ${formatCurrency(totalSeleccionado)}`}
                                </button>
                              )}
                            </footer>
                          </div>
                        </section>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

        </>
      )}

      <p className="text-xs leading-5 text-stone-500">
        El QR disponible es demostrativo y no procesa pagos reales. Los recibos de pasaje son comprobantes internos, no facturas fiscales del SIAT.
      </p>
      <a
        href={`https://wa.me/${supportWhatsApp}?text=${encodeURIComponent("Hola, necesito ayuda con una salida o reserva de Transporte Tesla.")}`}
        target="_blank"
        rel="noreferrer"
        aria-label={`Contactar por WhatsApp al ${supportPhoneDisplay}`}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-emerald-950/20 transition duration-200 hover:-translate-y-1 hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      >
        <MessageCircle size={20} aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp · {supportPhoneDisplay}</span>
        <span className="sm:hidden">WhatsApp</span>
      </a>
    </div>
  );
}
