import { z } from "zod";

export function normalizePhone(raw: string) {
  const p = raw.replace(/[\s\-.()]/g, "");
  if (/^[6789]\d{8}$/.test(p)) return `+34${p}`;
  if (/^00\d{8,15}$/.test(p)) return `+${p.slice(2)}`;
  return p;
}

export const slotsSchema = z.object({
  serviceId: z.uuid(),
  employeeId: z.uuid(),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const bookingSchema = z.object({
  serviceId: z.uuid(),
  employeeId: z.uuid(),
  startsAt: z.iso.datetime({ offset: true }),
  firstName: z.string().trim().min(1, "Escribe tu nombre.").max(60, "El nombre es demasiado largo."),
  lastName: z.string().trim().max(80).optional().default(""),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine((p) => /^\+\d{8,15}$/.test(p), "Escribe un teléfono válido, por ejemplo 600 123 456."),
  email: z.union([z.literal(""), z.email("El email no parece válido.")]).optional().default(""),
  notes: z.string().trim().max(500, "Máximo 500 caracteres.").optional().default(""),
  privacy: z.literal(true, "Tienes que aceptar la política de privacidad para reservar."),
  marketing: z.boolean().optional().default(false),
});

export type BookingInput = z.input<typeof bookingSchema>;

export const manageSchema = z.object({
  code: z.string().regex(/^ZK-[A-Z0-9]{6}$/i),
  token: z.uuid(),
});
