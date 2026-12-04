import { expect, test, type Page } from '@playwright/test';
import { DossierEvent, DossierState } from '@epochflow/shared';
import { signIn } from './support/fake-api';

/** Éléments 2, 3 et 4 côté interface : suivi en temps réel, activation, prise en main, départ. */

const announcer = (page: Page) => page.getByTestId('announcer');

function inDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

test.describe('Élément 2 : suivi en temps réel', () => {
  test('« Mes demandes » se met à jour sans rechargement et annonce le changement', async ({
    page,
  }) => {
    const api = await signIn(page, 'manager');
    api.seed(DossierState.INITIALISE);
    await page.goto('/mes-demandes');
    await expect(page.getByRole('heading', { level: 1, name: 'Mes demandes' })).toBeVisible();
    const row = page.getByRole('row', { name: /DOS-2026-0001/ });
    await expect(row).toContainText('Envoyée');
    await expect(row).toContainText('IT / Administrateur');

    const navigations: string[] = [];
    page.on('framenavigated', (frame) => navigations.push(frame.url()));
    api.remote(DossierEvent.DEMANDE_SOUMISE);

    await expect(row).toContainText('En cours');
    await expect(announcer(page)).toContainText(
      'Dossier DOS-2026-0001 : statut mis à jour, En cours.',
    );
    expect(navigations).toEqual([]); // aucun rechargement
  });

  test('le détail d’un dossier suit les actions d’un autre acteur', async ({ page }) => {
    const api = await signIn(page, 'rh');
    const id = api.seed(DossierState.VERIFICATION_MATERIEL);
    await page.goto(`/dossiers/${id}`);
    await expect(page.getByText('2. Vérifier le matériel')).toBeVisible();
    api.remote(DossierEvent.MATERIEL_INDISPONIBLE);
    await expect(page.getByRole('region', { name: 'Dossier en pause' })).toBeVisible();
    await expect(announcer(page)).toContainText('Statut du dossier mis à jour : En pause.');
  });

  test('menu : « Mes demandes » pour tous, « Dossiers » pour les RH et l’IT', async ({ page }) => {
    await signIn(page, 'collaborateur');
    await page.goto('/mes-demandes');
    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    await expect(nav.getByRole('link', { name: 'Mes demandes' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Dossiers' })).toHaveCount(0);
  });
});

test.describe('Élément 3 : activation et prise en main', () => {
  test('l’IT active le compte avec l’adresse professionnelle', async ({ page }) => {
    const api = await signIn(page, 'it');
    const id = api.seed(DossierState.COMPTE_EN_CREATION);
    await page.goto(`/dossiers/${id}`);
    const submit = page.getByRole('button', { name: 'Confirmer l’activation du compte' });
    await submit.click();
    const email = page.getByLabel(/^Adresse professionnelle du compte/);
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await email.fill('lina@example.com');
    await submit.click();
    await expect(announcer(page)).toContainText('Statut du dossier mis à jour : Validée.');
    await expect(page.getByText('lina@example.com')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Prise en main guidée' })).toContainText(
      'consultation seule',
    );
    expect(api.transitions.at(-1)).toEqual({
      event: DossierEvent.COMPTE_ACTIVE,
      accountEmail: 'lina@example.com',
    });
  });

  test('le collaborateur coche ses étapes ; la progression est reprise après rechargement', async ({
    page,
  }) => {
    const api = await signIn(page, 'collaborateur');
    const id = api.seed(DossierState.ACTIF);
    await page.goto(`/dossiers/${id}`);
    const panel = page.getByRole('region', { name: 'Prise en main guidée' });
    await expect(panel).toContainText('0 étape(s) terminée(s) sur 5');
    const first = panel.getByRole('checkbox', { name: /Se connecter à son compte/ });
    await first.focus();
    await page.keyboard.press('Space');
    await expect(first).toBeChecked();
    await expect(announcer(page)).toContainText('1 étape(s) terminée(s) sur 5');
    await page.reload();
    await expect(panel.getByRole('checkbox', { name: /Se connecter à son compte/ })).toBeChecked();
    await expect(panel).toContainText('1 étape(s) terminée(s) sur 5');
  });
});

test.describe('Élément 4 : départ maîtrisé', () => {
  test('échéance future et rétention obligatoires, puis actions programmées', async ({ page }) => {
    const api = await signIn(page, 'rh');
    const id = api.seed(DossierState.ACTIF);
    await page.goto(`/dossiers/${id}`);
    const submit = page.getByRole('button', { name: 'Notifier le départ' });
    await submit.click();
    await expect(page.getByLabel(/^Échéance de départ/)).toBeFocused();
    await expect(page.getByText('Ce champ est obligatoire.')).toBeVisible();
    await expect(page.getByText('Veuillez choisir un niveau de rétention.')).toBeVisible();

    await page.getByLabel(/^Échéance de départ/).fill(inDays(-1));
    await page.getByRole('radio', { name: /Longue/ }).check();
    await submit.click();
    await expect(page.getByText('La date doit être postérieure à aujourd’hui.')).toBeVisible();
    expect(api.transitions).toEqual([]);

    const date = inDays(30);
    await page.getByLabel(/^Échéance de départ/).fill(date);
    await submit.click();
    await expect(announcer(page)).toContainText('Statut du dossier mis à jour');
    const horizon = page.getByRole('region', { name: 'Horizon : actions programmées' });
    await expect(horizon).toContainText('Rappel à l’IT et au manager');
    await expect(horizon).toContainText('Échéance de départ');
    expect(api.transitions).toEqual([
      { event: DossierEvent.DEPART_NOTIFIE, departureDate: date, retentionLevel: 'LONGUE' },
    ]);
  });
});
