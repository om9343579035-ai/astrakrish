/**
 * Centralized API base URL for all ASTRAKRISH frontend services.
 * Configure VITE_API_BASE_URL in Vercel / root .env for production Render deployments.
 */
export const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000'
).replace(/\/+$/, '');
