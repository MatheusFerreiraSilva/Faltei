import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { avisar } from './visual/Aviso';

// Versão nova espera a pessoa: nunca recarrega no meio de um registro. Sem o toque, ela entra na próxima abertura.
const atualizar = registerSW({
  immediate: true,
  onNeedRefresh: () => avisar('Tem versão nova do Faltei', () => void atualizar(true), 'Atualizar'),
});

createRoot(document.getElementById('root')!).render(<App />);
