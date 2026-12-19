import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { ConfigProvider } from './ConfigContext.jsx';
import { AppStateProvider } from './AppState.jsx';
import AppShell from './AppShell.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConfigProvider>
      <AppStateProvider>
        <AppShell />
      </AppStateProvider>
    </ConfigProvider>
  </React.StrictMode>
);
