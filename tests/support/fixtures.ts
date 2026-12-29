import { randomInt } from 'node:crypto';
import { test as base, expect } from '@playwright/test';
import { ApiClient, login, Session } from './api-client';

export const test = base.extend<{ api: ApiClient }>({
  api: async ({ request }, use) => {
    const response = await login(request);
    expect(response.status()).toBe(200);
    const session: Session = await response.json();
    expect(session.token).toMatch(/.+/);

    const api = new ApiClient(request, session.token);
    await use(api);

    for (const id of api.createdIds) {
      const deleted = await api.deleteLine(id);
      // Un 404 está bien: el test ya la borró.
      expect.soft([204, 404], `limpieza de la línea ${id}`).toContain(deleted.status());
    }
  },
});

export { expect };

// Al azar, para no chocar con otra corrida ni con un test en paralelo.
export function randomIccid(): string {
  return '89' + Array.from({ length: 17 }, () => randomInt(10)).join('');
}
