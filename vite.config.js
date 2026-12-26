/* global process */
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function isLocalOrLoopbackHostname(rawHostname) {
  let host = rawHostname.trim().toLowerCase()
  while (host.endsWith('.')) {
    host = host.slice(0, -1)
  }
  if (host.startsWith('[') && host.endsWith(']')) {
    host = host.slice(1, -1)
  }
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === 'localhost.localdomain'
  ) {
    return true
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    const octets = host.split('.').map(Number)
    if (octets.some((n) => n < 0 || n > 255)) {
      return true
    }
    return (
      octets[0] === 127 ||
      (octets[0] === 0 && octets[1] === 0 && octets[2] === 0 && octets[3] === 0)
    )
  }

  if (host.includes(':')) {
    const normalized = host.replace(/^::ffff:/, '')
    if (normalized === '::1' || normalized === '0:0:0:0:0:0:0:1') return true
    if (normalized === '::' || normalized === '0:0:0:0:0:0:0:0') return true
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(normalized)) {
      return isLocalOrLoopbackHostname(normalized)
    }
  }

  return false
}

/**
 * Validates VITE_API_BASE_URL for production Vite builds.
 * Never includes raw environment values or credentials in thrown errors.
 */
export function validateProductionApiBaseUrl(rawValue) {
  if (typeof rawValue !== 'string' || !rawValue.trim()) {
    throw new Error(
      'Production build requires VITE_API_BASE_URL to be explicitly set to a valid HTTPS URL.'
    )
  }

  const trimmed = rawValue.trim()
  if (trimmed.includes('*')) {
    throw new Error(
      'Production build rejected VITE_API_BASE_URL: wildcards are not allowed.'
    )
  }

  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error(
      'Production build rejected VITE_API_BASE_URL: value must be a valid absolute URL.'
    )
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(
      'Production build rejected VITE_API_BASE_URL: HTTPS is required in production.'
    )
  }

  if (parsed.username || parsed.password) {
    throw new Error(
      'Production build rejected VITE_API_BASE_URL: embedded credentials are not allowed.'
    )
  }

  if (parsed.search || parsed.hash) {
    throw new Error(
      'Production build rejected VITE_API_BASE_URL: query strings and fragments are not allowed.'
    )
  }

  if (!parsed.hostname || parsed.hostname.includes('*') || isLocalOrLoopbackHostname(parsed.hostname)) {
    throw new Error(
      'Production build rejected VITE_API_BASE_URL: host must be a valid non-local domain.'
    )
  }

  return parsed.toString().replace(/\/+$/, '')
}

function validateProdApiUrlPlugin() {
  return {
    name: 'attendease-validate-prod-api-url',
    config(_config, { command, mode }) {
      if (command === 'build' && mode === 'production') {
        // Load only VITE_-prefixed variables so server-only secrets are never read here.
        const env = loadEnv(mode, process.cwd(), 'VITE_')
        validateProductionApiBaseUrl(env.VITE_API_BASE_URL)
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), validateProdApiUrlPlugin()],
})
