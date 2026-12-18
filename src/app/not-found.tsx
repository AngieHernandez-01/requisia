import Link from 'next/link';

export default function NotFound() {
  return <main className="shell">
    <p className="eyebrow">NO ENCONTRADO</p>
    <h1>Este proyecto no está disponible.</h1>
    <p className="lead">Es posible que el enlace no sea válido o que el proyecto ya no exista.</p>
    <Link href="/" className="back-link">Volver a los proyectos</Link>
  </main>;
}
