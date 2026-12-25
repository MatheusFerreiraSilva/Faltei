import {
  AvisoColetivoTipo,
  UserEventoTipo,
  UserMateria,
} from '../types/domain';
import { RecordFaltaParams } from '../utils/faltaRecord';

export type AcaoRegistrarFalta = (params: RecordFaltaParams) => Promise<void>;

export type AcaoPublicarAviso = (params: {
  materia: UserMateria;
  data: string;
  tipo: AvisoColetivoTipo;
  mensagem: string;
}) => Promise<void>;

export type AcaoAdicionarEvento = (params: {
  materia?: UserMateria;
  disciplinaNome?: string;
  data: string;
  tipo: UserEventoTipo;
  titulo: string;
  detalhes?: string;
  grupo?: string;
  horario?: string;
}) => Promise<unknown>;
