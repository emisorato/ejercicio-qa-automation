import { APIRequestContext, APIResponse } from '@playwright/test';

// Los campos y valores en español son los del contrato (LEEME.md).
export type Country = 'AR' | 'CL' | 'PE';
export type Plan = 'BASICO' | 'PLUS';
export type LineStatus = 'INACTIVA' | 'EN_PROCESO' | 'ACTIVA' | 'SUSPENDIDA';
export type TargetStatus = 'ACTIVA' | 'SUSPENDIDA';

export interface Session {
  token: string;
}

export interface NewLine {
  iccid: string;
  pais: Country;
  plan: Plan;
}

export interface Line extends NewLine {
  id: string;
  estado: LineStatus;
}

export interface ApiError {
  error: string;
}

// Usuario de práctica, publicado en LEEME.md. En un proyecto real saldría de los secretos del pipeline.
export const credentials = { usuario: 'qa', clave: 'qa123' };

export function login(request: APIRequestContext): Promise<APIResponse> {
  return request.post('/api/sesion', { data: credentials });
}

// Devuelve la respuesta sin revisarla: cada test decide qué código espera, también cuando prueba un error.
export class ApiClient {
  readonly createdIds: string[] = [];
  private readonly request: APIRequestContext;
  private readonly headers: { Authorization: string };

  constructor(request: APIRequestContext, token: string) {
    this.request = request;
    this.headers = { Authorization: `Bearer ${token}` };
  }

  async createLine(data: NewLine): Promise<APIResponse> {
    const response = await this.request.post('/api/lineas', { headers: this.headers, data });
    if (response.ok()) {
      const line: Line = await response.json();
      this.createdIds.push(line.id);
    }
    return response;
  }

  getLine(id: string): Promise<APIResponse> {
    return this.request.get(`/api/lineas/${id}`, { headers: this.headers });
  }

  changeStatus(id: string, estado: TargetStatus): Promise<APIResponse> {
    return this.request.patch(`/api/lineas/${id}/estado`, { headers: this.headers, data: { estado } });
  }

  deleteLine(id: string): Promise<APIResponse> {
    return this.request.delete(`/api/lineas/${id}`, { headers: this.headers });
  }
}
