/**
 * Google Identity Services token client wrapper.
 * Scope is drive.appdata only; the access token lives in memory.
 */

const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const GIS_SRC = "https://accounts.google.com/gsi/client";
const EXPIRY_MARGIN_MS = 60_000;

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
}

interface TokenClient {
  requestAccessToken: (options?: { prompt?: string }) => void;
  callback: (response: TokenResponse) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
          }) => TokenClient;
        };
      };
    };
  }
}

let gisLoaded: Promise<void> | null = null;
let tokenClient: TokenClient | null = null;
let tokenClientId: string | null = null;
let accessToken: string | null = null;
let tokenExpiresAt = 0;

function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisLoaded) {
    gisLoaded = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = GIS_SRC;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gisLoaded = null;
        reject(new Error("Could not load Google sign-in (offline?)"));
      };
      document.head.appendChild(script);
    });
  }
  return gisLoaded;
}

async function getTokenClient(clientId: string): Promise<TokenClient> {
  await loadGis();
  if (!tokenClient || tokenClientId !== clientId) {
    tokenClient = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: () => undefined, // replaced per-request
    });
    tokenClientId = clientId;
  }
  return tokenClient;
}

/**
 * Get an access token. `interactive: true` may open the Google consent popup;
 * silent mode rejects when Google needs user interaction.
 */
export async function requestToken(
  clientId: string,
  interactive: boolean,
): Promise<string> {
  if (accessToken && Date.now() < tokenExpiresAt - EXPIRY_MARGIN_MS) {
    return accessToken;
  }
  const client = await getTokenClient(clientId);
  return new Promise<string>((resolve, reject) => {
    client.callback = (response) => {
      if (response.error || !response.access_token) {
        reject(new Error(response.error ?? "No access token returned"));
        return;
      }
      accessToken = response.access_token;
      tokenExpiresAt = Date.now() + (response.expires_in ?? 3600) * 1000;
      resolve(accessToken);
    };
    try {
      client.requestAccessToken({ prompt: interactive ? "consent" : "" });
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

export function hasValidToken(): boolean {
  return accessToken !== null && Date.now() < tokenExpiresAt - EXPIRY_MARGIN_MS;
}

export function clearToken(): void {
  accessToken = null;
  tokenExpiresAt = 0;
  tokenClient = null;
  tokenClientId = null;
}
