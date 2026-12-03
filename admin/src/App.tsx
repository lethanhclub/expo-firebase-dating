import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useState, type FormEvent } from 'react';

import { auth, db } from './firebase';

type Report = {
  id: string;
  reporterId: string;
  reportedId: string;
  reason: string;
  createdAt: Date | null;
};

type UserInfo = { name: string; banned: boolean };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (next) => {
        setUser(next);
        // The "admin" custom claim is set by the seed script. Firestore rules check it too.
        setIsAdmin(next ? (await next.getIdTokenResult()).claims.admin === true : false);
        setReady(true);
      }),
    [],
  );

  if (!ready) return <p className="muted">Loading…</p>;
  if (!user) return <SignIn />;
  if (!isAdmin) {
    return (
      <main>
        <p>{user.email} is not an admin.</p>
        <button onClick={() => signOut(auth)}>Sign out</button>
      </main>
    );
  }
  return <Reports email={user.email ?? ''} />;
}

function SignIn() {
  const [email, setEmail] = useState('admin@demo.dev');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setError('Sign-in failed. Did you run the emulators and `npm run seed`?');
    }
  }

  return (
    <main>
      <h1>Spark admin</h1>
      <form onSubmit={submit} className="card">
        <label>
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit">Sign in</button>
      </form>
    </main>
  );
}

function Reports({ email }: { email: string }) {
  const [reports, setReports] = useState<Report[] | null>(null);
  const [users, setUsers] = useState<Record<string, UserInfo>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'reports'),
      where('status', '==', 'open'),
      orderBy('createdAt', 'desc'),
    );
    return onSnapshot(
      q,
      (snap) =>
        setReports(
          snap.docs.map((d) => ({
            id: d.id,
            reporterId: d.get('reporterId'),
            reportedId: d.get('reportedId'),
            reason: d.get('reason'),
            createdAt: d.get('createdAt')?.toDate() ?? null,
          })),
        ),
      () => setError('Could not load reports.'),
    );
  }, []);

  useEffect(() => {
    const ids = new Set((reports ?? []).flatMap((r) => [r.reporterId, r.reportedId]));
    const missing = [...ids].filter((id) => !(id in users));
    if (missing.length === 0) return;
    void Promise.all(missing.map((id) => getDoc(doc(db, 'users', id)))).then((snaps) =>
      setUsers((prev) => {
        const next = { ...prev };
        for (const s of snaps) {
          next[s.id] = { name: s.get('name') ?? s.id, banned: s.get('banned') === true };
        }
        return next;
      }),
    );
  }, [reports, users]);

  async function ban(uid: string) {
    await updateDoc(doc(db, 'users', uid), { banned: true });
    setUsers((prev) => ({ ...prev, [uid]: { ...prev[uid], name: prev[uid]?.name ?? uid, banned: true } }));
  }

  async function resolve(id: string) {
    await updateDoc(doc(db, 'reports', id), { status: 'resolved' });
  }

  const nameOf = (id: string) => users[id]?.name ?? id;

  return (
    <main>
      <header>
        <h1>Open reports</h1>
        <span className="muted">
          {email} · <button className="link" onClick={() => signOut(auth)}>Sign out</button>
        </span>
      </header>
      {error && <p className="error">{error}</p>}
      {reports === null ? (
        <p className="muted">Loading…</p>
      ) : reports.length === 0 ? (
        <p className="muted">No open reports.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Reported user</th>
              <th>Reason</th>
              <th>Reported by</th>
              <th>When</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => {
              const banned = users[r.reportedId]?.banned === true;
              return (
                <tr key={r.id}>
                  <td>
                    {nameOf(r.reportedId)} {banned && <span className="badge">Banned</span>}
                  </td>
                  <td>{r.reason}</td>
                  <td>{nameOf(r.reporterId)}</td>
                  <td>{r.createdAt?.toLocaleString() ?? '…'}</td>
                  <td className="actions">
                    <button disabled={banned} onClick={() => void ban(r.reportedId)}>
                      Ban user
                    </button>
                    <button className="secondary" onClick={() => void resolve(r.id)}>
                      Resolve
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </main>
  );
}
