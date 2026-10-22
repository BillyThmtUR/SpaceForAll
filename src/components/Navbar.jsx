import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MENU, PLANET_BY_ID } from '../shared/planets';

const ICON = (file) => `${process.env.PUBLIC_URL}/img/planetsIcon/${file}`;

function Navbar() {
  const [solarOpen, setSolarOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const panel = useRef(null);

  // L'accueil ouvre le menu « Système solaire » via un événement.
  useEffect(() => {
    const open = () => {
      setSolarOpen(true);
      setMobileOpen(true);
    };
    window.addEventListener('openSolarSystem', open);
    return () => window.removeEventListener('openSolarSystem', open);
  }, []);

  useEffect(() => {
    setSolarOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!solarOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSolarOpen(false);
    };
    const outside = (e) => {
      if (panel.current && !panel.current.contains(e.target)) setSolarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', outside);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', outside);
    };
  }, [solarOpen]);

  const link = ({ isActive }) => `block py-2 px-3 hoverGradiantAnimator ${isActive ? 'text-[#00d0e3]' : ''}`;

  return (
    <>
      <div className="border-[1px] border-[#00d0e3] glow-effectNavbar" />
      <nav className="relative text-white bg-[#00d0e3]/[0.08] backdrop-blur-[6px] z-[1000]" aria-label="Navigation principale">
        <div className="flex flex-wrap gap-4 items-center justify-between mx-auto px-4 py-3 sm:pr-10">
          <Link to="/" className="flex items-center">
            <img src={`${process.env.PUBLIC_URL}/img/logo.png`} className="h-14 mr-1" alt="" />
            <div className="flex flex-col">
              <span className="text-2xl font-semibold whitespace-nowrap font-Orbitron">SpaceForAll</span>
              <span className="text-left text-sm font-thin signature">by Billy Thomont</span>
            </div>
          </Link>

          <button
            type="button"
            className="inline-flex items-center p-2 w-10 h-10 justify-center min-[1152px]:hidden"
            aria-expanded={mobileOpen}
            aria-controls="main-menu"
            aria-label="Menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            <svg className="w-5 h-5" aria-hidden="true" fill="none" viewBox="0 0 17 14">
              <path stroke="#00d0e3" strokeLinecap="round" strokeWidth="2" d="M1 1h15M1 7h15M1 13h15" />
            </svg>
          </button>

          <div id="main-menu" className={`${mobileOpen ? '' : 'hidden'} w-full min-[1152px]:block min-[1152px]:w-auto`}>
            <ul className="flex flex-col font-medium p-2 min-[1152px]:p-0 min-[1152px]:flex-row min-[1152px]:items-center min-[1152px]:space-x-6">
              <li>
                <NavLink to="/" end className={link}>Accueil</NavLink>
              </li>
              <li className="relative" ref={panel}>
                <button
                  type="button"
                  className="flex items-center gap-2 w-full py-2 px-3 hoverGradiantAnimator"
                  aria-expanded={solarOpen}
                  onClick={() => setSolarOpen((v) => !v)}
                >
                  Le système solaire
                  <svg className={`w-2.5 h-2.5 transition-transform ${solarOpen ? 'rotate-180' : ''}`} aria-hidden="true" fill="none" viewBox="0 0 10 6">
                    <path stroke="currentColor" strokeLinecap="round" strokeWidth="2" d="m1 1 4 4 4-4" />
                  </svg>
                </button>
                <AnimatePresence>
                  {solarOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, clipPath: 'inset(0 0 100% 0)' }}
                      animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25 }}
                      className="min-[1152px]:absolute min-[1152px]:right-0 min-[1152px]:top-full min-[1152px]:mt-3 min-[1152px]:w-[520px] hud-panel"
                    >
                      <div className="hud-panel__body grid sm:grid-cols-3 gap-4">
                        {MENU.map((group) => (
                          <div key={group.label}>
                            <div className="text-[0.62rem] font-Orbitron tracking-[0.2em] uppercase text-[#00d0e3] mb-2">{group.label}</div>
                            <ul className="space-y-1">
                              {group.items.map((id, i) => {
                                const p = PLANET_BY_ID.get(id);
                                return (
                                  <motion.li key={id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                                    <NavLink
                                      to={p.route}
                                      className={({ isActive }) => `flex items-center gap-2 px-2 py-1 hover:bg-[#00d0e3]/20 ${isActive ? 'bg-[#00d0e3]/20' : ''}`}
                                    >
                                      <img className="w-6 h-6" src={ICON(p.icon)} alt="" />
                                      {p.name}
                                    </NavLink>
                                  </motion.li>
                                );
                              })}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
              <li>
                <NavLink to="/musee" className={link}>
                  Musée 3D
                </NavLink>
              </li>
              <li>
                <NavLink to="/quiz" className={({ isActive }) => `${link({ isActive })} font-Orbitron`}>
                  Mission Altitude
                </NavLink>
              </li>
              <li>
                <NavLink to="/contact" className={link}>Nous contacter</NavLink>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    </>
  );
}

export default Navbar;
