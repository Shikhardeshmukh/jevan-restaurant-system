import React, { useEffect, useState } from 'react';
import App from './App';
import { apiRequest, getToken, setToken } from './api';
import { loadLiveMenu } from './liveMenu';

/** Staff must sign in, and the menu must load, before the billing screens open. */
export const Root: React.FC = () => {
  const [state, setState] = useState<'loading' | 'login' | 'ready' | 'offline'>(getToken() ? 'loading' : 'login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (state !== 'loading') return;
    apiRequest('/api/auth/me')
      .then(loadLiveMenu)
      .then(() => setState('ready'))
      .catch((e: Error) => { setError(e.message); setState(getToken() ? 'offline' : 'login'); });
  }, [state]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password, portal: 'pos' }),
      });
      setToken(res.token);
      setError('');
      setState('loading');
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (state === 'ready') return <App />;

  const field = 'w-full border border-stone-300 rounded-lg px-3 py-2 text-sm';
  const button = 'w-full bg-stone-900 text-white rounded-lg py-2 text-sm font-bold';
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f7f4ed] p-4">
      {state === 'login' ? (
        <form onSubmit={signIn} className="w-full max-w-xs bg-white rounded-xl border border-stone-200 p-5 space-y-3">
          <h1 className="font-bold text-stone-900">Jevan POS — Sign in</h1>
          <input className={field} placeholder="Username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <input className={field} placeholder="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p className="text-xs text-rose-700">{error}</p>}
          <button className={button}>Sign in</button>
        </form>
      ) : (
        <div className="max-w-xs text-center space-y-3 text-sm text-stone-700">
          <p>{state === 'loading' ? 'Loading…' : `Cannot reach the server: ${error}`}</p>
          {state === 'offline' && <button className={button} onClick={() => setState('loading')}>Try again</button>}
        </div>
      )}
    </div>
  );
};
