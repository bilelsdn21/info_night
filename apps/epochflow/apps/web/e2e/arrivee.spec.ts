import { expect, test, type Page } from '@playwright/test';
import { DossierEvent, DossierState } from '@epochflow/shared';
import { TEST_AUTHORITY, signIn } from './support/fake-api';

/** Élément 1 : demande d'arrivée (RH), décision de l'IT (Accepté, Refusé, En attente), pause et reprise. */

const announcer = (page: Page) => page.getByTestId('announcer');
const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const actionPanel = (page: Page) =>
  page.getByRole('region', { name: 'Maintenant : action attendue' });

test.describe('Connexion', () => {
  test('une page protégée redirige vers le fournisseur OIDC avec PKCE S256', async ({ page }) => {
    await page.route('**/auth/realms/epochflow/.well-known/openid-configuration', (route) =>
      route.fulfill({
        json: {
          issuer: TEST_AUTHORITY,
          authorization_endpoint: `${TEST_AUTHORITY}/protocol/openid-connect/auth`,
          token_endpoint: `${TEST_AUTHORITY}/protocol/openid-connect/token`,
          end_session_endpoint: `${TEST_AUTHORITY}/protocol/openid-connect/logout`,
          jwks_uri: `${TEST_AUTHORITY}/protocol/openid-connect/certs`,
        },
      }),
    );
    const authorize = page.waitForRequest((r) =>
      r.url().startsWith(`${TEST_AUTHORITY}/protocol/openid-connect/auth`),
    );
    await page.route(`${TEST_AUTHORITY}/protocol/openid-connect/auth**`, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<title>IdP</title>' }),
    );
    await page.goto('/dossiers');
    const url = new URL((await authorize).url());
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe('epochflow-web');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toMatch(/^[\w-]{43}$/);
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:4173/connexion/retour');
  });

  test('retour de connexion rechargé avec une session : on continue vers « Mes demandes »', async ({
    page,
  }) => {
    await signIn(page, 'manager');
    await page.goto('/connexion/retour');
    await expect(page).toHaveURL(/\/mes-demandes$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Mes demandes' })).toBeVisible();
  });

  test('retour de connexion rechargé sans session : la connexion est relancée', async ({
    page,
  }) => {
    await page.route('**/auth/realms/epochflow/.well-known/openid-configuration', (route) =>
      route.fulfill({
        json: {
          issuer: TEST_AUTHORITY,
          authorization_endpoint: `${TEST_AUTHORITY}/protocol/openid-connect/auth`,
          token_endpoint: `${TEST_AUTHORITY}/protocol/openid-connect/token`,
          jwks_uri: `${TEST_AUTHORITY}/protocol/openid-connect/certs`,
        },
      }),
    );
    await page.route(`${TEST_AUTHORITY}/protocol/openid-connect/auth**`, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<title>IdP</title>' }),
    );
    const authorize = page.waitForRequest((r) =>
      r.url().startsWith(`${TEST_AUTHORITY}/protocol/openid-connect/auth`),
    );
    await page.goto('/connexion/retour');
    expect(new URL((await authorize).url()).searchParams.get('code_challenge_method')).toBe('S256');
    await expect(page.getByText('La connexion n’a pas abouti')).toHaveCount(0);
  });

  test('menu selon le rôle : « Nouvelle demande » pour les RH seulement', async ({ page }) => {
    await signIn(page, 'rh');
    await page.goto('/dossiers');
    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    await expect(nav.getByRole('link', { name: 'Nouvelle demande' })).toBeVisible();
    await expect(page.getByText('Camille Laurent')).toBeVisible();

    const other = await page.context().newPage();
    await signIn(other, 'it');
    await other.goto('/dossiers');
    await expect(other.getByRole('heading', { level: 1, name: 'Dossiers' })).toBeVisible();
    await expect(other.getByRole('link', { name: 'Nouvelle demande' })).toHaveCount(0);
  });

  test("un rôle non RH n'accède pas au formulaire de demande", async ({ page }) => {
    await signIn(page, 'it');
    await page.goto('/dossiers/nouveau');
    await expect(heading(page)).toHaveText('Accès non autorisé');
  });
});

test.describe('Demande d’arrivée (RH)', () => {
  test('formulaire vide : résumé des erreurs focalisé, liens vers les champs', async ({ page }) => {
    await signIn(page, 'rh');
    await page.goto('/dossiers/nouveau');
    await page.getByRole('button', { name: 'Envoyer la demande' }).click();
    const summary = page.getByTestId('error-summary');
    await expect(summary).toBeFocused();
    await expect(summary).toContainText('7 champs sont à corriger');
    await summary.getByRole('link', { name: /Prénom du collaborateur/ }).click();
    await expect(page.getByLabel(/^Prénom du collaborateur/)).toBeFocused();
    await expect(page.getByLabel(/^Prénom du collaborateur/)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  test('date passée refusée côté interface', async ({ page }) => {
    await signIn(page, 'rh');
    await page.goto('/dossiers/nouveau');
    await page.getByLabel(/^Date d'arrivée/).fill('2020-01-01');
    await page.getByRole('button', { name: 'Envoyer la demande' }).click();
    await expect(page.getByTestId('error-summary')).toContainText(
      'La date ne peut pas être dans le passé.',
    );
  });

  test('création au clavier : la demande est envoyée et annoncée', async ({ page }) => {
    await signIn(page, 'rh');
    await page.goto('/dossiers/nouveau');
    await expect(page.getByLabel(/^Manager/)).toContainText('Sofia Rossi');

    await page.getByLabel(/^Prénom du collaborateur/).focus();
    await page.keyboard.type('Lukas');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Schmidt');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Technicien de maintenance');
    await page.getByLabel(/^Pays de rattachement/).selectOption('DE');
    await page.getByLabel(/^Date d'arrivée/).fill('2030-03-04');
    await page.getByLabel(/^Manager/).selectOption({ label: 'Sofia Rossi' });
    await page.getByLabel(/^Besoins en matériel/).focus();
    await page.keyboard.type('Ordinateur portable');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Envoyer la demande' })).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(heading(page)).toHaveText(/Dossier DOS-2026-0002/);
    await expect(heading(page)).toBeFocused();
    await expect(announcer(page)).toContainText('Demande DOS-2026-0002 envoyée.');
    await expect(page.getByText('Envoyée', { exact: true }).first()).toBeVisible();
    // Le demandeur ne valide pas sa propre demande : aucune action de l'IT ne lui est proposée.
    await expect(actionPanel(page).getByRole('button')).toHaveCount(0);
  });
});

test.describe('Décision de l’IT', () => {
  test('RH : dossier en vérification, aucune décision proposée', async ({ page }) => {
    const api = await signIn(page, 'rh');
    const id = api.seed(DossierState.VERIFICATION_MATERIEL);
    await page.goto(`/dossiers/${id}`);
    await expect(heading(page)).toHaveText(/DOS-2026-0001/);
    await expect(page.getByRole('radiogroup')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Enregistrer la décision' })).toHaveCount(0);
    await expect(actionPanel(page)).toContainText('Responsable actuel : IT / Administrateur');
  });

  test('Manager : consultation seule', async ({ page }) => {
    const api = await signIn(page, 'manager');
    const id = api.seed(DossierState.INITIALISE);
    await page.goto(`/dossiers/${id}`);
    await expect(heading(page)).toHaveText(/DOS-2026-0001/);
    await expect(actionPanel(page).getByRole('button')).toHaveCount(0);
  });

  test('prise en charge puis « En attente » : pause annoncée, motif au journal', async ({
    page,
  }) => {
    const api = await signIn(page, 'it');
    const id = api.seed(DossierState.INITIALISE);
    await page.goto(`/dossiers/${id}`);
    await page.getByRole('button', { name: 'Prendre en charge la vérification' }).click();
    await expect(announcer(page)).toContainText('Statut du dossier mis à jour : En cours.');

    await page.getByRole('radio', { name: /En attente/ }).check();
    await page.getByLabel(/^Motif/).fill('Écran en rupture de stock');
    await page.getByRole('button', { name: 'Enregistrer la décision' }).click();

    await expect(announcer(page)).toContainText('Statut du dossier mis à jour : En pause.');
    await expect(heading(page)).toBeFocused();
    await expect(page.getByRole('region', { name: 'Dossier en pause' })).toContainText(
      'Écran en rupture de stock',
    );
    const journal = page.getByRole('region', { name: "Archives : journal d'audit" });
    await expect(journal).toContainText('Matériel indisponible : dossier mis en pause');
    await expect(journal).toContainText('Noah Petit (IT / Administrateur)');
    expect(api.transitions).toEqual([
      { event: DossierEvent.DEMANDE_SOUMISE },
      { event: DossierEvent.MATERIEL_INDISPONIBLE, reason: 'Écran en rupture de stock' },
    ]);
  });

  test('reprise après la pause, sans perte de données', async ({ page }) => {
    const api = await signIn(page, 'it');
    const id = api.seed(DossierState.EN_PAUSE, 'Écran en rupture de stock');
    await page.goto(`/dossiers/${id}`);
    await expect(page.getByText('En pause', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Matériel reçu : reprendre le dossier' }).click();
    await expect(announcer(page)).toContainText('Statut du dossier mis à jour : En cours.');
    await expect(page.getByText('3. Créer le compte')).toBeVisible();
    await expect(page.getByText('Ordinateur portable, écran 27 pouces')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Dossier en pause' })).toHaveCount(0);
  });

  test('refus : motif obligatoire, puis statut « Refusée » et dossier clos', async ({ page }) => {
    const api = await signIn(page, 'it');
    const id = api.seed(DossierState.VERIFICATION_MATERIEL);
    await page.goto(`/dossiers/${id}`);

    await page.getByRole('button', { name: 'Enregistrer la décision' }).click();
    await expect(page.getByText('Veuillez choisir une décision.')).toBeVisible();
    await expect(page.getByRole('radio', { name: /Accepté/ })).toBeFocused();

    await page.getByRole('radio', { name: /Refusé/ }).check();
    await page.getByRole('button', { name: 'Enregistrer la décision' }).click();
    await expect(page.getByText('Le motif est obligatoire en cas de refus.')).toBeVisible();
    await expect(page.getByLabel(/^Motif/)).toBeFocused();
    expect(api.transitions).toEqual([]);

    await page.getByLabel(/^Motif/).fill('Poste supprimé avant l’arrivée');
    await page.getByRole('button', { name: 'Enregistrer la décision' }).click();
    await expect(announcer(page)).toContainText('Statut du dossier mis à jour : Refusée.');
    await expect(page.getByRole('region', { name: 'Demande refusée' })).toContainText(
      'Poste supprimé avant l’arrivée',
    );
    await expect(actionPanel(page)).toContainText('Ce dossier est terminé');
    await expect(actionPanel(page).getByRole('button')).toHaveCount(0);
  });

  test('décision au clavier seul : « Accepté » mène à la création du compte', async ({ page }) => {
    const api = await signIn(page, 'it');
    const id = api.seed(DossierState.VERIFICATION_MATERIEL);
    await page.goto(`/dossiers/${id}`);
    await page.getByRole('radio', { name: /Accepté/ }).focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('radio', { name: /Accepté/ })).toBeChecked();
    // Le motif n'est proposé que pour « Refusé » et « En attente » : Tab mène au bouton.
    await expect(page.getByLabel(/^Motif/)).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Enregistrer la décision' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(announcer(page)).toContainText('Statut du dossier mis à jour : En cours.');
    await expect(page.getByText('3. Créer le compte')).toBeVisible();
    expect(api.transitions).toEqual([{ event: DossierEvent.MATERIEL_DISPONIBLE }]);
  });

  test('modification concurrente (409) : message et version à jour', async ({ page }) => {
    const api = await signIn(page, 'it');
    const id = api.seed(DossierState.VERIFICATION_MATERIEL);
    await page.goto(`/dossiers/${id}`);
    api.conflictOnNextTransition = true;
    await page.getByRole('radio', { name: /Accepté/ }).check();
    await page.getByRole('button', { name: 'Enregistrer la décision' }).click();
    await expect(page.getByRole('alert')).toContainText('Le dossier a été modifié entre-temps.');
  });
});
