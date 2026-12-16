/** A failed API call. `fieldErrors` holds the backend's 422 messages, by field. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** Why a call failed, for an error message: the backend's reason, or that it couldn't be reached. */
export function failureReason(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "The app couldn't reach its server. Check it's still running, then try again.";
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: init.method ?? 'GET',
    headers: init.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) {
    let payload: { errors?: Record<string, string>; detail?: unknown } = {};
    try {
      payload = await response.json();
    } catch {
      // not JSON: keep the default message
    }
    const detail = typeof payload.detail === 'string' ? payload.detail : undefined;
    const message =
      detail ??
      (payload.errors ? 'Some fields need attention.' : `Something went wrong (${response.status}). Please try again.`);
    throw new ApiError(message, response.status, payload.errors ?? {});
  }
  return (await response.json()) as T;
}
