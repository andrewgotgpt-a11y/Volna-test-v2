import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { initVkBridgeEarly } from './hooks/useVkMiniApp';
import './index.css';

// Signal readiness to VK Mini Apps host immediately before React mounts
initVkBridgeEarly();

createRoot(document.getElementById('root')!).render(<App />);
