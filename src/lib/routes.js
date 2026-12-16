export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  VERIFY_EMAIL: '/verify-email',
  DASHBOARD: '/dashboard',
  HABITS: '/habits',
  SLEEP: '/sleep',
  FITNESS: '/fitness',
  STUDY: '/study',
  MONEY: '/money',
  REMINDERS: '/reminders',
  ANALYTICS: '/analytics',
  SETTINGS: '/settings',
};

export const SECTION_ROUTES = [
  { id: 'dashboard', path: ROUTES.DASHBOARD, label: 'Dashboard' },
  { id: 'habits', path: ROUTES.HABITS, label: 'Habits' },
  { id: 'sleep', path: ROUTES.SLEEP, label: 'Sleep' },
  { id: 'fitness', path: ROUTES.FITNESS, label: 'Walking & Fitness' },
  { id: 'study', path: ROUTES.STUDY, label: 'Study' },
  { id: 'money', path: ROUTES.MONEY, label: 'Money Tracker' },
  { id: 'reminders', path: ROUTES.REMINDERS, label: 'Reminders' },
  { id: 'analytics', path: ROUTES.ANALYTICS, label: 'Analytics' },
  { id: 'settings', path: ROUTES.SETTINGS, label: 'Settings' },
];

export const MOBILE_DOCK_ROUTES = [
  { id: 'dashboard', path: ROUTES.DASHBOARD, label: 'Home' },
  { id: 'habits', path: ROUTES.HABITS, label: 'Habits' },
  { id: 'study', path: ROUTES.STUDY, label: 'Study' },
  { id: 'money', path: ROUTES.MONEY, label: 'Money' },
  { id: 'reminders', path: ROUTES.REMINDERS, label: 'Alerts' },
];

export function getRoutePathForSection(section) {
  const match = SECTION_ROUTES.find((item) => item.id === section);
  return match ? match.path : ROUTES.DASHBOARD;
}

export function getSectionByPathname(pathname) {
  const normalized = (pathname || '/').replace(/\/+$/, '') || '/';
  return SECTION_ROUTES.find((item) => item.path === normalized) || SECTION_ROUTES[0];
}
