// client/src/App.tsx
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import { GuestRoute, ProtectedRoute, RoleRoute } from './components/RouteGuards';
import Account from './pages/Account';
import Categories from './pages/Categories';
import Brands from './pages/Brands';
import ChangePassword from './pages/ChangePassword';
import { lazy } from 'react';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const InventoryReport = lazy(() => import('./pages/reports/InventoryReport'));
const ReturnsReport = lazy(() => import('./pages/reports/ReturnsReport'));
const StaffReport = lazy(() => import('./pages/reports/StaffReport'));
import Login from './pages/Login';
import Products from './pages/Products';
import Purchases from './pages/Purchases';
import Sales from './pages/Sales';
import Suppliers from './pages/Suppliers';
import Users from './pages/Users';
import AuditLog from './pages/AuditLog';

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        {/* Outside AppLayout on purpose: no sidebar/links while a temporary password is active */}
        <Route path="change-password" element={<ChangePassword />} />

        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="categories" element={<Categories />} />
          <Route path="brands" element={<Brands />} />
          <Route path="sales" element={<Sales />} />
          <Route path="purchases" element={<Purchases />} /> {/* preorders: owner + staff; purchase records: owner tab */}
          <Route path="account" element={<Account />} />

          {/* Owner + manager */}
          <Route element={<RoleRoute roles={['owner', 'manager']} />}>
            <Route path="suppliers" element={<Suppliers />} />
            <Route path="reports/inventory" element={<InventoryReport />} />
            <Route path="reports/returns" element={<ReturnsReport />} />
          </Route>

          {/* Owner only */}
          <Route element={<RoleRoute roles={['owner']} />}>
            <Route path="users" element={<Users />} />
            <Route path="reports/staff" element={<StaffReport />} />
            <Route path="audit-log" element={<AuditLog />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
