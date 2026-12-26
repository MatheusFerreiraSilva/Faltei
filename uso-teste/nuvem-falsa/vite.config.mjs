// Compila o app com o Firebase de mentira, só para `conta.spec.mjs`. Nunca é publicado.
import path from 'node:path';
import appConfig from '../../vite.config.ts';

const config = appConfig();
const raiz = path.resolve(import.meta.dirname, '../..');
export default {
  ...config,
  root: raiz,
  plugins: [
    {
      name: 'nuvem-falsa',
      enforce: 'pre',
      resolveId: (id, de) => {
        if (id === 'virtual:pwa-register') return '\0pwa';
        return id === './firebase' && de?.replaceAll('\\', '/').endsWith('/src/lib/nuvem.ts')
          ? path.join(import.meta.dirname, 'firebase.js')
          : null;
      },
      load: (id) => (id === '\0pwa' ? 'export const registerSW = () => () => {};' : null),
    },
    ...config.plugins.flat(9).filter((p) => p && !/^vite-plugin-pwa|copy-unbundled/.test(p.name)),
  ],
  build: { outDir: path.join(raiz, 'node_modules/.nuvem-falsa'), emptyOutDir: true },
  preview: { port: 4174, strictPort: true, host: 'localhost' },
};
