import { ApiError, Line, NewLine } from './support/api-client';
import { expect, randomIccid, test } from './support/fixtures';

// Punto 1: la consigna y el contrato de la API están en LEEME.md.

test('alta y activación de una línea', async ({ api }) => {
  const newLine: NewLine = { iccid: randomIccid(), pais: 'AR', plan: 'BASICO' };

  const created = await api.createLine(newLine);
  expect(created.status()).toBe(201);
  const line: Line = await created.json();
  expect(line).toMatchObject({ ...newLine, id: expect.any(String), estado: 'INACTIVA' });

  const change = await api.changeStatus(line.id, 'ACTIVA');
  expect(change.status()).toBe(202);
  expect(await change.json()).toMatchObject({ id: line.id, estado: 'EN_PROCESO' });

  await expect
    .poll(async () => {
      const current = await api.getLine(line.id);
      expect(current.status()).toBe(200);
      return current.json();
    }, { message: 'la línea queda ACTIVA', timeout: 10_000 })
    .toMatchObject({ ...newLine, id: line.id, estado: 'ACTIVA' });

  const deleted = await api.deleteLine(line.id);
  expect(deleted.status()).toBe(204);

  const missing = await api.getLine(line.id);
  expect(missing.status()).toBe(404);
  const body: ApiError = await missing.json();
  expect(body.error).toMatch(/.+/);
});
