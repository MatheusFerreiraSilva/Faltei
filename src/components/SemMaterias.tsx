import React from 'react';
import { useApp } from '../contexto';
import { Mascote } from '../visual/Mascote';

/** Tela vazia: diz o que fazer em vez de só avisar que não há nada. */
export const SemMaterias: React.FC = () => {
  const { editarGrade } = useApp();
  return (
    <div className="painel vazio">
      <Mascote humor="sem_aula" />
      <h2>Sua grade está em branco</h2>
      <p className="apoio">Escolha seu período e as matérias já vêm com horário e limite.</p>
      <button type="button" className="cheio" onClick={editarGrade}>
        Montar grade
      </button>
    </div>
  );
};
