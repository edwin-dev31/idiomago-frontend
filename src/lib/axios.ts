import axios, { AxiosError } from "axios";
import toast from "react-hot-toast";
import { STORAGE_KEYS } from "@/lib/constants/vault";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:1731/idiomago";

const PUBLIC_AUTH_PATHS = ["/auth/login", "/auth/register", "/auth/verify", "/auth/resend"];
const SESSION_EXPIRED_EVENT = "auth:session-expired";

let isHandlingSessionExpiry = false;

export function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

function isPublicAuthRequest(url?: string): boolean {
  if (!url) return false;
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

export function triggerSessionExpired() {
  if (isHandlingSessionExpiry) return;
  isHandlingSessionExpiry = true;

  localStorage.removeItem(STORAGE_KEYS.TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER_ID);

  console.clear();

  toast.dismiss();
  toast.error("Tu sesión se cerró. Por favor, vuelve a iniciar sesión.", {
    id: "session-expired",
    duration: 4500,
  });

  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));

  window.setTimeout(() => {
    isHandlingSessionExpiry = false;
  }, 1500);
}

const javaAPI = axios.create({
  baseURL: BACKEND_URL,
});

javaAPI.interceptors.request.use((config) => {
  if (isPublicAuthRequest(config.url)) {
    return config;
  }

  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  if (isHandlingSessionExpiry || (token && isTokenExpired(token))) {
    triggerSessionExpired();
    return Promise.reject(new axios.CanceledError("Session expired"));
  }

  return config;
});

javaAPI.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const url = error.config?.url;

    if (status === 401 && !isPublicAuthRequest(url)) {
      triggerSessionExpired();
      return Promise.reject(new axios.CanceledError("Session expired"));
    }

    return Promise.reject(error);
  }
);

const javaOauth = `${BACKEND_URL}/oauth2/authorization`;
export { javaAPI, javaOauth, SESSION_EXPIRED_EVENT };
