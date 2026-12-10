import { publicClient } from "@/lib/supabase/public";
import { bookingSchema, manageSchema, slotsSchema, type BookingInput } from "@/lib/validation/booking";
import type { ActionResult, Booking, Catalog } from "@/types";

const NOT_CONFIGURED = "Las reservas online todavía no están conectadas. Llámanos o escríbenos por WhatsApp.";

const ERRORS: Record<string, string> = {
  SLOT_UNAVAILABLE: "Esa hora se acaba de ocupar. Elige otra, por favor.",
  TOO_MANY_BOOKINGS: "Ya tienes varias citas pendientes con este teléfono. Cancela una o llámanos.",
  SERVICE_UNAVAILABLE: "Ese servicio ya no está disponible.",
  PRIVACY_REQUIRED: "Tienes que aceptar la política de privacidad para reservar.",
  INVALID_NAME: "Revisa el nombre.",
  INVALID_PHONE: "Revisa el teléfono.",
  INVALID_EMAIL: "Revisa el email.",
  INVALID_NOTES: "Las observaciones son demasiado largas.",
  NOT_FOUND: "No encontramos esa reserva.",
  NOT_CANCELLABLE: "Esta cita ya no se puede cancelar.",
  TOO_LATE: "Queda muy poco para la cita y ya no se puede cancelar online. Llámanos, por favor.",
};

export const SLOT_TAKEN = ERRORS.SLOT_UNAVAILABLE;

function friendly(message: string | undefined) {
  const key = Object.keys(ERRORS).find((k) => message?.includes(k));
  return key ? ERRORS[key] : "No hemos podido completar la operación. Inténtalo de nuevo en un momento.";
}

let catalogPromise: Promise<Catalog | null> | null = null;

export function loadCatalog(): Promise<Catalog | null> {
  catalogPromise ??= fetchCatalog().catch((e) => {
    catalogPromise = null;
    throw e;
  });
  return catalogPromise;
}

async function fetchCatalog(): Promise<Catalog | null> {
  const db = publicClient();
  if (!db) return null;

  const [services, employees, links, hours, config] = await Promise.all([
    db.from("services").select("id, slug, name, description, price_cents, duration_min, image_url").eq("active", true).order("sort_order"),
    db.from("employees").select("id, name, photo_url").eq("active", true).order("sort_order"),
    db.from("employee_services").select("employee_id, service_id"),
    db.from("business_hours").select("weekday, opens, closes").order("weekday").order("opens"),
    db.rpc("get_public_config"),
  ]);

  const failed = [services, employees, links, hours, config].find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);

  return {
    services: services.data ?? [],
    employees: (employees.data ?? []).map((e) => ({
      ...e,
      service_ids: (links.data ?? []).filter((l) => l.employee_id === e.id).map((l) => l.service_id),
    })),
    hours: hours.data ?? [],
    config: config.data,
  };
}

export async function getSlots(input: { serviceId: string; employeeId: string; day: string }): Promise<ActionResult<string[]>> {
  const parsed = slotsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Fecha no válida." };
  const db = publicClient();
  if (!db) return { ok: false, error: NOT_CONFIGURED };

  const { data, error } = await db.rpc("get_available_slots", {
    p_service_id: parsed.data.serviceId,
    p_employee_id: parsed.data.employeeId,
    p_day: parsed.data.day,
  });
  if (error) return { ok: false, error: "No hemos podido cargar las horas. Inténtalo de nuevo." };
  return { ok: true, data: (data as { slot: string }[]).map((r) => r.slot) };
}

export async function createBooking(input: BookingInput): Promise<ActionResult<{ code: string; token: string }>> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  const db = publicClient();
  if (!db) return { ok: false, error: NOT_CONFIGURED };

  const v = parsed.data;
  const { data, error } = await db.rpc("create_booking", {
    p_service_id: v.serviceId,
    p_employee_id: v.employeeId,
    p_starts_at: v.startsAt,
    p_first_name: v.firstName,
    p_last_name: v.lastName,
    p_phone: v.phone,
    p_email: v.email,
    p_notes: v.notes,
    p_privacy: v.privacy,
    p_marketing: v.marketing,
  });
  if (error || !data) return { ok: false, error: friendly(error?.message) };
  return { ok: true, data: data as { code: string; token: string } };
}

export async function getBooking(input: { code: string | null; token: string | null }): Promise<Booking | null> {
  const parsed = manageSchema.safeParse(input);
  const db = publicClient();
  if (!parsed.success || !db) return null;
  const { data } = await db.rpc("get_booking", { p_code: parsed.data.code, p_token: parsed.data.token });
  return (data as Booking | null) ?? null;
}

export async function cancelBooking(input: { code: string; token: string }): Promise<ActionResult> {
  const parsed = manageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: ERRORS.NOT_FOUND };
  const db = publicClient();
  if (!db) return { ok: false, error: NOT_CONFIGURED };

  const { error } = await db.rpc("cancel_booking", { p_code: parsed.data.code, p_token: parsed.data.token });
  if (error) return { ok: false, error: friendly(error.message) };
  return { ok: true, data: undefined };
}

export type Account = {
  first_name: string;
  last_name: string | null;
  phone: string;
  member_since?: string;
  stamps_per_visit?: number;
  stamps: number;
  total_visits: number;
  rewards: { name: string; description: string | null; visits_required: number }[];
  appointments: { code: string; status: Booking["status"]; starts_at: string; price_cents: number; service: string; employee: string; can_cancel: boolean }[];
  cancel_limit_hours: number;
};

export async function customerLogin(name: string, phone: string): Promise<ActionResult<string>> {
  const db = publicClient();
  if (!db) return { ok: false, error: NOT_CONFIGURED };
  const { data, error } = await db.rpc("customer_login", { p_name: name, p_phone: phone });
  if (error || !data) return { ok: false, error: "No hemos podido comprobar tus datos. Inténtalo de nuevo." };
  if (data.error === "TOO_MANY_ATTEMPTS") return { ok: false, error: "Demasiados intentos. Espera 15 minutos y vuelve a probar." };
  if (data.error || !data.token) return { ok: false, error: "El nombre y el teléfono no coinciden con ninguna reserva. Escríbelos igual que al reservar." };
  return { ok: true, data: data.token as string };
}

export async function getMyAccount(token: string): Promise<Account | null> {
  const db = publicClient();
  if (!db) return null;
  const { data } = await db.rpc("get_my_account", { p_token: token });
  return (data as Account | null) ?? null;
}

export async function cancelMyBooking(token: string, code: string): Promise<ActionResult> {
  const db = publicClient();
  if (!db) return { ok: false, error: NOT_CONFIGURED };
  const { error } = await db.rpc("cancel_my_booking", { p_token: token, p_code: code });
  if (error) return { ok: false, error: friendly(error.message) };
  return { ok: true, data: undefined };
}
