import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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
import Dashboard from './pages/Dashboard';
import Planner from './pages/Planner';
import Doctor from './pages/Doctor';
import Schemes from './pages/Schemes';
import ScienceLab from './pages/ScienceLab';
import Auth from './pages/Auth';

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
