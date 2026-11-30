import axios from "axios";
import { clearToken, getToken } from "./tokenStore";

// In development the Vite proxy forwards /api to the backend. In production set VITE_API_URL.
const base = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const http = axios.create({ baseURL: base + "/api" });

// attach the login token to every request
http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

// Return response.data directly and turn failures into a readable Error message
http.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const url = err.config?.url || "";
    const isAuthForm = url.startsWith("/auth/login") || url.startsWith("/auth/register");
    if (err.response?.status === 401 && !isAuthForm) {
      clearToken(); // token expired or invalid: send the user back to the login page
      window.dispatchEvent(new Event("auth:expired"));
    }
    const message =
      err.response?.data?.message ||
      (err.request ? "Cannot reach the server. Is the backend running?" : err.message);
    return Promise.reject(new Error(message));
  }
);

// drop empty values so the URL stays tidy: ?page=2&sort=-createdAt
const clean = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== false && v != null));

const form = (field, file) => {
  const fd = new FormData();
  fd.append(field, file);
  return fd;
};

export const api = {
  // auth
  register: (data) => http.post("/auth/register", data),
  login: (data) => http.post("/auth/login", data),
  me: () => http.get("/auth/me"),
  // contacts
  list: (params) => http.get("/contacts", { params: clean(params) }),
  exportContacts: (params) => http.get("/contacts/export", { params: clean(params), responseType: "blob" }),
  importContacts: (file) => http.post("/contacts/import", form("file", file)),
  tags: () => http.get("/contacts/tags"),
  companies: () => http.get("/contacts/companies"),
  companyStats: () => http.get("/contacts/company-stats"),
  recent: () => http.get("/contacts/recent"),
  get: (id) => http.get("/contacts/" + id),
  create: (data) => http.post("/contacts", data),
  update: (id, data) => http.put("/contacts/" + id, data),
  remove: (id) => http.delete("/contacts/" + id),
  restore: (id) => http.patch("/contacts/" + id + "/restore"),
  toggleFavourite: (id) => http.patch("/contacts/" + id + "/favourite"),
  bulk: (ids, action) => http.patch("/contacts/bulk", { ids, action }),
  // lists
  lists: () => http.get("/lists"),
  createList: (data) => http.post("/lists", data),
  updateList: (id, data) => http.put("/lists/" + id, data),
  deleteList: (id) => http.delete("/lists/" + id),
  listMembers: (id, ids, action) => http.patch("/lists/" + id + "/contacts", { ids, action }),
  // photos
  uploadStatus: () => http.get("/uploads/status"),
  uploadPhoto: (file) => http.post("/uploads/photo", form("photo", file)),
  // interactions
  interactions: (id) => http.get("/contacts/" + id + "/interactions"),
  addInteraction: (id, data) => http.post("/contacts/" + id + "/interactions", data),
  timeline: (params) => http.get("/interactions", { params: clean(params) }),
  timelineSummary: () => http.get("/interactions/summary"),
  followups: () => http.get("/interactions/followups"),
  toggleFollowUp: (id) => http.patch("/interactions/" + id + "/done"),
  snooze: (id, days = 1) => http.patch("/interactions/" + id + "/snooze", { days }),
  // dashboard + health
  summary: () => http.get("/dashboard/summary"),
  health: () => http.get("/health"),
};
