export class RequestTimeoutError extends Error {
  constructor(message = 'REQUEST_TIMEOUT') {
    super(message);
    this.name = 'RequestTimeoutError';
  }
}

export async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new RequestTimeoutError());
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

export function isRequestTimeoutError(error: unknown): boolean {
  if (error instanceof RequestTimeoutError) {
    return true;
  }

  const maybeError = error as { message?: string } | undefined;
  return maybeError?.message === 'REQUEST_TIMEOUT';
}
