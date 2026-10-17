import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Mefisto CRM - Flujos Principales y Accesibilidad', () => {
  test('Navegación general y ausencia de overflow horizontal', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('nav');

    // Verificar que no haya overflow horizontal en la ventana
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);

    // Verificar las pestañas de navegación principales
    const navButtons = page.locator('nav button');
    await expect(navButtons).toHaveCount(5);

    // Navegar a Hoy
    await page.goto('/hoy');
    await page.waitForSelector('h1');
    await expect(page.locator('h1')).toContainText(/Hola|Hoy/i);

    // Navegar a Ventas / Pipeline
    await page.goto('/ventas');
    await page.waitForSelector('h1');
    await expect(page.locator('h1')).toContainText(/Pipeline|Ventas/i);

    // Navegar a Cuentas
    await page.goto('/cuentas');
    await page.waitForSelector('h1');
    await expect(page.locator('h1')).toContainText(/Cuentas/i);

    // Navegar a Tareas
    await page.goto('/tareas');
    await page.waitForSelector('h1');
    await expect(page.locator('h1')).toContainText(/Actividades|Tareas/i);

    // Navegar a Guías
    await page.goto('/guias');
    await page.waitForSelector('h1');
    await expect(page.locator('h1')).toContainText(/Playbooks|Guías/i);
  });

  test('Validación de accesibilidad WCAG AA con Axe (incluyendo contraste claro y oscuro)', async ({ page }) => {
    const routes = ['/hoy', '/ventas', '/cuentas', '/guias', '/tareas', '/equipo'];

    for (const route of routes) {
      await page.goto(route);
      await page.waitForSelector('nav');
      await page.waitForTimeout(300);

      const lightScan = await new AxeBuilder({ page }).analyze();
      const lightSevere = lightScan.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
      );
      expect(lightSevere, `Violaciones en modo claro en ${route}: ${JSON.stringify(lightSevere.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.html) })))}`).toEqual([]);
    }

    // Cambiar a modo oscuro y verificar contraste en /ventas y /equipo
    const themeBtn = page.locator('button[aria-label*="modo"]').filter({ visible: true }).first();
    await themeBtn.click();
    await page.waitForTimeout(300);

    for (const route of ['/ventas', '/equipo', '/hoy']) {
      await page.goto(route);
      await page.waitForSelector('nav');
      await page.waitForTimeout(300);

      const darkScan = await new AxeBuilder({ page }).analyze();
      const darkSevere = darkScan.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
      );
      expect(darkSevere, `Violaciones en modo oscuro en ${route}: ${JSON.stringify(darkSevere.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.html) })))}`).toEqual([]);
    }
  });

  test('Modales accesibles: Apertura y cierre con escape', async ({ page }) => {
    await page.goto('/ventas');
    const openBtn = page.locator('button:has-text("Nueva oportunidad"), button:has-text("Nuevo negocio")').first();
    await openBtn.waitFor({ state: 'visible', timeout: 15000 });
    await openBtn.click();

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    // Presionar tecla Escape para cerrar
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
  });

  test('Captura visual responsive (claro y oscuro)', async ({ page }, testInfo) => {
    const projectName = testInfo.project.name.toLowerCase().replace(/\s+/g, '-');
    await page.goto('/ventas');
    await page.waitForSelector('nav');
    await page.waitForTimeout(600);

    // Captura modo claro
    await page.screenshot({
      path: `playwright-screenshots/${projectName}-light.png`,
      fullPage: false,
    });

    // Toggle a modo oscuro usando el botón visible
    const themeBtn = page.locator('button[aria-label*="modo"]').filter({ visible: true }).first();
    await themeBtn.waitFor({ state: 'visible', timeout: 5000 });
    await themeBtn.click();
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `playwright-screenshots/${projectName}-dark.png`,
      fullPage: false,
    });
    // Restaurar a modo claro
    await themeBtn.click();
  });
});
