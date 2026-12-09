import { NavLink, Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { CalendarDays, Home, LogOut, MessageCircle, Users } from 'lucide-react';
import { getToken } from './api';
import { cx } from './components/ui';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Schedules from './pages/Schedules';
import ScheduleDetail from './pages/ScheduleDetail';
import Reminders from './pages/Reminders';

const NAV = [['/', 'Beranda', Home], ['/customers', 'Customer', Users], ['/schedules', 'Jadwal', CalendarDays], ['/reminders', 'Follow-up', MessageCircle]];

function Layout() {
  const nav = useNavigate();
  if (!getToken()) return <Navigate to="/login" replace />;
  const logout = () => { localStorage.removeItem('token'); nav('/login'); };
  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-1 border-r border-neutral-100 bg-white p-5 md:flex">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 font-black text-white">G</div>
          <span className="font-extrabold tracking-tight">Gymnasyum</span>
        </div>
        {NAV.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold', isActive ? 'bg-rose-50 text-rose-700' : 'text-neutral-600 hover:bg-neutral-50')}>
            <Icon size={18} />{label}
          </NavLink>
        ))}
        <button onClick={logout} className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-neutral-500 hover:bg-neutral-50"><LogOut size={18} />Keluar</button>
      </aside>
      <main className="min-w-0 flex-1 pb-24 md:pb-10">
        <div className="flex items-center justify-between px-4 pt-4 md:hidden">
          <span className="font-extrabold tracking-tight text-rose-600">Gymnasyum</span>
          <button onClick={logout} className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100" aria-label="Keluar"><LogOut size={18} /></button>
        </div>
        <div className="mx-auto max-w-3xl px-4 py-5 md:py-8"><Outlet /></div>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-neutral-100 bg-white/95 backdrop-blur md:hidden">
        {NAV.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold', isActive ? 'text-rose-600' : 'text-neutral-400')}>
            <Icon size={20} />{label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="schedules" element={<Schedules />} />
        <Route path="schedules/:id" element={<ScheduleDetail />} />
        <Route path="reminders" element={<Reminders />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
