import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { DossierState } from '@epochflow/shared';
import { signIn, type FakeApi, type Persona } from './support/fake-api';

/** Zéro violation axe-core (WCAG 2.2 A/AA) sur chaque écran de l'élément 1, en français et en anglais. */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

interface Screen {
  name: string;
  persona: Persona;
  open: (page: Page, api: FakeApi) => Promise<void>;
}

const SCREENS: Screen[] = [
  {
    name: 'liste des dossiers (RH)',
    persona: 'rh',
    open: async (page, api) => {
      api.seed(DossierState.EN_PAUSE, 'Écran en rupture de stock');
      await page.goto('/dossiers');
      await expect(page.getByRole('table')).toBeVisible();
    },
  },
  {
    name: 'liste vide (IT)',
    persona: 'it',
    open: async (page) => {
      await page.goto('/dossiers');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    },
  },
  {
    name: 'formulaire de demande avec erreurs (RH)',
    persona: 'rh',
    open: async (page) => {
      await page.goto('/dossiers/nouveau');
      await page.locator('button[type="submit"]').click();
      await expect(page.getByTestId('error-summary')).toBeFocused();
    },
  },
  {
    name: 'décision de l’IT',
    persona: 'it',
    open: async (page, api) => {
      await page.goto(`/dossiers/${api.seed(DossierState.VERIFICATION_MATERIEL)}`);
      await expect(page.getByRole('radio').first()).toBeVisible();
    },
  },
  {
    name: 'dossier en pause',
    persona: 'it',
    open: async (page, api) => {
      await page.goto(`/dossiers/${api.seed(DossierState.EN_PAUSE, 'Écran en rupture de stock')}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    },
  },
  {
    name: 'dossier refusé',
    persona: 'rh',
    open: async (page, api) => {
      await page.goto(`/dossiers/${api.seed(DossierState.REFUSE, 'Poste supprimé')}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    },
  },
  {
    name: 'mes demandes (manager)',
    persona: 'manager',
    open: async (page, api) => {
      api.seed(DossierState.VERIFICATION_MATERIEL);
      await page.goto('/mes-demandes');
      await expect(page.getByRole('table')).toBeVisible();
    },
  },
  {
    name: 'activation du compte (IT, avec erreur)',
    persona: 'it',
    open: async (page, api) => {
      await page.goto(`/dossiers/${api.seed(DossierState.COMPTE_EN_CREATION)}`);
      await page.locator('form button[type="submit"]').click();
      await expect(page.locator('[aria-invalid="true"]')).toBeVisible();
    },
  },
  {
    name: 'prise en main guidée (collaborateur)',
    persona: 'collaborateur',
    open: async (page, api) => {
      await page.goto(`/dossiers/${api.seed(DossierState.ACTIF)}`);
      await expect(page.getByRole('checkbox').first()).toBeVisible();
    },
  },
  {
    name: 'notification de départ (RH, avec erreurs)',
    persona: 'rh',
    open: async (page, api) => {
      await page.goto(`/dossiers/${api.seed(DossierState.ACTIF)}`);
      await page.locator('form button[type="submit"]').click();
      await expect(page.locator('[aria-invalid="true"]').first()).toBeVisible();
    },
  },
  {
    name: 'page introuvable',
    persona: 'rh',
    open: async (page) => {
      await page.goto('/inexistant');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    },
  },
];

for (const screen of SCREENS) {
  for (const lang of ['fr', 'en'] as const) {
    test(`axe : ${screen.name} (${lang})`, async ({ page }) => {
      const api = await signIn(page, screen.persona);
      await page.addInitScript((l) => window.localStorage.setItem('i18nextLng', l), lang);
      await screen.open(page, api);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}
