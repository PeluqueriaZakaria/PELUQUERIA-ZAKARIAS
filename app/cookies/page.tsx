import type { Metadata } from "next";
import { Legal } from "@/components/site/Legal";

export const metadata: Metadata = { title: "Política de cookies" };

export default function Page() {
  return (
    <Legal title="Política de cookies">
      <p>Esta web no usa cookies de publicidad ni de analítica, por eso no mostramos un banner de cookies.</p>
      <h2>Cookies técnicas</h2>
      <p>El panel privado de la peluquería usa cookies estrictamente necesarias para mantener la sesión iniciada. No requieren consentimiento.</p>
      <h2>Google Maps</h2>
      <p>El mapa de la sección de ubicación solo se carga si pulsas «Ver mapa». Al hacerlo, Google puede instalar sus propias cookies según su política de privacidad.</p>
    </Legal>
  );
}
