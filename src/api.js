// Client de l'API (fonction Netlify). Les cookies de session sont HttpOnly :
// le navigateur les envoie seul, le code JavaScript n'y a jamais accès.

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Connexion impossible. Vérifie ton réseau.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data.error || 'Erreur inattendue.');
  return data;
}

export const schoolAdminLink = (token) => `${window.location.origin}/ecole/${token}`;
