/**
 * MyTherapist chat service (`/api/myspadeal/*`). It is an external service, not msd-api, so it
 * does not use `rbac/client.ts`: no msd token, no cookies, no `{ data, error }` envelope.
 * See `docs/msd/MYTHERAPIST_CHAT.md`.
 */

const DEFAULT_CHAT_URL = 'https://smebuzz.com/chatbots';
const REQUEST_TIMEOUT_MS = 30_000;

function baseUrl(): string {
  const root = (import.meta.env.VITE_CHAT_API_URL || DEFAULT_CHAT_URL).replace(/\/+$/, '');
  return `${root}/api/myspadeal`;
}

export type ChatErrorCode = 'OFFLINE' | 'TIMEOUT' | 'RATE_LIMIT' | 'SERVER' | 'HTTP' | 'NETWORK' | 'ABORTED';

export class ChatRequestError extends Error {
  code: ChatErrorCode;
  status?: number;

  constructor(code: ChatErrorCode, status?: number) {
    super(code);
    this.name = 'ChatRequestError';
    this.code = code;
    this.status = status;
  }
}

export interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

async function chatFetch<T>(path: string, init: RequestInit = {}, signal?: AbortSignal): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ChatRequestError('OFFLINE');
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  const onCallerAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', onCallerAbort);

  try {
    const response = await fetch(`${baseUrl()}${path}`, {
      ...init,
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 429) throw new ChatRequestError('RATE_LIMIT', 429);
      if (response.status >= 500) throw new ChatRequestError('SERVER', response.status);
      throw new ChatRequestError('HTTP', response.status);
    }
    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ChatRequestError) throw err;
    if (timedOut) throw new ChatRequestError('TIMEOUT');
    if (controller.signal.aborted) throw new ChatRequestError('ABORTED');
    throw new ChatRequestError('NETWORK');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onCallerAbort);
  }
}

/** `POST /session`: start a conversation and return its id. */
export async function startSession(signal?: AbortSignal): Promise<string> {
  const body = await chatFetch<{ session_id: string }>('/session', { method: 'POST' }, signal);
  return body.session_id;
}

/** `POST /chat`: send one message in a session and return the assistant's reply. */
export async function sendMessage(sessionId: string, message: string, signal?: AbortSignal): Promise<string> {
  const body = await chatFetch<{ reply?: string }>(
    '/chat',
    { method: 'POST', body: JSON.stringify({ session_id: sessionId, message }) },
    signal,
  );
  return typeof body.reply === 'string' ? body.reply.trim() : '';
}

/** `GET /chat/{session_id}`: the saved conversation (an unknown or deleted session returns `[]`). */
export async function getMessages(sessionId: string, signal?: AbortSignal): Promise<ChatHistoryMessage[]> {
  const body = await chatFetch<{ messages?: ChatHistoryMessage[] }>(
    `/chat/${encodeURIComponent(sessionId)}`,
    {},
    signal,
  );
  return Array.isArray(body.messages) ? body.messages : [];
}

/** `DELETE /chat/{session_id}`: end the session and remove its messages. */
export async function deleteSession(sessionId: string): Promise<void> {
  await chatFetch<unknown>(`/chat/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
}
