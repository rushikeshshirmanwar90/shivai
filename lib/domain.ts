// Production domain (when backend is deployed)
export const domain = "https://xsite.tech/";

// Local development - Use this when testing locally
// NOTE: must end with "/" — callers append paths like `api/...` directly
// export const domain = "http://10.132.22.174:8080";

// For axios baseURL (no trailing slash)
export const API_BASE_URL = domain.endsWith('/') ? domain.slice(0, -1) : domain;