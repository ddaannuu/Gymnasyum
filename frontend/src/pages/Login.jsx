import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, ApiError, errMsg, getToken } from '../api';
import { Button, ErrorBox, Field, inputCls } from '../components/ui';

export default function Login() {
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [general, setGeneral] = useState('');
  const [busy, setBusy] = useState(false);
  if (getToken()) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({}); setGeneral('');
    try {
      const { token } = await api.post('/auth/login', f);
      localStorage.setItem('token', token);
      nav('/', { replace: true });
    } catch (err) {
      err instanceof ApiError && err.status === 422 ? setErrors(err.details) : setGeneral(errMsg(err));
    } finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-7 shadow-sm ring-1 ring-neutral-100">
        <div>
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-600 text-lg font-black text-white">G</div>
          <h1 className="text-2xl font-extrabold tracking-tight">Gymnasyum</h1>
          <p className="text-sm text-neutral-500">Smart Reminder & Follow-up · Admin</p>
        </div>
        <Field label="Email" error={errors.email}><input type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Kata sandi" error={errors.password}><input type="password" className={inputCls} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <ErrorBox>{general}</ErrorBox>
        <Button className="w-full" disabled={busy}>{busy ? 'Masuk…' : 'Masuk'}</Button>
      </form>
    </div>
  );
}
