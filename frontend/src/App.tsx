import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router';
import { Toaster } from 'sonner';
import { AppShell } from './components/AppShell';
import { ContactPage } from './features/contacts/ContactPage';
import { ContactsPage } from './features/contacts/ContactsPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { DealPage } from './features/deals/DealPage';
import { DealsPage } from './features/deals/DealsPage';
import { OrganizationPage } from './features/organizations/OrganizationPage';
import { OrganizationsPage } from './features/organizations/OrganizationsPage';
import { PipelinePage } from './features/pipeline/PipelinePage';
import { NotFound } from './components/NotFound';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, staleTime: 5_000 },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="organizations" element={<OrganizationsPage />} />
            <Route path="organizations/:id" element={<OrganizationPage />} />
            <Route path="contacts" element={<ContactsPage />} />
            <Route path="contacts/:id" element={<ContactPage />} />
            <Route path="deals" element={<DealsPage />} />
            <Route path="deals/:id" element={<DealPage />} />
            <Route path="pipeline" element={<PipelinePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="bottom-right" toastOptions={{ className: 'toast' }} />
    </QueryClientProvider>
  );
}
