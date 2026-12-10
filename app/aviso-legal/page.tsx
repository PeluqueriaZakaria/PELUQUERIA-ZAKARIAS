import type { Metadata } from "next";
import { Legal } from "@/components/site/Legal";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Aviso legal" };

export default function Page() {
  return (
    <Legal title="Aviso legal">
      <h2>Titular de la web</h2>
      <p>
        <strong>[NOMBRE Y APELLIDOS O RAZÓN SOCIAL DEL TITULAR]</strong>, NIF <strong>[NIF]</strong>, con domicilio en {site.street}, {site.city}. Teléfono {site.phoneDisplay}. Email: <strong>[EMAIL]</strong>.
      </p>
      <h2>Objeto</h2>
      <p>Esta web informa sobre los servicios de {site.name} y permite reservar cita online. Los precios mostrados incluyen impuestos y se pagan en el local.</p>
      <h2>Reservas</h2>
      <p>La reserva no exige pago por adelantado. Puedes cancelarla desde el enlace de tu reserva dentro del plazo indicado en ella o llamando al local.</p>
      <h2>Propiedad intelectual</h2>
      <p>Los textos, fotografías y vídeos de esta web pertenecen a su titular o se usan con autorización. No se permite su reutilización sin permiso.</p>
      <h2>Legislación aplicable</h2>
      <p>Este aviso se rige por la legislación española.</p>
    </Legal>
  );
}
