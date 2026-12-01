import { ConvexError } from "convex/values";
import type { AriaAttributes } from "react";
import { z, type ZodError } from "zod";

const spanishErrorMap: z.ZodErrorMap = (issue, context) => {
  if (issue.code === z.ZodIssueCode.invalid_type) {
    return {
      message:
        issue.received === "undefined"
          ? "Este campo es obligatorio."
          : "El valor ingresado no es válido.",
    };
  }
  if (issue.code === z.ZodIssueCode.too_small) {
    return {
      message:
        issue.type === "string"
          ? `Debe tener al menos ${issue.minimum} caracteres.`
          : `El valor debe ser igual o mayor que ${issue.minimum}.`,
    };
  }
  if (issue.code === z.ZodIssueCode.too_big) {
    return {
      message:
        issue.type === "string"
          ? `No puede superar ${issue.maximum} caracteres.`
          : `El valor no puede ser mayor que ${issue.maximum}.`,
    };
  }
  if (issue.code === z.ZodIssueCode.invalid_string && issue.validation === "email") {
    return { message: "Ingresa un correo electrónico válido." };
  }
  return { message: context.defaultError || "El valor ingresado no es válido." };
};

z.setErrorMap(spanishErrorMap);

export type FieldErrors = Record<string, string>;

export function getFieldErrors(error: ZodError): FieldErrors {
  return error.issues.reduce<FieldErrors>((errors, issue) => {
    const field =
      issue.path[0] === "caracteristicas"
        ? "caracteristicas"
        : issue.path.join(".");
    if (field && !errors[field]) errors[field] = issue.message;
    return errors;
  }, {});
}

export function getConvexErrorMessage(
  cause: unknown,
  fallback: string,
): string {
  if (cause instanceof ConvexError) {
    if (typeof cause.data === "string") return cause.data;
    if (
      cause.data &&
      typeof cause.data === "object" &&
      "message" in cause.data &&
      typeof cause.data.message === "string"
    ) {
      return cause.data.message;
    }
  }
  return cause instanceof Error
    ? cause.message.replace(/^Uncaught Error:\s*/, "")
    : fallback;
}

export function trimmedText(label: string, min = 1, max = 120) {
  return z
    .string()
    .trim()
    .min(min, `${label} debe tener al menos ${min} caracteres.`)
    .max(max, `${label} no puede superar ${max} caracteres.`);
}

const ciSchema = z.string().regex(/^\d{5,10}(?:[-/][A-Za-z0-9]{1,5})?$/, {
  message: "Ingresa una CI boliviana válida (5–10 dígitos y extensión opcional).",
});

const nitSchema = z.string().regex(/^\d{7,12}$/, {
  message: "Ingresa un NIT boliviano válido de 7 a 12 dígitos.",
});

export const ciNitBoliviaSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s+/g, ""))
  .refine((value) => ciSchema.safeParse(value).success || nitSchema.safeParse(value).success, {
    message: "Ingresa una CI o NIT boliviano válido.",
  });

export const telefonoBoliviaSchema = z
  .string()
  .trim()
  .regex(/^(?:\+591\s?)?[67]\d{7}$/, {
    message: "Ingresa un celular boliviano de 8 dígitos que empiece con 6 o 7 (opcional +591).",
  });

export const correoSchema = z
  .string()
  .trim()
  .max(254, "El correo no puede superar 254 caracteres.")
  .refine((value) => value === "" || z.string().email().safeParse(value).success, {
    message: "Ingresa un correo electrónico válido.",
  });

export const correoRequeridoSchema = z
  .string()
  .trim()
  .min(1, "El correo electrónico es obligatorio.")
  .email("Ingresa un correo electrónico válido.")
  .max(254, "El correo no puede superar 254 caracteres.");

export const montoBobSchema = z
  .union([z.string(), z.number()])
  .transform((value, context) => {
    if (typeof value === "string") {
      const normalized = value.trim();
      if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ingresa un monto en BOB con máximo 2 decimales.",
        });
        return z.NEVER;
      }
      value = Number(normalized);
    }
    if (!Number.isFinite(value) || value <= 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El monto debe ser positivo.",
      });
      return z.NEVER;
    }
    if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-8) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El monto no puede tener más de 2 decimales.",
      });
      return z.NEVER;
    }
    return value;
  });

export const fechaBoliviaSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, {
  message: "Selecciona una fecha válida.",
});

export const horaBoliviaSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, {
  message: "Selecciona una hora válida.",
});

export const fechaHoraFuturaSchema = z
  .object({
    fecha: fechaBoliviaSchema,
    hora: horaBoliviaSchema,
  })
  .superRefine(({ fecha, hora }, context) => {
    const [year, month, day] = fecha.split("-").map(Number);
    const [hours, minutes] = hora.split(":").map(Number);
    const date = new Date(`${fecha}T${hora}:00-04:00`);
    const calendarDate = new Date(Date.UTC(year, month - 1, day));
    if (
      calendarDate.getUTCFullYear() !== year ||
      calendarDate.getUTCMonth() + 1 !== month ||
      calendarDate.getUTCDate() !== day ||
      Number.isNaN(date.getTime()) ||
      Number.isNaN(hours) ||
      Number.isNaN(minutes)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fecha"],
        message: "Selecciona una fecha y hora válidas.",
      });
    } else if (date.getTime() <= Date.now()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fecha"],
        message: "La fecha y hora deben ser futuras en Bolivia.",
      });
    }
  });

export const nombreVehiculoSchema = trimmedText("El nombre del vehículo", 2, 80);

export const patenteVehiculoSchema = z
  .string()
  .trim()
  .max(24, "La placa no puede superar 24 caracteres.")
  .refine(
    (value) => value === "" || /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(value),
    "Usa letras, números y guiones; por ejemplo BO-001.",
  );

export const capacidadVehiculoSchema = z.coerce
  .number()
  .int("La capacidad debe ser un número entero.")
  .min(2, "La capacidad debe ser de al menos 2 asientos.")
  .max(200, "La capacidad no puede superar 200 asientos.");

export const asientosPisoSchema = z.coerce
  .number()
  .int("La cantidad de asientos debe ser un número entero.")
  .min(1, "Debe haber al menos un asiento en el piso inferior.");

export const anioVehiculoSchema = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.coerce
    .number()
    .int("El año debe ser un número entero.")
    .min(1900, "El año debe ser 1900 o posterior.")
    .max(new Date().getFullYear() + 1, "El año no puede ser futuro.")
    .optional(),
);

export const descripcionVehiculoSchema = z
  .string()
  .trim()
  .max(2000, "La descripción no puede superar 2000 caracteres.");

export const caracteristicasVehiculoSchema = z
  .string()
  .trim()
  .max(2000, "Las características no pueden superar 2000 caracteres.")
  .transform((value) => value.split("\n").map((item) => item.trim()).filter(Boolean))
  .pipe(
    z.array(
      z.string().min(1).max(100, "Cada característica no puede superar 100 caracteres."),
    ).max(20, "Registra un máximo de 20 características."),
  );

export function fieldErrorFor(
  errors: FieldErrors,
  field: string,
): Pick<AriaAttributes, "aria-invalid" | "aria-describedby"> {
  return errors[field]
    ? { "aria-invalid": true, "aria-describedby": `${field}-error` }
    : { "aria-invalid": false };
}
