import { ApiClient, ApiError, BulkResult, Country, Line, LineStatus, Plan, Quote } from './support/api-client';
import { expect, randomIccid, test } from './support/fixtures';

// Punto 3: tres países y operación masiva. La consigna está en LEEME.md.

interface QuoteCase extends Quote {
  pais: Country;
  plan: Plan;
}

// Calculados a mano con los precios y los impuestos del contrato: el test compara, no hace cuentas.
const quotes: QuoteCase[] = [
  { pais: 'AR', plan: 'BASICO', moneda: 'ARS', neto: 100, impuesto: 21, total: 121 },
  { pais: 'AR', plan: 'PLUS', moneda: 'ARS', neto: 250, impuesto: 52.5, total: 302.5 },
  { pais: 'CL', plan: 'BASICO', moneda: 'CLP', neto: 100, impuesto: 19, total: 119 },
  { pais: 'CL', plan: 'PLUS', moneda: 'CLP', neto: 250, impuesto: 47.5, total: 297.5 },
  { pais: 'PE', plan: 'BASICO', moneda: 'PEN', neto: 100, impuesto: 18, total: 118 },
  { pais: 'PE', plan: 'PLUS', moneda: 'PEN', neto: 250, impuesto: 45, total: 295 },
];

for (const { pais, plan, ...expected } of quotes) {
  test(`cotización en ${pais} del plan ${plan}`, async ({ api }) => {
    const response = await api.getQuote(pais, plan);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject(expected);
  });
}

const countries: Country[] = ['AR', 'CL', 'PE'];

async function createLines(api: ApiClient, count: number): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const response = await api.createLine({ iccid: randomIccid(), pais: countries[i % countries.length], plan: 'BASICO' });
    expect(response.status()).toBe(201);
    const line: Line = await response.json();
    ids.push(line.id);
  }
  return ids;
}

async function getStatuses(api: ApiClient, ids: string[]): Promise<LineStatus[]> {
  const statuses: LineStatus[] = [];
  for (const id of ids) {
    const response = await api.getLine(id);
    expect(response.status()).toBe(200);
    const line: Line = await response.json();
    statuses.push(line.estado);
  }
  return statuses;
}

for (const count of [1, 10]) {
  test(`masiva con cantidad válida (${count}): cambia todas y ninguna otra`, async ({ api }) => {
    const [outsider, ...ids] = await createLines(api, count + 1);

    const response = await api.changeStatusInBulk(ids, 'ACTIVA');
    expect(response.status()).toBe(202);
    const result: BulkResult = await response.json();
    expect(result.aceptadas).toBe(count);

    await expect
      .poll(() => getStatuses(api, ids), { message: 'todas quedan ACTIVA', timeout: 10_000 })
      .toEqual(Array(count).fill('ACTIVA'));
    expect(await getStatuses(api, [outsider])).toEqual(['INACTIVA']);
  });
}

for (const count of [0, 11]) {
  test(`masiva con cantidad inválida (${count}): la rechaza y no cambia ninguna`, async ({ api }) => {
    const ids = await createLines(api, count);

    const response = await api.changeStatusInBulk(ids, 'ACTIVA');
    expect(response.status()).toBe(400);
    const body: ApiError = await response.json();
    expect(body.error).toMatch(/.+/);

    expect(await getStatuses(api, ids)).toEqual(Array(count).fill('INACTIVA'));
  });
}

test('masiva con una línea que no existe: la rechaza y no cambia ninguna', async ({ api }) => {
  const [deleted, ...ids] = await createLines(api, 3);
  await api.deleteLine(deleted);

  // La que no existe va última: si la aplicación cambiara de a una hasta encontrarla, las anteriores ya estarían cambiadas.
  const response = await api.changeStatusInBulk([...ids, deleted], 'ACTIVA');
  expect(response.status()).toBe(404);
  const body: ApiError = await response.json();
  expect(body.error).toMatch(/.+/);

  expect(await getStatuses(api, ids)).toEqual(['INACTIVA', 'INACTIVA']);
});
