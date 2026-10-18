export class ApiError extends Error {
  constructor(message: string, public status = 0, public code = "NETWORK_ERROR") { super(message); this.name = "ApiError"; }
}
export const isAuthenticationError = (error: unknown) => error instanceof ApiError && error.status === 401;

export async function fetchJson(url: string, init: RequestInit, timeoutMs: number, fetcher: typeof fetch = fetch) {
  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout>;
  const expired = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => {
      reject(new ApiError("The server took too long to respond. Please try again.", 0, "TIMEOUT"));
      controller.abort();
    }, timeoutMs);
  });
  try {
    return await Promise.race([expired, (async () => {
      let response: Response;
      try { response = await fetcher(url, { ...init, signal: controller.signal }); }
      catch (error) {
        // fetch rejects with a bare TypeError ("Network request failed") when the device is offline.
        if (error instanceof ApiError || controller.signal.aborted) throw error;
        throw new ApiError("You appear to be offline. Check your internet connection and try again.", 0, "NETWORK_ERROR");
      }
      const text = await response.text();
      let body: any = null;
      try { body = JSON.parse(text); } catch { /* Error responses may be HTML. */ }
      return { response, body };
    })()]);
  } finally { clearTimeout(timeout!); }
}
