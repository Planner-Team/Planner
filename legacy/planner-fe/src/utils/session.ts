const COOKIE_NAME = 'user-token';

/** The same lifetime as the token that the server issues. */
const LIFETIME_SECONDS = 12 * 60 * 60;

/** The saved login token, or null when the user has to sign in. */
export const readUserToken = (): string | null =>
  document.cookie.match(/user-token=([^;]+)/)?.[1] ?? null;

/** Saves the login token for the whole site. */
export const saveUserToken = (token: string) => {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  clearUserToken();
  document.cookie = `${COOKIE_NAME}=${token}; path=/; max-age=${LIFETIME_SECONDS}; SameSite=Lax${secure}`;
};

/**
 * Deletes the token on the current path and on every folder above it. Older
 * versions saved one cookie per path, and the browser prefers the deepest one.
 */
export const clearUserToken = () => {
  const parts = window.location.pathname.split('/').filter(Boolean);
  const paths = parts.map((_, i) => `/${parts.slice(0, i + 1).join('/')}`);
  ['/', ...paths].forEach((path) => {
    document.cookie = `${COOKIE_NAME}=; path=${path}; max-age=0`;
  });
};
