// The login token lives in localStorage so a refresh keeps you signed in.
const KEY = "musubi_token";

export const getToken = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const setToken = (t) => { try { localStorage.setItem(KEY, t); } catch { /* storage blocked: stay signed in for this tab only */ } };
export const clearToken = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
