import { useEffect } from 'react';
import { navigateTo } from '../../utils/navigate';
import { saveUserToken } from '../../utils/session';

export default function SetCookiePage({pathname}) {
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get('token');
    // Remove the token from the address bar and from the browser history
    window.history.replaceState(null, '', window.location.pathname);

    if (token) {
      saveUserToken(token);
      navigateTo(`${process.env.REACT_APP_FE_URL}${pathname}` as string);
    } else {
      console.error('Token not provided');
    }
  }, []);
  return <div>Setting up session</div>;
}
