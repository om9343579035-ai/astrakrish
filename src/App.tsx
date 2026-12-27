import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ModeProvider } from './context/ModeContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LanguageWelcomeModal from './components/LanguageWelcomeModal';
import InstallAppBanner from './components/InstallAppBanner';
import Home from './pages/Home';

// Route-level code splitting keeps initial mobile bundle lightweight
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Planner = lazy(() => import('./pages/Planner'));
const Doctor = lazy(() => import('./pages/Doctor'));
const Schemes = lazy(() => import('./pages/Schemes'));
const ScienceLab = lazy(() => import('./pages/ScienceLab'));
const Auth = lazy(() => import('./pages/Auth'));

function RouteLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-8 text-sm font-semibold text-[#475569] dark:text-[#94A3B8]">
      <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#15803D] dark:text-[#22C55E]" />
      Loading…
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ModeProvider>
        <LanguageProvider>
          <AuthProvider>
            <LocationProvider>
              <BrowserRouter>
                <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A] transition-colors dark:bg-[#0B1120] dark:text-[#F1F5F9]">
                  <Navbar />
                  <LanguageWelcomeModal />
                  <main className="flex-1">
                    <Suspense fallback={<RouteLoader />}>
                      <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/map" element={<Dashboard />} />
                        <Route path="/planner" element={<Planner />} />
                        <Route path="/doctor" element={<Doctor />} />
                        <Route path="/schemes" element={<Schemes />} />
                        <Route path="/science" element={<ScienceLab />} />
                        <Route path="/auth" element={<Auth />} />

                        {/* Clean redirects from legacy routes */}
                        <Route path="/dashboard" element={<Navigate to="/map" replace />} />
                        <Route path="/analytics" element={<Navigate to="/science" replace />} />
                        <Route path="/methodology" element={<Navigate to="/science" replace />} />
                        <Route path="/copilot" element={<Navigate to="/doctor" replace />} />

                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Routes>
                    </Suspense>
                  </main>
                  <Footer />
                  <InstallAppBanner />
                </div>
              </BrowserRouter>
            </LocationProvider>
          </AuthProvider>
        </LanguageProvider>
      </ModeProvider>
    </ThemeProvider>
  );
}
