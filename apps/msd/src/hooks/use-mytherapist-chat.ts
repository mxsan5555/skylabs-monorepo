import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChatRequestError,
  deleteSession,
  getMessages,
  sendMessage,
  startSession,
  type ChatErrorCode,
} from '../api/mytherapist';
import content from '../content.json';

const copy = content.myTherapist;
const STORAGE_KEY = 'msd_mytherapist_chat';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  isError?: boolean;
  /** The user text to resend when this error bubble's Retry is pressed. */
  retryText?: string;
}

interface StoredSession {
  userId: string;
  sessionId: string;
}

// localStorage can throw (private window, blocked site data): the chat then just forgets on reload.
function readStored(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<StoredSession>) : null;
    return parsed?.userId && parsed.sessionId ? (parsed as StoredSession) : null;
  } catch {
    return null;
  }
}

function writeStored(value: StoredSession | null): void {
  try {
    if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: the conversation still works for this page view.
  }
}

function errorText(code: ChatErrorCode | undefined): string {
  switch (code) {
    case 'OFFLINE':
      return copy.errors.offline;
    case 'TIMEOUT':
      return copy.errors.timeout;
    case 'RATE_LIMIT':
      return copy.errors.rateLimit;
    case 'SERVER':
      return copy.errors.server;
    default:
      return copy.errors.generic;
  }
}

/**
 * State for the MyTherapist chat: messages, typing, and one saved session per user.
 * `ready` is false while auth is still resolving; nothing is deleted or restored until it is true,
 * so a page reload never wipes the saved session. A saved session that belongs to another user, or
 * to nobody (signed out), is deleted on the service and forgotten.
 */
export function useMyTherapistChat({ userId, ready }: { userId: string | null; ready: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const sessionIdRef = useRef<string | null>(null);
  const userIdRef = useRef<string | null>(userId);
  const abortRef = useRef<AbortController | null>(null);
  const restoredRef = useRef(false);
  const counterRef = useRef(0);

  userIdRef.current = userId;
  const nextId = (prefix: string) => `${prefix}_${++counterRef.current}`;

  useEffect(() => {
    if (!ready) return;
    const stored = readStored();
    if (stored && stored.userId !== userId) {
      deleteSession(stored.sessionId).catch(() => undefined);
      writeStored(null);
    }
    sessionIdRef.current = stored && stored.userId === userId ? stored.sessionId : null;
    restoredRef.current = false;
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setIsTyping(false);
  }, [ready, userId]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  /** Load the saved conversation once (call when the window first opens). */
  const loadHistory = useCallback(async () => {
    const sessionId = sessionIdRef.current;
    if (!sessionId || restoredRef.current) return;
    restoredRef.current = true;
    try {
      const history = await getMessages(sessionId);
      if (sessionIdRef.current !== sessionId) return;
      if (history.length === 0) {
        sessionIdRef.current = null;
        writeStored(null);
        return;
      }
      setMessages(
        history.map((m) => ({
          id: nextId(m.role === 'user' ? 'user' : 'bot'),
          sender: m.role === 'user' ? 'user' : 'bot',
          text: m.content,
        })),
      );
    } catch {
      restoredRef.current = false; // try again the next time the window opens
    }
  }, []);

  const send = useCallback(async (raw: string, isRetry = false) => {
    const text = raw.trim();
    if (!text || abortRef.current) return;

    setMessages((prev) =>
      isRetry
        ? prev.filter((m) => !(m.isError && m.retryText === text))
        : [...prev, { id: nextId('user'), sender: 'user', text }],
    );
    setIsTyping(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let sessionId = sessionIdRef.current;
      if (!sessionId) {
        sessionId = await startSession(controller.signal);
        sessionIdRef.current = sessionId;
        if (userIdRef.current) writeStored({ userId: userIdRef.current, sessionId });
      }
      const reply = await sendMessage(sessionId, text, controller.signal);
      if (controller.signal.aborted) return;
      setMessages((prev) => [...prev, { id: nextId('bot'), sender: 'bot', text: reply || copy.emptyReply }]);
    } catch (err) {
      if (controller.signal.aborted) return;
      const code = err instanceof ChatRequestError ? err.code : undefined;
      setMessages((prev) => [
        ...prev,
        { id: nextId('err'), sender: 'bot', text: errorText(code), isError: true, retryText: text },
      ]);
    } finally {
      // A reset or user change already cleared the controller and the typing flag.
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsTyping(false);
      }
    }
  }, []);

  /** New chat: stop any pending reply, delete the session on the service and start empty. */
  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    const sessionId = sessionIdRef.current;
    sessionIdRef.current = null;
    writeStored(null);
    restoredRef.current = true;
    setMessages([]);
    setIsTyping(false);
    if (sessionId) deleteSession(sessionId).catch(() => undefined);
  }, []);

  return { messages, isTyping, send, reset, loadHistory };
}
