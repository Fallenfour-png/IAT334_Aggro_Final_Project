import { Navigate, Route, Routes, ScrollRestoration, useLocation } from 'react-router-dom';
import { AnalyticsPage } from './pages/Analytics/AnalyticsPage';
import { ConnectPage } from './pages/Connect/ConnectPage';
import { GamesPage } from './pages/Games/GamesPage';
import { HomePage } from './pages/Home/HomePage';
import { PlanPage } from './pages/Plan/PlanPage';
import { HowItWorksPage } from './pages/Product/HowItWorksPage';
import { LandingPage } from './pages/Product/LandingPage';
import { ProcessPage } from './pages/Product/ProcessPage';
import { ProductLayout } from './pages/Product/ProductLayout';
import { TeamPage } from './pages/Product/TeamPage';
import { SettingsPage } from './pages/Settings/SettingsPage';

/** The marketing site used to live under /product; old links keep working (hash included). */
function FromProduct() {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={`${pathname.replace(/^\/product/, '') || '/'}${search}${hash}`} replace />;
}

export default function App() {
  return (
    <>
    {/* New pages open at the top; Back restores where you were; "/plan#goals" scrolls to that card. */}
    <ScrollRestoration />
    <Routes>
      {/* Marketing site is the front door; it leads into the live demo (/games). */}
      <Route path="/" element={<ProductLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="how-it-works" element={<HowItWorksPage />} />
        <Route path="process" element={<ProcessPage />} />
        <Route path="team" element={<TeamPage />} />
      </Route>
      <Route path="/product/*" element={<FromProduct />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/analytics" element={<AnalyticsPage />} />
      <Route path="/plan" element={<PlanPage />} />
      <Route path="/connect" element={<ConnectPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/games" element={<GamesPage />} />
      <Route path="/games/new" element={<Navigate to="/games?new=1" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
