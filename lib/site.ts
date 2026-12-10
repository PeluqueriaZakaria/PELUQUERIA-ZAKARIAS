export const site = {
  name: "Peluquería Zakarias",
  short: "Zakarias",
  street: "C. Virgen del Pilar, 2",
  city: "28500 Arganda del Rey, Madrid",
  phoneDisplay: "+34 697 92 62 77",
  phoneE164: "+34697926277",
  whatsapp: "https://wa.me/34697926277",
  maps: "https://maps.app.goo.gl/uxkUazsmgkruBpBn9",
  timezone: "Europe/Madrid",
  googlePlaceId: "ChIJ8-SCU-w_Qg0R1gJxOrzZNDs",
  googleMapsKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "",
  vapidPublicKey: "BJKtge6RBJAzCSp5YOevVgXraM5X0LTPvRPNsRXKjupegLeEmgLM1-W-7oVlb7_fJa_hrA5hWpvQNiuC-cm9cno",
} as const;

export const WEEKDAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
