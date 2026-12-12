import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, CircleAlert, Eye, EyeOff, KeyRound, LockKeyhole, LogOut, Shield, UserRound, Fingerprint, Activity, Layers3 } from 'lucide-react';
import { request } from './api.js';

const action = (name, body = {}) => request('auth/' + name, { method: 'POST', body });

function AuthForm({ onSignIn }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const registering = mode === 'register';

  function changeMode() {
    setMode(registering ? 'login' : 'register');
    setPassword('');
    setVisible(false);
    setMessage(null);
  }

  async function submit(event) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      if (registering) {
        await action('register', { email, password });
        setMode('login');
        setPassword('');
        setVisible(false);
        setMessage({ type: 'success', text: 'Account created. Sign in to continue.' });
      } else {
        onSignIn(await action('login', { email, password }));
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="form-title">
      <div className="panel-icon"><KeyRound size={22} /></div>
      <h1 id="form-title">{registering ? 'Create an account' : 'Sign in'}</h1>
      <p className="muted">{registering ? 'Create your credentials to access your workspace.' : 'Enter your credentials to access your workspace.'}</p>
      <form onSubmit={submit} className="auth-form">
        <label className="field">Email address
          <input type="email" autoComplete="email" required maxLength={254} value={email}
            onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
        </label>
        <div className="field"><label htmlFor="password">Password</label>
          <span className="password-field">
            <input id="password" type={visible ? 'text' : 'password'} autoComplete={registering ? 'new-password' : 'current-password'}
              required minLength={registering ? 12 : undefined} value={password}
              onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password"
              aria-describedby={registering ? 'password-hint' : undefined} />
            <button type="button" className="icon-button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </span>
        </div>
        {registering && <small id="password-hint" className="field-hint">At least 12 characters, up to 72 UTF-8 bytes.</small>}
        {message && <Notice message={message} />}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}
          <ArrowRight size={18} />
        </button>
      </form>
      <p className="switch-mode">
        {registering ? 'Already have an account?' : 'New to CipherGate?'}
        <button type="button" className="text-button" onClick={changeMode} disabled={busy}>
          {registering ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </section>
  );
}

function Notice({ message }) {
  const Icon = message.type === 'success' ? CheckCircle2 : CircleAlert;
  return <div className={'notice ' + message.type} role={message.type === 'error' ? 'alert' : 'status'}>
    <Icon size={18} />
    <span>{message.text}</span>
  </div>;
}

function Dashboard({ session, onSession, onSignOut }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function checkAccess(path, successText) {
    setBusy(true);
    setMessage(null);
    try {
      let result;
      try {
        result = await request(path, { token: session.accessToken });
      } catch (error) {
        if (error.status !== 401) throw error;
        const renewed = await action('refresh');
        onSession(renewed);
        result = await request(path, { token: renewed.accessToken });
      }
      setMessage({ type: 'success', text: result.message || successText });
    } catch (error) {
      if (error.status === 401) {
        onSignOut();
      } else {
        setMessage({ type: 'error', text: error.message });
      }
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setMessage(null);
    try {
      await action('logout');
      onSignOut();
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel dashboard" aria-labelledby="dashboard-title">
      <div className="panel-icon"><UserRound size={22} /></div>
      <h1 id="dashboard-title">Your account</h1>
      <p className="muted">Review your account and verify the permissions for this session.</p>
      <dl className="account-data">
        <div><dt>Email</dt><dd>{session.user.email}</dd></div>
        <div><dt>Role</dt><dd className="role-label">{session.user.role}</dd></div>
      </dl>
      {message && <Notice message={message} />}
      <div className="account-actions">
        <button className="primary" disabled={busy} onClick={() => checkAccess('auth/me', 'Your session is active.')}>
          <Activity size={17} /> Check session
        </button>
        <button className="secondary" disabled={busy} onClick={() => checkAccess('admin', 'Admin access granted.')}>
          <Shield size={18} /> Check admin access
        </button>
        <button className="secondary signout" disabled={busy} onClick={signOut}><LogOut size={18} /> Sign out</button>
      </div>
    </section>
  );
}

export function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [restoreError, setRestoreError] = useState('');

  useEffect(() => {
    action('refresh')
      .then(setSession)
      .catch((error) => { if (error.status !== 401) setRestoreError(error.message); })
      .finally(() => setLoading(false));
  }, []);

  const brand = <div className="brand"><span className="brand-mark"><Shield size={21} /></span>CipherGate</div>;

  return (
    <main className={session ? 'layout signed-in' : 'layout'}>
      {session ? <header className="account-header">{brand}<span className="session-label"><span /> Signed in</span></header>
        : <aside className="identity">
            {brand}
            <div className="identity-content">
              <div className="identity-art" aria-hidden="true">
                <div className="orbit outer"></div><div className="orbit inner"></div>
                <span className="satellite top"><Fingerprint size={24} /></span>
                <span className="satellite bottom"><Layers3 size={23} /></span>
                <div className="lock"><LockKeyhole size={62} strokeWidth={1.4} /></div>
              </div>
              <div className="identity-copy">
                <p className="identity-heading">Identity and access</p>
                <p className="identity-description">Manage your account, session, and permissions in one place.</p>
              </div>
            </div>
          </aside>}
      <div className="workspace">
        {loading ? <div className="loading" role="status">Checking your session…</div> : session
          ? <Dashboard session={session} onSession={setSession} onSignOut={() => setSession(null)} />
          : <div className="form-shell">{restoreError && <Notice message={{ type: 'error', text: restoreError }} />}
              <AuthForm onSignIn={(next) => { setRestoreError(''); setSession(next); }} />
            </div>}
      </div>
    </main>
  );
}
