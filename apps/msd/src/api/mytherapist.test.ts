import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatRequestError, deleteSession, getMessages, sendMessage, startSession } from './mytherapist';

const BASE = 'https://smebuzz.com/chatbots/api/myspadeal';
const fetchMock = vi.fn();

function reply(body: unknown, status = 200) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('mytherapist api', () => {
  it('startSession posts to /session and returns the id', async () => {
    fetchMock.mockReturnValueOnce(reply({ session_id: 's-1' }));
    await expect(startSession()).resolves.toBe('s-1');
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/session`);
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
  });

  it('sendMessage posts session_id and message and returns the trimmed reply', async () => {
    fetchMock.mockReturnValueOnce(reply({ session_id: 's-1', reply: ' Hello ' }));
    await expect(sendMessage('s-1', 'Hi')).resolves.toBe('Hello');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE}/chat`);
    expect(JSON.parse(init.body)).toEqual({ session_id: 's-1', message: 'Hi' });
  });

  it('never sends msd credentials', async () => {
    fetchMock.mockReturnValueOnce(reply({ session_id: 's-1' }));
    await startSession();
    const init = fetchMock.mock.calls[0][1];
    expect(init.credentials).toBe('omit');
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('getMessages reads /chat/{id} and defaults to an empty list', async () => {
    fetchMock.mockReturnValueOnce(reply({ session_id: 's-1', messages: [{ role: 'user', content: 'Hi' }] }));
    await expect(getMessages('s-1')).resolves.toEqual([{ role: 'user', content: 'Hi' }]);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/chat/s-1`);
    fetchMock.mockReturnValueOnce(reply({ session_id: 's-1' }));
    await expect(getMessages('s-1')).resolves.toEqual([]);
  });

  it('deleteSession calls DELETE /chat/{id}', async () => {
    fetchMock.mockReturnValueOnce(reply({ session_id: 's-1', deleted: true }));
    await deleteSession('s-1');
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/chat/s-1`);
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
  });

  it.each([
    [429, 'RATE_LIMIT'],
    [503, 'SERVER'],
    [400, 'HTTP'],
  ])('maps HTTP %i to %s', async (status, code) => {
    fetchMock.mockReturnValueOnce(reply({}, status));
    await expect(startSession()).rejects.toMatchObject({ code });
  });

  it('maps a failed fetch to NETWORK', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('failed'));
    await expect(startSession()).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('maps offline to OFFLINE without calling fetch', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValueOnce(false);
    await expect(startSession()).rejects.toBeInstanceOf(ChatRequestError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a request over 30 s to TIMEOUT', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementationOnce(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    const result = startSession();
    const assertion = expect(result).rejects.toMatchObject({ code: 'TIMEOUT' });
    await vi.advanceTimersByTimeAsync(30_001);
    await assertion;
  });

  it('maps a caller abort to ABORTED', async () => {
    const controller = new AbortController();
    fetchMock.mockImplementationOnce(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    const result = startSession(controller.signal);
    controller.abort();
    await expect(result).rejects.toMatchObject({ code: 'ABORTED' });
  });
});
