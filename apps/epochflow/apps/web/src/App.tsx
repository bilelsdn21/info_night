import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import { Role } from '@epochflow/shared';
import { RequireAuth } from '@/auth/RequireAuth';
import { AppShell } from '@/components/AppShell';
import { Loading } from '@/components/States';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Écrans connectés chargés à la demande : la page d'accueil reste légère.
const DossiersPage = lazy(() =>
  import('@/pages/DossiersPage').then((m) => ({ default: m.DossiersPage })),
);
const NewDossierPage = lazy(() =>
  import('@/pages/NewDossierPage').then((m) => ({ default: m.NewDossierPage })),
);
const DossierPage = lazy(() =>
  import('@/pages/DossierPage').then((m) => ({ default: m.DossierPage })),
);

function Protected({ roles, children }: { roles: Role[]; children: ReactNode }) {
  return (
    <RequireAuth roles={roles}>
      <Suspense fallback={<Loading />}>{children}</Suspense>
    </RequireAuth>
  );
}

const DOSSIER_ROLES = [Role.RH, Role.IT, Role.MANAGER, Role.COLLABORATEUR];

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route
          path="dossiers"
          element={
            <Protected roles={[Role.RH, Role.IT]}>
              <DossiersPage />
            </Protected>
          }
        />
        <Route
          path="mes-demandes"
          element={
            <Protected roles={DOSSIER_ROLES}>
              <DossiersPage mine />
            </Protected>
          }
        />
        <Route
          path="dossiers/nouveau"
          element={
            <Protected roles={[Role.RH]}>
              <NewDossierPage />
            </Protected>
          }
        />
        <Route
          path="dossiers/:id"
          element={
            <Protected roles={DOSSIER_ROLES}>
              <DossierPage />
            </Protected>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
