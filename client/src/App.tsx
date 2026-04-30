import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import OperationsLayout from './components/OperationsLayout'
import RequireAuth from './components/RequireAuth'
import LoginPage from './pages/LoginPage'
import SplashPage from './pages/SplashPage'
import LandingPage from './pages/LandingPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import TripsPage from './pages/TripsPage'
import TripDetailPage from './pages/TripDetailPage'
import ClientsPage from './pages/ClientsPage'
import AIToolsPage from './pages/AIToolsPage'
import PromptsPage from './pages/PromptsPage'
import AdminPage from './pages/AdminPage'
import LeadsPage from './pages/LeadsPage'
import InvoicesPage from './pages/finance/InvoicesPage'
import PaymentsInPage from './pages/finance/PaymentsInPage'
import PaymentsOutPage from './pages/finance/PaymentsOutPage'
import BankReconciliationPage from './pages/finance/BankReconciliationPage'
import StatementsPage from './pages/finance/StatementsPage'
import RunningBalancesPage from './pages/finance/RunningBalancesPage'
import LedgerPage from './pages/finance/LedgerPage'
import ProfitLossPage from './pages/finance/ProfitLossPage'
import CurrenciesPage from './pages/finance/CurrenciesPage'
import TravelersPage from './pages/TravelersPage'
import CountriesCitiesPage from './pages/data/CountriesCitiesPage'
import AirportsPage from './pages/data/AirportsPage'
import HotelsPage from './pages/data/HotelsPage'
import SuppliersPage from './pages/data/SuppliersPage'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/splash" element={<SplashPage />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <RequireAuth>
              <OperationsLayout />
            </RequireAuth>
          }
        >
          <Route index element={<LeadsPage />} />
          <Route path="leads" element={<LeadsPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="trips" element={<TripsPage />} />
          <Route path="trips/:id" element={<TripDetailPage />} />
          <Route path="clients" element={<ClientsPage />} />
          <Route path="finance/invoices" element={<InvoicesPage />} />
          <Route path="finance/payments-in" element={<PaymentsInPage />} />
          <Route path="finance/payments-out" element={<PaymentsOutPage />} />
          <Route path="finance/bank-reconciliation" element={<BankReconciliationPage />} />
          <Route path="finance/statements" element={<StatementsPage />} />
          <Route path="finance/running-balances" element={<RunningBalancesPage />} />
          <Route path="finance/ledger" element={<LedgerPage />} />
          <Route path="finance/profit-loss" element={<ProfitLossPage />} />
          <Route path="finance/currencies" element={<CurrenciesPage />} />
          <Route path="travelers" element={<TravelersPage />} />
          <Route path="data/countries-cities" element={<CountriesCitiesPage />} />
          <Route path="data/airports" element={<AirportsPage />} />
          <Route path="data/hotels" element={<HotelsPage />} />
          <Route path="data/suppliers" element={<SuppliersPage />} />
          <Route path="ai" element={<AIToolsPage />} />
          <Route path="prompts" element={<PromptsPage />} />
          <Route path="ops" element={<AdminPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
