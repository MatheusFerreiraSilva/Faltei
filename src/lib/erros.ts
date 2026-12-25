export const ADMIN_EMAIL = 'mat.ben.henrique@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    // Sem o identificador do aluno: o console pode aparecer em prints e relatos de erro.
    path: path?.replace(/^users\/[^/]+/, 'users/{uid}') ?? null,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error('Não deu para salvar ou carregar seus dados. Verifique a internet e tente de novo.', {
    cause: error,
  });
}
