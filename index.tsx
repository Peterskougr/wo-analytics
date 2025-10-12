import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import L from 'leaflet';

// HACK: Expose Leaflet's 'L' object to the window. This is a common requirement for older Leaflet plugins 
// like 'leaflet-heat' that were not designed as true ES modules and expect a global 'L' to attach to.
// By doing this in the entrypoint, we guarantee it's available before any component code runs.
if (typeof window !== 'undefined') {
  (window as any).L = L;
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);