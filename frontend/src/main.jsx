import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SignalRProvider } from './context/SignalRContext';
import { ConfirmProvider } from './context/ConfirmContext';
import App from './App';
import './styles/tokens.css';
import './styles/global.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <SignalRProvider>
            <ConfirmProvider>
              <App />
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 3200,
                  style: {
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: '13px',
                    fontWeight: 500,
                    borderRadius: '12px',
                    background: 'var(--bg-card)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.16)',
                  },
                }}
              />
            </ConfirmProvider>
          </SignalRProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
