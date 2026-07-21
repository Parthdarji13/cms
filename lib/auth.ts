export const setToken = (token: string) => {
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('diagram_app_token', token);
    localStorage.removeItem('diagram_app_token'); // Clean legacy token
  }
};

export const getToken = (): string | null => {
  if (typeof window !== 'undefined') {
    // Clean any legacy localStorage token
    if (localStorage.getItem('diagram_app_token')) {
      localStorage.removeItem('diagram_app_token');
    }
    return sessionStorage.getItem('diagram_app_token');
  }
  return null;
};

export const removeToken = () => {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem('diagram_app_token');
    localStorage.removeItem('diagram_app_token');
  }
};

export const isLoggedIn = (): boolean => {
  return !!getToken();
};
