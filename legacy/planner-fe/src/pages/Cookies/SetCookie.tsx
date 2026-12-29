import { useEffect } from 'react';
import { navigateTo } from '../../utils/navigate'; 

export default function SetCookiePage({pathname}) {
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const users = JSON.parse(urlParams.get('users') ?? "");

    if (users) {
      document.cookie = `user-token=${users[0].token}; path=/; secure; sameSite=None`;
      navigateTo(`${process.env.REACT_APP_FE_URL}${pathname}` as string);
    } else {
      console.error('Token not provided');
    }
  }, []);
  return <div>Setting up session</div>;
}
