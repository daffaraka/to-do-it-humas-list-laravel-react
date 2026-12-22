import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import type { AxiosResponse } from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
});

export const getStorageUrl = (filePath: string): string => {
  if (/^https?:\/\//i.test(filePath)) {
    return filePath;
  }

  const rawApiUrl = import.meta.env.VITE_API_URL;
  const apiUrl = rawApiUrl !== undefined && rawApiUrl !== '' ? rawApiUrl : 'http://localhost:8000/api';
  const baseUrl = apiUrl.replace(/\/api\/?$/, '');
  const cleanPath = filePath.replace(/^\/+/, '').replace(/^storage\//, '');

  return `${baseUrl}/files/${cleanPath}`;
};

const CACHE_PREFIX = 'timepro-api-cache:';
const DEFAULT_CACHE_TTL = 30_000;
const FRESH_WINDOW_MS = 5_000;
const cacheRequests = new Map<string, Promise<AxiosResponse>>();
let cacheGeneration = 0;

type CachedResponse<T> = {
  expiresAt: number;
  freshUntil: number;
  data: T;
};

const getAuthCacheScope = (): string => {
  const user = useAuthStore.getState().user;
  if (!user) return 'anon';
  return `${user.id}:${user.role?.id || 'none'}`;
};

const scopedCacheKey = (url: string): string => `${CACHE_PREFIX}${getAuthCacheScope()}:${url}`;

const readCache = <T,>(key: string): CachedResponse<T> | null => {
  if (typeof window === 'undefined') return null;

  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedResponse<T>;
    if (!cached || cached.expiresAt <= Date.now()) {
      sessionStorage.removeItem(key);
      return null;
    }
    return cached;
  } catch {
    return null;
  }
};

const writeCache = <T,>(key: string, data: T, ttl: number) => {
  if (typeof window === 'undefined') return;
  try {
    const now = Date.now();
    sessionStorage.setItem(key, JSON.stringify({
      expiresAt: now + ttl,
      freshUntil: now + Math.min(FRESH_WINDOW_MS, ttl),
      data,
    } satisfies CachedResponse<T>));
  } catch {
    // sessionStorage can be unavailable or full; the network response still works.
  }
};

export const clearApiCache = () => {
  cacheGeneration += 1;
  cacheRequests.clear();
  if (typeof window === 'undefined') return;
  Object.keys(sessionStorage)
    .filter((key) => key.startsWith(CACHE_PREFIX))
    .forEach((key) => sessionStorage.removeItem(key));
};

/** Return fresh cached data without extra traffic, or serve stale cache while refreshing in background. */
export const cachedGet = async <T = unknown>(url: string, ttl = DEFAULT_CACHE_TTL): Promise<AxiosResponse<T>> => {
  const key = scopedCacheKey(url);
  const cached = readCache<T>(key);

  if (cached !== null) {
    const isFresh = cached.freshUntil > Date.now();
    if (!isFresh && !cacheRequests.has(key)) {
      const requestGen = cacheGeneration;
      const refresh = api.get<T>(url)
        .then((response) => {
          if (requestGen === cacheGeneration) {
            writeCache(key, response.data, ttl);
          }
          return response;
        })
        .catch(() => ({ data: cached.data }) as AxiosResponse<T>)
        .finally(() => cacheRequests.delete(key));
      cacheRequests.set(key, refresh as Promise<AxiosResponse>);
    }
    return { data: cached.data } as AxiosResponse<T>;
  }

  if (!cacheRequests.has(key)) {
    const requestGen = cacheGeneration;
    const request = api.get<T>(url)
      .then((response) => {
        if (requestGen === cacheGeneration) {
          writeCache(key, response.data, ttl);
        }
        return response;
      })
      .finally(() => cacheRequests.delete(key));
    cacheRequests.set(key, request as Promise<AxiosResponse>);
  }

  return cacheRequests.get(key) as Promise<AxiosResponse<T>>;
};

api.interceptors.request.use((config) => {
  // Skip ngrok browser warning page
  config.headers['ngrok-skip-browser-warning'] = 'true';
  
  if (typeof window !== 'undefined') {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.config.method && response.config.method.toLowerCase() !== 'get') {
      clearApiCache();
    }
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

export default api;
