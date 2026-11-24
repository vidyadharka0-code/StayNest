# StayNest – Frontend Application

StayNest Single-Page Application (SPA) built with React 18, Vite, TypeScript, and Tailwind CSS for single-property PG management in Bengaluru, Karnataka.

## 🚀 Features

- **React 18 & Vite**: Ultra-fast local development with Hot Module Replacement (HMR) and optimized rollup production bundles.
- **TypeScript Strict Mode**: 100% type safety across services, contexts, routes, and UI components.
- **Zero-Storage JWT Security**: No auth tokens stored in `localStorage` or `sessionStorage`. All authentication state is handled via secure, HTTP-only, SameSite cookies.
- **Route Guards**:
  - `ProtectedRoute`: Enforces authenticated session with `OWNER` role, preserves attempted deep-link paths in router state.
  - `PublicRoute`: Prevents authenticated users from seeing `/login` and redirects them to their intended destination or the dashboard.
- **Tailwind CSS & Lucide Icons**: Modern dashboard shell with a responsive slide-over sidebar on mobile and full desktop navigation.
- **Centralized Axios Client**: Automatic cookie forwarding (`withCredentials: true`), standardized error interceptor, and seamless `/api` proxying.

## 📦 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Local Development Server
```bash
npm run dev
```
The frontend dev server starts at `http://localhost:3000`. API requests to `/api` are automatically proxied to the backend at `http://localhost:5000`.

### 3. Production Build
```bash
npm run build
```
Generates production-ready static assets in `dist/`.

### 4. Preview Production Build
```bash
npm run preview
```

## 🔒 Security Principles

1. **Never store tokens in browser storage** (`localStorage`, `sessionStorage`, or IndexedDB).
2. All authenticated API requests rely on the `staynest_token` cookie configured by the backend with `HttpOnly; SameSite=Lax`.
3. In production, HTTPS cookies will automatically set the `Secure` flag.
