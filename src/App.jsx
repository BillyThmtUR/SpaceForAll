import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';

import './App.css';
import './components/hud/hud.css';

import Navbar from './components/Navbar';
import Accueil from './components/Accueil';
import { PLANETS } from './shared/planets';

// Les pages lourdes (Three.js, quiz, administration) sont chargées à la demande.
const PlanetPage = lazy(() => import('./components/planet/PlanetPage'));
const QuizApp = lazy(() => import('./quiz/QuizApp'));
const SchoolAdmin = lazy(() => import('./admin/SchoolAdmin'));
const SuperAdmin = lazy(() => import('./admin/SuperAdmin'));
const Contact = lazy(() => import('./components/Contact'));
const MuseumPage = lazy(() => import('./museum/MuseumPage'));
const ArPage = lazy(() => import('./components/ar/ArPage'));

AOS.init();

function Fallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center font-Orbitron text-[#00d0e3] tracking-[0.3em] animate-pulse">
      CHARGEMENT DU MODULE…
    </div>
  );
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <Router basename={process.env.PUBLIC_URL || undefined}>
      <ScrollTop />
      <Navbar />
      <Suspense fallback={<Fallback />}>
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/spaceforall" element={<Navigate to="/" replace />} />
          {PLANETS.map((planet) => (
            <Route key={planet.id} path={planet.route} element={<PlanetPage key={planet.id} planet={planet} />} />
          ))}
          <Route path="/quiz" element={<QuizApp />} />
          <Route path="/musee" element={<MuseumPage />} />
          <Route path="/ra/:id" element={<ArPage />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/ecole/:token" element={<SchoolAdmin />} />
          <Route path="/super" element={<SuperAdmin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
}
