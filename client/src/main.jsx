import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { FocusToolsProvider } from './context/FocusToolsContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './hooks/useTheme';
import './styles/global.css';
import './styles/auth.css';
import './styles/dashboard.css';
import './styles/room.css';
import './styles/history.css';
import './styles/premium.css';
import './styles/study-assistant.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <SocketProvider>
              <FocusToolsProvider>
                <App />
              </FocusToolsProvider>
            </SocketProvider>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>,
);
