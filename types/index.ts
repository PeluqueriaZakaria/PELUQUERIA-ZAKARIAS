export type Service = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price_cents: number;
  duration_min: number;
  image_url: string | null;
};

export type Employee = {
  id: string;
  name: string;
  photo_url: string | null;
  service_ids: string[];
};

export type HoursRange = { weekday: number; opens: string; closes: string };

export type PublicConfig = {
  booking_enabled: boolean;
  max_advance_days: number;
  cancel_limit_hours: number;
  timezone: string;
};

export type Catalog = {
  services: Service[];
  employees: Employee[];
  hours: HoursRange[];
  config: PublicConfig;
};

export type Booking = {
  code: string;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
  starts_at: string;
  ends_at: string;
  price_cents: number;
  service: string;
  employee: string;
  first_name: string;
  can_cancel: boolean;
  cancel_limit_hours: number;
};

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
