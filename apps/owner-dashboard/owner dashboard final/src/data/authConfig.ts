export type LoginPortal = 'outlets' | 'jevan-store';

export type SessionRole = 'owner' | 'store-manager';

export interface AuthSession {
  username: string;
  displayName: string;
  role: SessionRole;
  initials: string;
  loggedInPortal: LoginPortal;
}

export interface DemoAccountCredential {
  id: string;
  username: string;
  aliases: string[];
  password: string;
  displayName: string;
  role: SessionRole;
  roleLabel: string;
  initials: string;
  allowedPortals: LoginPortal[];
  accessSummary: string;
}

export const DEMO_ACCOUNTS: DemoAccountCredential[] = [
  {
    id: 'acc-owner',
    username: 'owner',
    aliases: ['owner', 'riya@jevanpos.in', 'admin'],
    password: 'owner123',
    displayName: 'Riya Sharma',
    role: 'owner',
    roleLabel: 'Owner',
    initials: 'RS',
    allowedPortals: ['outlets', 'jevan-store'],
    accessSummary: 'All Outlets, Individual Outlets & Jevan Store',
  },
  {
    id: 'acc-store-manager',
    username: 'manager',
    aliases: ['manager', 'storemanager', 'store@jevanpos.in'],
    password: 'manager123',
    displayName: 'Store Manager',
    role: 'store-manager',
    roleLabel: 'Jevan Store Manager',
    initials: 'SM',
    allowedPortals: ['jevan-store'],
    accessSummary: 'Jevan Store only (cannot access All / Individual Outlets)',
  },
];

export type AuthAttemptResult =
  | { ok: true; session: AuthSession }
  | { ok: false; reason: 'invalid' | 'restricted-portal'; message: string };

export function authenticateLogin(
  portal: LoginPortal,
  rawUsername: string,
  rawPassword: string
): AuthAttemptResult {
  const uname = rawUsername.trim().toLowerCase();
  const pwd = rawPassword;

  if (!uname || !pwd) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Please enter both username and password.',
    };
  }

  const matched = DEMO_ACCOUNTS.find(
    (acc) =>
      acc.aliases.includes(uname) && acc.password === pwd
  );

  if (!matched) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Invalid username or password. Check the login credentials shown below.',
    };
  }

  if (!matched.allowedPortals.includes(portal)) {
    return {
      ok: false,
      reason: 'restricted-portal',
      message:
        'Access denied: Jevan Store Manager cannot access All Outlets or Individual Outlets. Please sign in through the Jevan Store login panel.',
    };
  }

  return {
    ok: true,
    session: {
      username: matched.username,
      displayName: matched.displayName,
      role: matched.role,
      initials: matched.initials,
      loggedInPortal: portal,
    },
  };
}
