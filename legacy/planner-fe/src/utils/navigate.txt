const canParseUrl = (url: string) => {
  try {
    return !!new URL(url);
  } catch (_) {
    return false;
  }
};

export const navigateTo = (path: string) => {
  //in case path is absolute
  if (canParseUrl(path) && path !== window.location.href) {
    window.location.href = path;
    return;
    //in case path is relative
  } else if (!path.match(/^\//) || window.location.pathname === path) return;
  window.location.href = window.location.origin + path;
};
