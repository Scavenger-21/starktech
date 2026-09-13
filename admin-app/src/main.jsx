import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AdminProvider } from './context/AdminContext'
import AdminProtectedRoute from './components/AdminProtectedRoute'

// Admin pages
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminResetPasswordPage from './pages/admin/AdminResetPasswordPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminProductsPage from './pages/admin/AdminProductsPage'
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage'
import AdminOrdersPage from './pages/admin/AdminOrdersPage'
import AdminCustomersPage from './pages/admin/AdminCustomersPage'
import AdminCustomizationsPage from './pages/admin/AdminCustomizationsPage'
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage'
import AdminFeaturedPage from './pages/admin/AdminFeaturedPage'

import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AdminProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/reset-password" element={<AdminResetPasswordPage />} />
          <Route path="/admin/dashboard" element={<AdminProtectedRoute><AdminDashboardPage /></AdminProtectedRoute>} />
          <Route path="/admin/products" element={<AdminProtectedRoute><AdminProductsPage /></AdminProtectedRoute>} />
          <Route path="/admin/categories" element={<AdminProtectedRoute><AdminCategoriesPage /></AdminProtectedRoute>} />
          <Route path="/admin/orders" element={<AdminProtectedRoute><AdminOrdersPage /></AdminProtectedRoute>} />
          <Route path="/admin/customers" element={<AdminProtectedRoute><AdminCustomersPage /></AdminProtectedRoute>} />
          <Route path="/admin/customizations" element={<AdminProtectedRoute><AdminCustomizationsPage /></AdminProtectedRoute>} />
          <Route path="/admin/payments" element={<AdminProtectedRoute><AdminPaymentsPage /></AdminProtectedRoute>} />
          <Route path="/admin/featured" element={<AdminProtectedRoute><AdminFeaturedPage /></AdminProtectedRoute>} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AdminProvider>
  </StrictMode>,
)

