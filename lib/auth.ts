export const setToken = (token: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('diagram_app_token', token);
  }
};

export const getToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('diagram_app_token');
  }
  return null;
};

export const removeToken = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('diagram_app_token');
  }
};

export const isLoggedIn = (): boolean => {
  return !!getToken();
};
