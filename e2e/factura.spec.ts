import { test, expect, Page } from '@playwright/test';

// Factura al crédito desde la pantalla de ventas. SUNAT exige declarar la cuota con su
// vencimiento: el campo antes nunca aparecía (el combo guarda el id y se comparaba con 'CRDT')
// y la fecha tampoco se enviaba al backend.

const API = process.env['E2E_API_URL'] ?? 'http://127.0.0.1:8000/api/v1';

async function selectViaSearchSelect(page: Page, placeholder: string, searchTerm: string) {
  const input = page.locator(`input[placeholder="${placeholder}"]`);
  await input.click();
  await input.fill(searchTerm);
  const option = page.locator('li[cdropdownitem]', { hasText: searchTerm }).first();
  await expect(option).toBeVisible({ timeout: 10_000 });
  await option.click();
}

test('Factura al crédito: exige vencimiento y lo guarda', async ({ page }) => {
  await page.goto('/ventas');

  await page.locator('#doc_id').selectOption({ label: 'FACTURA ELECTRÓNICA' });
  await page.locator('#suc_id').selectOption({ index: 1 });
  await page.locator('#almacen_id').selectOption({ label: 'ALMACEN SECUNDARIO' });
  await page.locator('#mon_id').selectOption({ index: 1 });
  await page.locator('#afecta_stock').uncheck();

  // Al elegir crédito aparece el vencimiento, obligatorio.
  await expect(page.locator('#fecha_vencimiento')).toHaveCount(0);
  await page.locator('#mp_cod').selectOption({ label: 'CREDITO' });
  await expect(page.locator('#fecha_vencimiento')).toBeVisible();

  // Cliente con RUC: una factura no se emite a un DNI.
  await selectViaSearchSelect(page, 'Buscar cliente...', 'Distribuidora Hearly');
  await selectViaSearchSelect(page, 'Buscar producto...', 'Arroz');
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();

  await page.getByRole('button', { name: 'Guardar Venta' }).click();
  const faltan = page.locator('.modal.show', { hasText: 'Faltan datos obligatorios' });
  await expect(faltan).toContainText('Fecha de vencimiento');
  await faltan.getByRole('button', { name: 'Entendido' }).click();
  await expect(page.locator('#fecha_vencimiento')).toBeFocused();

  const vence = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  await page.locator('#fecha_vencimiento').fill(vence);

  const [res] = await Promise.all([
    page.waitForResponse((r) => r.request().method() === 'POST' && /ventas\/?$/.test(r.url())),
    page.getByRole('button', { name: 'Guardar Venta' }).click(),
  ]);
  const body = await res.json();
  expect(body.isValid, JSON.stringify(body)).toBe(true);
  expect(body.data.numero_completo).toMatch(/^F001-/);

  const token = await page.evaluate(() => localStorage.getItem('factu_token'));
  const venta = await (
    await page.request.get(`${API}/ventas/${body.data.id}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
  ).json();
  expect(String(venta.data.fecha_vencimiento ?? venta.data.fechaVencimiento)).toContain(vence);
});
