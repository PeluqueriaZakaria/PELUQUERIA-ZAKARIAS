import type { Metadata } from "next";
import { Legal } from "@/components/site/Legal";

export const metadata: Metadata = { title: "Política de cookies" };

export default function Page() {
  return (
    <Legal title="Política de cookies">
      <p>Esta web no usa cookies propias de publicidad ni de analítica.</p>
      <h2>Cookies técnicas</h2>
      <p>El panel privado de la peluquería usa cookies estrictamente necesarias para mantener la sesión iniciada. No requieren consentimiento.</p>
      <h2>Google Maps</h2>
      <p>La página de horario y ubicación muestra un mapa de Google Maps. Al cargarla, Google puede instalar sus propias cookies según su política de privacidad. Si no quieres que se carguen, no abras esa página o bloquea las cookies de terceros en tu navegador.</p>
    </Legal>
  );
}
