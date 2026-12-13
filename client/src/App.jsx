import { Navigate, Route, Routes } from 'react-router-dom'
import DashboardShell from './components/DashboardShell'
import ProtectedRoute from './components/ProtectedRoute'
import AdminDashboard from './pages/AdminDashboard'
import CustomerDashboard from './pages/CustomerDashboard'
import CustomerHistoryPage from './pages/CustomerHistoryPage'
import CustomerProfilePage from './pages/CustomerProfilePage'
import DataRequestPage from './pages/DataRequestPage'
import CustomerRepairPage from './pages/CustomerRepairPage'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import NewRepairPage from './pages/NewRepairPage'
import ProviderDashboard from './pages/ProviderDashboard'
import ProviderHistoryPage from './pages/ProviderHistoryPage'
import ProviderJobsPage from './pages/ProviderJobsPage'
import ProviderOpenPage from './pages/ProviderOpenPage'
import ProviderProfilePage from './pages/ProviderProfilePage'
import ProviderRequestPage from './pages/ProviderRequestPage'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage'
import RegisterPage from './pages/RegisterPage'
import TermsPage from './pages/TermsPage'

function App() {
  return (
    <Routes>
      <Route element={<LandingPage />} path="/" />
      <Route element={<LoginPage />} path="/login" />
      <Route element={<RegisterPage />} path="/register" />
      <Route element={<PrivacyPolicyPage />} path="/privacy" />
      <Route element={<TermsPage />} path="/terms" />
      <Route element={<ProtectedRoute roles={['customer']} />}>
        <Route element={<DashboardShell />}>
          <Route element={<CustomerDashboard />} path="/customer" />
          <Route element={<NewRepairPage />} path="/customer/repairs/new" />
          <Route element={<CustomerRepairPage />} path="/customer/repairs/:repairRequestId" />
          <Route element={<CustomerHistoryPage />} path="/customer/history" />
          <Route element={<CustomerProfilePage />} path="/customer/profile" />
          <Route element={<DataRequestPage />} path="/customer/data-request" />
        </Route>
      </Route>
      <Route element={<ProtectedRoute roles={['provider']} />}>
        <Route element={<DashboardShell />}>
          <Route element={<ProviderDashboard />} path="/provider" />
          <Route element={<ProviderOpenPage />} path="/provider/open" />
          <Route element={<ProviderRequestPage />} path="/provider/requests/:repairRequestId" />
          <Route element={<ProviderJobsPage />} path="/provider/jobs" />
          <Route element={<ProviderHistoryPage />} path="/provider/history" />
          <Route element={<ProviderProfilePage />} path="/provider/profile" />
          <Route element={<DataRequestPage />} path="/provider/data-request" />
        </Route>
      </Route>
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<DashboardShell />}>
          <Route element={<AdminDashboard />} path="/admin" />
        </Route>
      </Route>
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  )
}

export default App
