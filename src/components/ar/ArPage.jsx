import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { GlitchTitle, HudPanel, Starfield } from '../hud/Hud';
import { PLANET_BY_ID, PLANETS } from '../../shared/planets';
import ArViewer, { arLabel, isMobileDevice } from './ArViewer';
import ArButton from './ArButton';

/**
 * Page cible du QR code : poser un astre dans son salon.
 * Modèles : public/ar/<astre>.glb (scripts/make-ar-models.py).
 */
export default function ArPage() {
  const { id } = useParams();
  const planet = PLANET_BY_ID.get(id);
  const [status, setStatus] = useState(null);
  const mobile = isMobileDevice();

  useEffect(() => {
    if (planet) document.title = `${planet.name} en réalité augmentée · SpaceForAll`;
  }, [planet]);

  if (!planet) return <Navigate to="/" replace />;

  return (
    <main className="relative min-h-[calc(100vh-96px)] text-white">
      <Starfield />
      <div className="max-w-6xl mx-auto px-4 py-6 grid lg:grid-cols-[1.4fr_1fr] gap-6">
        <div className="relative hud-panel min-h-[60vh]">
          <ArViewer key={planet.id} planet={planet} onStatus={setStatus} />
        </div>

        <div className="flex flex-col gap-5">
          <HudPanel title="Réalité augmentée" code="AR-MODE" scan>
            <GlitchTitle text={planet.name} className="text-3xl" />
            <p className="text-sm text-white/80 mt-2">
              Pose {arLabel(planet)} dans ta pièce, tourne autour, approche-toi : le globe mesure 40 cm, écarte deux doigts pour l'agrandir.
            </p>
            {mobile ? (
              <ol className="text-sm mt-3 space-y-1 list-decimal list-inside text-white/85">
                <li>Appuie sur « Placer … dans mon salon ».</li>
                <li>Autorise la caméra, puis balaie lentement le sol.</li>
                <li>Touche l'écran pour poser l'astre.</li>
              </ol>
            ) : (
              <div className="mt-4">
                <ArButton planet={planet} />
              </div>
            )}
            {status === 'unsupported' && mobile && (
              <p className="text-xs text-[var(--hud-gold)] mt-3">
                Cet appareil ne permet pas la réalité augmentée dans le navigateur : il faut un téléphone Android compatible ARCore (Chrome) ou un iPhone / iPad (Safari).
              </p>
            )}
            {status === 'failed' && <p className="text-xs text-[var(--hud-ko)] mt-3">La session de réalité augmentée n'a pas pu démarrer.</p>}
          </HudPanel>

          <HudPanel title="Autres astres" code="CATALOG">
            <div className="grid grid-cols-5 gap-2">
              {PLANETS.map((p) => (
                <Link
                  key={p.id}
                  to={`/ra/${p.id}`}
                  className={`flex flex-col items-center gap-1 p-1 text-[0.6rem] text-center border ${p.id === planet.id ? 'border-[var(--hud)] bg-[var(--hud-soft)]' : 'border-transparent hover:border-[var(--hud-line)]'}`}
                >
                  <img src={`${process.env.PUBLIC_URL}/img/planetsIcon/${p.icon}`} alt="" className="w-8 h-8" />
                  {p.name.replace(/^L[ae] /, '')}
                </Link>
              ))}
            </div>
          </HudPanel>

          <Link to={planet.route} className="hud-btn">← Fiche complète de {planet.name}</Link>
        </div>
      </div>
    </main>
  );
}
