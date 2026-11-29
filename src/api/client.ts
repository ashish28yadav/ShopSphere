import axios, { AxiosError } from "axios";

export const TOKEN_STORAGE_KEY = "shopsphere-access-token";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api/v1";

export const apiClient = axios.create({
  baseURL: API_BASE_URL.replace(/\/+$/, ""),
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  timeout: 15000,
  paramsSerializer: { indexes: null },
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    if (error.response?.status === 401 && !error.config?.url?.includes("/auth/")) {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event("shopsphere:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string; fieldErrors?: Record<string, string> }>(error)) {
    const data = error.response?.data;
    if (data?.message) {
      const fieldError = data.fieldErrors ? Object.values(data.fieldErrors)[0] : undefined;
      return fieldError ? `${data.message} ${fieldError}` : data.message;
    }
    if (error.code === "ECONNABORTED") return "The server took too long to respond. Please try again.";
    if (!error.response) return "ShopSphere could not reach the server. Check your connection and try again.";
  }
  return "Something went wrong. Please try again.";
}
