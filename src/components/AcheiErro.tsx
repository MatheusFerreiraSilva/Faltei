import React, { useState } from 'react';
import { useApp } from '../contexto';
import { UserMateria } from '../types/domain';
import { MAX_RELATO, TipoRelato, TIPOS } from '../utils/relatos';
import { avisar } from '../visual/Aviso';
import { Gaveta } from '../visual/Janela';

/** O aluno conta o que está errado. Vai sem nome, sem conta e sem faltas. */
const AcheiErro: React.FC<{ materia?: UserMateria; onFechar: () => void }> = ({ materia, onFechar }) => {
  const { store } = useApp();
  const [tipo, setTipo] = useState<TipoRelato>(materia ? 'horario' : 'app');
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  if (!store.firebaseUser && !store.isAdmin)
    return (
      <Gaveta titulo="Achei um erro" onFechar={onFechar}>
        <p style={{ margin: '8px 0 18px' }}>
          Para avisar, entre com a conta UNIRIO em Ajustes. O aviso vai sem o seu nome e sem as suas faltas.
        </p>
        <button type="button" className="cheio inteiro" onClick={onFechar}>
          Entendi
        </button>
      </Gaveta>
    );

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    setErro(false);
    try {
      const enviado = await store.avisarErro({
        tipo,
        texto,
        materia: materia?.nome ?? '',
        catalogoId: materia?.catalogoId ?? '',
        semestreId: store.semestreConfig.id,
      });
      avisar(enviado ? 'Aviso enviado. Obrigado!' : 'Aviso guardado. Ele vai sozinho quando o servidor aceitar.');
      onFechar();
    } catch {
      setErro(true);
      setOcupado(false);
    }
  };
  return (
    <Gaveta titulo="Achei um erro" onFechar={onFechar}>
      <form onSubmit={(e) => void enviar(e)}>
        {materia && <p className="apoio">{materia.nome}</p>}
        <label className="campo">
          O que está errado?
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoRelato)}>
            {TIPOS.map(([k, nome]) => (
              <option key={k} value={k}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          Como é o certo?
          <textarea
            required
            minLength={5}
            maxLength={MAX_RELATO}
            rows={3}
            value={texto}
            placeholder={materia ? 'A aula de terça começa às 10h, não às 8h.' : 'Toquei em salvar e nada aconteceu.'}
            onChange={(e) => setTexto(e.target.value)}
          />
          <small>Vai sem o seu nome e sem as suas faltas. Não escreva dados pessoais.</small>
        </label>
        {erro && (
          <p className="erro" role="alert">
            Não deu para enviar. Tente de novo.
          </p>
        )}
        <button type="submit" className="cheio inteiro" style={{ marginTop: 18 }} disabled={ocupado || texto.trim().length < 5}>
          Enviar aviso
        </button>
      </form>
    </Gaveta>
  );
};
export default AcheiErro;
