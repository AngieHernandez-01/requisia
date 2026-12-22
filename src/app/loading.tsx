import { AnimatedBrandMark } from '../components/ui/brand-splash.tsx';

export default function Loading() {
  return (
    <main className="route-loader" aria-label="Cargando">
      <div className="route-loader-inner">
        <AnimatedBrandMark size={64} loop />
        <span className="route-loader-text">Cargando…</span>
      </div>
    </main>
  );
}
