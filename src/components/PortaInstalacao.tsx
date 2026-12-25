import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { continuarNoNavegador } from '../utils/instalacao';
import { MascoteVivo } from '../visual/Mascote';
import { PassosIphone } from './PassosIphone';

const PortaInstalacao: React.FC<{ onContinuar: () => void }> = ({ onContinuar }) => {
  const { isInstallable, isInstalled, isIOS, dentroDeApp, install } = usePWAInstall();
  const [copiado, setCopiado] = useState(false);
  const continuar = () => {
    continuarNoNavegador();
    onContinuar();
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(location.origin);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  };
  return (
    <main className="entrada">
      <div className="cena1">
        <h1>
          Faltei<i>.</i>
        </h1>
        <p>{isInstalled ? 'Pronto. Abra pelo ícone novo.' : 'Ponha o Faltei na tela inicial. Ele abre rápido e até sem internet.'}</p>
        <MascoteVivo humor="folga" />
        <span className="mar" />
      </div>
      <div className="folha">
        <div className="pilhaE">
          {isInstalled ? null : dentroDeApp ? (
            <>
              <p>
                <b>Abra no {isIOS ? 'Safari' : 'Chrome'} para instalar.</b> Daqui de dentro não dá.
              </p>
              <button type="button" className="cheio inteiro" onClick={() => void copiar()}>
                {copiado ? 'Endereço copiado' : 'Copiar endereço'}
              </button>
              {!copiado && <p className="apoio">{location.host}</p>}
            </>
          ) : isIOS ? (
            <PassosIphone />
          ) : isInstallable ? (
            <button type="button" className="cheio inteiro" onClick={() => void install()}>
              Instalar o Faltei
            </button>
          ) : (
            <p>Abra o menu do navegador e toque em “Instalar app” ou “Adicionar à tela inicial”.</p>
          )}
          <button type="button" className="texto" onClick={continuar}>
            Continuar no navegador
          </button>
        </div>
      </div>
    </main>
  );
};
export default PortaInstalacao;
