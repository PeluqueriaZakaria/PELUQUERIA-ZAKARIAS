export type Status = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";

export type Appt = {
  id: string;
  code: string;
  starts_at: string;
  ends_at: string;
  status: Status;
  price_cents: number;
  source: "online" | "manual" | "walk_in";
  customer_notes: string | null;
  internal_notes: string | null;
  customer: { id: string; first_name: string; last_name: string | null; phone: string | null } | null;
  service: { id: string; name: string } | null;
  employee: { id: string; name: string } | null;
};

export const APPT_SELECT =
  "id, code, starts_at, ends_at, status, price_cents, source, customer_notes, internal_notes, customer:customers(id, first_name, last_name, phone), service:services(id, name), employee:employees(id, name)";

export const STATUS_LABEL: Record<Status, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
  no_show: "No presentado",
};

export const STATUS_CLASS: Record<Status, string> = {
  pending: "border border-dashed border-fg text-fg",
  confirmed: "bg-soft text-accent",
  completed: "bg-accent text-on-accent",
  cancelled: "bg-surface text-muted line-through",
  no_show: "bg-danger/10 text-danger",
};

export const ADMIN_ERRORS: Record<string, string> = {
  SLOT_UNAVAILABLE: "Esa hora se solapa con otra cita.",
  INVALID_NAME: "Escribe el nombre del cliente.",
  INVALID_PHONE: "El teléfono no es válido.",
  FORBIDDEN: "Tu usuario no tiene permiso para esto.",
  NOT_ENOUGH_STAMPS: "No tiene sellos suficientes.",
};

export function adminError(message?: string) {
  const k = Object.keys(ADMIN_ERRORS).find((x) => message?.includes(x));
  return k ? ADMIN_ERRORS[k] : "No se ha podido guardar. Inténtalo de nuevo.";
}

export function fullName(c: Appt["customer"]) {
  return c ? `${c.first_name} ${c.last_name ?? ""}`.trim() : "Cliente";
}
