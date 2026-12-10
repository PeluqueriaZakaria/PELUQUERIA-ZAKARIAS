import type { Metadata } from "next";
import { Legal } from "@/components/site/Legal";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function Page() {
  return (
    <Legal title="Política de privacidad">
      <h2>Responsable</h2>
      <p>
        <strong>[NOMBRE Y APELLIDOS O RAZÓN SOCIAL DEL TITULAR]</strong>, NIF <strong>[NIF]</strong>, {site.street}, {site.city}. Teléfono {site.phoneDisplay}. Email de contacto: <strong>[EMAIL]</strong>.
      </p>
      <h2>Qué datos tratamos y para qué</h2>
      <ul>
        <li>Nombre, apellidos (si los das), teléfono, email (si lo das) y observaciones: para gestionar tu cita, confirmártela, recordártela y avisarte de cambios.</li>
        <li>Historial de citas y visitas: para atenderte mejor y, si participas, para el programa de fidelización.</li>
        <li>Si lo aceptas expresamente: para enviarte avisos y promociones de la peluquería.</li>
      </ul>
      <h2>Base legal</h2>
      <p>La gestión de la cita se basa en la relación precontractual y contractual que solicitas al reservar. Las comunicaciones comerciales se basan en tu consentimiento, que puedes retirar en cualquier momento.</p>
      <h2>Conservación</h2>
      <p>Conservamos los datos mientras seas cliente y, después, durante los plazos legales de prescripción. Puedes pedir su supresión antes.</p>
      <h2>Destinatarios</h2>
      <p>No cedemos tus datos a terceros. Usamos proveedores que los tratan por nuestra cuenta: alojamiento de la web y base de datos (Supabase, servidores en la Unión Europea) y, si se activan, proveedores de envío de email o WhatsApp.</p>
      <h2>Tus derechos</h2>
      <p>Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a <strong>[EMAIL]</strong> o en el propio local. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
      <h2>Menores</h2>
      <p>Las reservas para menores de 14 años deben hacerlas sus padres o tutores.</p>
    </Legal>
  );
}
