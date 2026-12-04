import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import AdminLayout from './layouts/AdminLayout.jsx';
import StoreLayout from './layouts/StoreLayout.jsx';
import { Spinner } from './components/ui/States.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import ManageCustomers from './pages/admin/ManageCustomers.jsx';
import ManageInventory from './pages/admin/ManageInventory.jsx';
import ManageOrders from './pages/admin/ManageOrders.jsx';
import Reports from './pages/admin/Reports.jsx';
import Returns from './pages/admin/Returns.jsx';
import Payments from './pages/admin/finance/Payments.jsx';
import Invoices from './pages/admin/finance/Invoices.jsx';
import MyReturns from './pages/storefront/MyReturns.jsx';
import AdminProfile from './pages/admin/settings/AdminProfile.jsx';
import UserManagement from './pages/admin/settings/UserManagement.jsx';
import ActivityLogs from './pages/admin/settings/ActivityLogs.jsx';
import RequirePermission from './components/common/RequirePermission.jsx';
import Catalog from './pages/storefront/Catalog.jsx';
import Cart from './pages/storefront/Cart.jsx';
import MyOrders from './pages/storefront/MyOrders.jsx';
import OrderDetails from './pages/storefront/OrderDetails.jsx';

/** Blocks a route group unless the signed-in user has the right kind of role. */
function Guard({ staff }) {
  const { user, loading, isStaff } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (staff !== isStaff) return <Navigate to={isStaff ? '/admin' : '/store'} replace />;
  return <Outlet />;
}

function Home() {
  const { user, loading, isStaff } = useAuth();
  if (loading) return <Spinner />;
  return <Navigate to={!user ? '/login' : isStaff ? '/admin' : '/store'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<Guard staff />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="customers" element={<ManageCustomers />} />
          <Route path="orders" element={<ManageOrders />} />
          <Route path="inventory" element={<ManageInventory />} />
          <Route path="reports" element={<RequirePermission permission="dashboard.view"><Reports /></RequirePermission>} />
          <Route path="returns" element={<RequirePermission permission="returns.manage"><Returns /></RequirePermission>} />
          <Route path="finance/payments" element={<RequirePermission permission="finance.view"><Payments /></RequirePermission>} />
          <Route path="finance/invoices" element={<RequirePermission permission="finance.view"><Invoices /></RequirePermission>} />
          <Route path="settings" element={<Navigate to="profile" replace />} />
          <Route path="settings/profile" element={<AdminProfile />} />
          <Route path="settings/users" element={<RequirePermission permission="users.manage"><UserManagement /></RequirePermission>} />
          <Route path="settings/logs" element={<RequirePermission permission="logs.view"><ActivityLogs /></RequirePermission>} />
        </Route>
      </Route>

      <Route element={<Guard staff={false} />}>
        <Route path="/store" element={<StoreLayout />}>
          <Route index element={<Catalog />} />
          <Route path="cart" element={<Cart />} />
          <Route path="orders" element={<MyOrders />} />
          <Route path="orders/:id" element={<OrderDetails />} />
          <Route path="returns" element={<MyReturns />} />
        </Route>
      </Route>

      <Route path="*" element={<Home />} />
    </Routes>
  );
}
