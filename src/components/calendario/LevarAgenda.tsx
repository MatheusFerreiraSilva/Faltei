import React, { useState } from 'react';
import { useApp } from '../../contexto';
import { gerarAgenda } from '../../utils/exportarAgenda';
import { avisar } from '../../visual/Aviso';
import { Icone } from '../../visual/Icone';
import { Gaveta } from '../../visual/Janela';

const Marca: React.FC<{ ligada: boolean; onMudar: () => void; titulo: string; apoio: string }> = (p) => (
  <button type="button" className="marcar" aria-pressed={p.ligada} onClick={p.onMudar}>
    <span className="caixa">
      <Icone nome="ok" />
    </span>
    <span>
      {p.titulo}
      <span className="apoio">{p.apoio}</span>
    </span>
  </button>
);

/** Leva provas e aulas para a agenda do aparelho, que avisa mesmo com o Faltei fechado. */
export const LevarAgenda: React.FC<{ onFechar: () => void }> = ({ onFechar }) => {
  const { store } = useApp();
  const { eventos, faltas, materias, semestreConfig } = store;
  const [provas, setProvas] = useState(true);
  const [aulas, setAulas] = useState(false);
  const [alarme, setAlarme] = useState(true);
  const { texto, total } = gerarAgenda({
    semestre: semestreConfig,
    materias,
    faltas,
    eventos,
    provas,
    aulas,
    avisar: alarme,
    agora: new Date(),
  });

  const levar = async () => {
    const arquivo = new File([texto], `faltei-${semestreConfig.id}.ics`, { type: 'text/calendar' });
    const noCelular = window.matchMedia('(pointer: coarse)').matches;
    if (noCelular && navigator.canShare?.({ files: [arquivo] })) {
      try {
        await navigator.share({ files: [arquivo] });
        onFechar();
        return;
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(arquivo);
    const a = document.createElement('a');
    a.href = url;
    a.download = arquivo.name;
    document.body.append(a);
    a.click();
    a.remove();
    // O Safari ainda lê o endereço depois do toque.
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    avisar('Abra o arquivo baixado para pôr na agenda');
    onFechar();
  };

  return (
    <Gaveta titulo="Levar para a agenda" onFechar={onFechar}>
      <p className="apoio" style={{ margin: '4px 0 8px' }}>
        A agenda do seu aparelho avisa mesmo com o Faltei fechado.
      </p>
      <Marca
        ligada={provas}
        onMudar={() => setProvas((v) => !v)}
        titulo="Provas e entregas"
        apoio={eventos.some((e) => e.tipo !== 'sem_aula') ? 'As que você cadastrou' : 'Você ainda não cadastrou nenhuma'}
      />
      <Marca
        ligada={aulas}
        onMudar={() => setAulas((v) => !v)}
        titulo="Aulas da semana"
        apoio={`Repetem até o fim de ${semestreConfig.id}, sem os feriados`}
      />
      <Marca
        ligada={alarme}
        onMudar={() => setAlarme((v) => !v)}
        titulo="Com lembrete"
        apoio="Prova na véspera, aula 30 minutos antes"
      />
      <button
        type="button"
        className="cheio inteiro"
        style={{ marginTop: 18 }}
        disabled={total === 0}
        onClick={() => void levar()}
      >
        {total === 0 ? 'Nada para levar' : 'Levar para a agenda'}
      </button>
      <p className="apoio" style={{ marginTop: 12 }}>
        Mudou algo aqui? Leve de novo: a maioria das agendas atualiza o que já existe. O que você apagar no Faltei
        continua lá até você apagar.
      </p>
    </Gaveta>
  );
};
