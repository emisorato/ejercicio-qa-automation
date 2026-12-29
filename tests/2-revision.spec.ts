import { credentials } from './support/api-client';
import { expect, randomIccid, test } from './support/fixtures';

// Punto 2: la consigna está en LEEME.md.

test('filtra las líneas de Argentina', async ({ page, api }) => {
  const iccid = randomIccid();
  await api.createLine({ iccid, pais: 'AR', plan: 'BASICO' });
  await api.createLine({ iccid: randomIccid(), pais: 'CL', plan: 'BASICO' });

  await page.goto('/');
  await page.getByLabel('Usuario').fill(credentials.usuario);
  await page.getByLabel('Clave').fill(credentials.clave);
  await page.getByRole('button', { name: 'Ingresar' }).click();

  const filas = page.locator('tbody tr');
  const otherCountryRows = filas.filter({ hasNot: page.getByRole('cell', { name: 'AR', exact: true }) });

  // Si no hubiera líneas de otros países, el test pasaría aunque el filtro no hiciera nada.
  await expect(otherCountryRows).not.toHaveCount(0);

  await page.getByLabel('País').selectOption('AR');

  // Mientras dice "Cargando…", la tabla sigue mostrando las filas de antes.
  await expect(page.getByRole('status')).toHaveText(/\d+ línea/);
  await expect(page.getByRole('cell', { name: iccid })).toBeVisible();
  await expect(otherCountryRows).toHaveCount(0);
});
