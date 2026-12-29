import React, { useCallback, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { Toast } from './components/Toast';
import { useTheme } from './hooks/useTheme';
import { AboutPage } from './pages/AboutPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';

export const App: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      timerRef.current = null;
    }, 2400);
  }, []);

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-[#F8F9FC] text-slate-900 transition-colors duration-300 dark:bg-navy-950 dark:text-slate-100">
        {/* Subtle ambient lavender glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 -z-0 h-80 bg-gradient-to-b from-brand-100/45 via-transparent to-transparent dark:from-brand-900/20"
        />

        <div className="relative z-10 flex min-h-screen flex-col">
          <Navbar theme={theme} onToggleTheme={toggleTheme} />

          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage onNotify={notify} />} />
              <Route path="/history" element={<HistoryPage onNotify={notify} />} />
              <Route path="/about" element={<AboutPage />} />
            </Routes>
          </main>

          <Footer />
        </div>

        <Toast message={toastMessage} />
      </div>
    </BrowserRouter>
  );
};

export default App;
