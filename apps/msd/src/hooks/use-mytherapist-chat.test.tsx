import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import content from '../content.json';
import { ChatRequestError } from '../api/mytherapist';
import { useMyTherapistChat } from './use-mytherapist-chat';

const startSession = vi.fn();
const sendMessage = vi.fn();
const getMessages = vi.fn();
const deleteSession = vi.fn();

vi.mock('../api/mytherapist', async (importActual) => ({
  ...(await importActual<typeof import('../api/mytherapist')>()),
  startSession: (...a: unknown[]) => startSession(...a),
  sendMessage: (...a: unknown[]) => sendMessage(...a),
  getMessages: (...a: unknown[]) => getMessages(...a),
  deleteSession: (...a: unknown[]) => deleteSession(...a),
}));


const KEY = 'msd_mytherapist_chat';
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? 'null');

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  startSession.mockResolvedValue('s-1');
  sendMessage.mockResolvedValue('Hello there');
  getMessages.mockResolvedValue([]);
  deleteSession.mockResolvedValue(undefined);
});

describe('useMyTherapistChat', () => {
  it('creates a session on the first send, saves it with the user id and shows the reply', async () => {
    const { result } = renderHook(() => useMyTherapistChat({ userId: 'u1', ready: true }));
    await act(() => result.current.send('Hi'));
    expect(startSession).toHaveBeenCalledTimes(1);
    expect(sendMessage).toHaveBeenCalledWith('s-1', 'Hi', expect.anything());
    expect(stored()).toEqual({ userId: 'u1', sessionId: 's-1' });
    expect(result.current.messages.map((m) => [m.sender, m.text])).toEqual([
      ['user', 'Hi'],
      ['bot', 'Hello there'],
    ]);
    expect(result.current.isTyping).toBe(false);
  });

  it('reuses the session for follow-ups', async () => {
    const { result } = renderHook(() => useMyTherapistChat({ userId: 'u1', ready: true }));
    await act(() => result.current.send('One'));
    await act(() => result.current.send('Two'));
    expect(startSession).toHaveBeenCalledTimes(1);
    expect(sendMessage).toHaveBeenLastCalledWith('s-1', 'Two', expect.anything());
  });

  it('restores the saved conversation when history loads', async () => {
    localStorage.setItem(KEY, JSON.stringify({ userId: 'u1', sessionId: 's-9' }));
    getMessages.mockResolvedValue([
      { role: 'user', content: 'Q' },
      { role: 'assistant', content: 'A' },
    ]);
    const { result } = renderHook(() => useMyTherapistChat({ userId: 'u1', ready: true }));
    await act(() => result.current.loadHistory());
    expect(getMessages).toHaveBeenCalledWith('s-9');
    expect(result.current.messages.map((m) => [m.sender, m.text])).toEqual([
      ['user', 'Q'],
      ['bot', 'A'],
    ]);
  });

  it('forgets a saved id whose history is empty', async () => {
    localStorage.setItem(KEY, JSON.stringify({ userId: 'u1', sessionId: 's-9' }));
    const { result } = renderHook(() => useMyTherapistChat({ userId: 'u1', ready: true }));
    await act(() => result.current.loadHistory());
    expect(stored()).toBeNull();
    await act(() => result.current.send('Hi'));
    expect(startSession).toHaveBeenCalledTimes(1);
  });

  it('retry replaces the error bubble and does not add a second user message', async () => {
    sendMessage.mockRejectedValueOnce(new ChatRequestError('SERVER', 503));
    const { result } = renderHook(() => useMyTherapistChat({ userId: 'u1', ready: true }));
    await act(() => result.current.send('Hi'));
    const error = result.current.messages[1];
    expect(error).toMatchObject({ isError: true, retryText: 'Hi', text: content.myTherapist.errors.server });
    await act(() => result.current.send('Hi', true));
    expect(result.current.messages.map((m) => [m.sender, m.text])).toEqual([
      ['user', 'Hi'],
      ['bot', 'Hello there'],
    ]);
  });

  it('new chat deletes the session and empties the list', async () => {
    const { result } = renderHook(() => useMyTherapistChat({ userId: 'u1', ready: true }));
    await act(() => result.current.send('Hi'));
    act(() => result.current.reset());
    expect(deleteSession).toHaveBeenCalledWith('s-1');
    expect(result.current.messages).toEqual([]);
    expect(stored()).toBeNull();
  });

  it('a pending reply is dropped when new chat is pressed', async () => {
    let resolveReply: (v: string) => void = vi.fn();
    sendMessage.mockReturnValueOnce(new Promise<string>((r) => (resolveReply = r)));
    const { result } = renderHook(() => useMyTherapistChat({ userId: 'u1', ready: true }));
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.send('Hi');
    });
    await waitFor(() => expect(sendMessage).toHaveBeenCalled());
    act(() => result.current.reset());
    await act(async () => {
      resolveReply('late');
      await pending;
    });
    expect(result.current.messages).toEqual([]);
    expect(result.current.isTyping).toBe(false);
  });

  it('deletes a session that belongs to another user or to a signed-out visitor', async () => {
    localStorage.setItem(KEY, JSON.stringify({ userId: 'u1', sessionId: 's-1' }));
    renderHook(() => useMyTherapistChat({ userId: 'u2', ready: true }));
    expect(deleteSession).toHaveBeenCalledWith('s-1');
    expect(stored()).toBeNull();

    localStorage.setItem(KEY, JSON.stringify({ userId: 'u2', sessionId: 's-2' }));
    renderHook(() => useMyTherapistChat({ userId: null, ready: true }));
    expect(deleteSession).toHaveBeenCalledWith('s-2');
  });

  it('keeps the saved session while auth is still loading', () => {
    localStorage.setItem(KEY, JSON.stringify({ userId: 'u1', sessionId: 's-1' }));
    renderHook(() => useMyTherapistChat({ userId: null, ready: false }));
    expect(deleteSession).not.toHaveBeenCalled();
    expect(stored()).toEqual({ userId: 'u1', sessionId: 's-1' });
  });

  it('aborts a send in flight on unmount', async () => {
    let signal: AbortSignal | undefined;
    sendMessage.mockImplementationOnce((_id: string, _text: string, s: AbortSignal) => {
      signal = s;
      return new Promise<string>(() => undefined);
    });
    const { result, unmount } = renderHook(() => useMyTherapistChat({ userId: 'u1', ready: true }));
    act(() => {
      void result.current.send('Hi');
    });
    await waitFor(() => expect(signal).toBeDefined());
    unmount();
    expect(signal?.aborted).toBe(true);
  });
});
