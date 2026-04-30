const localAssetHostnames = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '[::1]',
]);

type TenantLogoFields = {
  tenantLogoUrl?: string | null;
  logoUrl?: string | null;
  companyLogoUrl?: string | null;
};

const getApiBaseUrl = () => {
  const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

  if (configuredBaseUrl) {
    return configuredBaseUrl;
  }

  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
};

const alignAssetUrlWithApiHost = (url: URL) => {
  const apiBaseUrl = new URL(getApiBaseUrl());
  const hostname = url.hostname.toLowerCase();

  if (localAssetHostnames.has(hostname)) {
    url.protocol = apiBaseUrl.protocol;
    url.host = apiBaseUrl.host;
    return;
  }

  if (url.hostname === apiBaseUrl.hostname && url.protocol !== apiBaseUrl.protocol) {
    url.protocol = apiBaseUrl.protocol;
  }
};

export const normalizeAssetUrl = (value?: string | null) => {
  const rawUrl = value?.trim();

  if (!rawUrl) {
    return null;
  }

  if (/^(data:|blob:)/i.test(rawUrl)) {
    return rawUrl;
  }

  try {
    const url = new URL(rawUrl, getApiBaseUrl());
    alignAssetUrlWithApiHost(url);
    return url.toString();
  } catch {
    return null;
  }
};

export const getTenantLogoUrl = (tenant?: TenantLogoFields | null) =>
  normalizeAssetUrl(
    tenant?.tenantLogoUrl ?? tenant?.logoUrl ?? tenant?.companyLogoUrl ?? null,
  );
