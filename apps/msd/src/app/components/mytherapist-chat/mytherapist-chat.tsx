import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import type { MdFab } from '@material/web/fab/fab.js';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { ChipSet, CircularProgress, Divider, Fab, Icon, IconButton, TextButton } from '@skylabs-monorepo/shared-ui/react';
import content from '../../../content.json';
import { useCustomEvent } from '../../../hooks/use-custom-event';
import { useHydrated } from '../../../hooks/use-hydrated';
import { useMyTherapistChat } from '../../../hooks/use-mytherapist-chat';
import { MessageText } from './message-text';
import './mytherapist-chat.css';

const copy = content.myTherapist;
const WINDOW_ID = 'mytherapist-chat-window';
const MAX_MESSAGE_LENGTH = 1000;

/**
 * MyTherapist chat: a launcher (`md-fab`) plus a chat window (`sky-card`), for signed-in users on
 * storefront pages (mounted once in `PublicLayout`). The message box is `sky-action-field` (text
 * field with its send button), quick questions are suggestion chips, and the waiting state is a
 * circular progress. Renders nothing on the server, before hydration, while auth resolves, or when
 * signed out. See `docs/msd/MYTHERAPIST_CHAT.md`.
 */
export function MyTherapistChat() {
  const hydrated = useHydrated();
  const { loading, isAuthenticated, bootstrap } = useAuth();
  const userId = isAuthenticated ? (bootstrap?.user.id ?? null) : null;
  const { messages, isTyping, send, reset, loadHistory } = useMyTherapistChat({ userId, ready: !loading });

  const [open, setOpen] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLElement & { value: string }>(null);
  const launcherRef = useRef<MdFab>(null);

  const close = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadHistory();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loadHistory, close]);

  // Focus the message box when the window opens and again once a reply has arrived.
  useEffect(() => {
    if (open && !isTyping) fieldRef.current?.focus();
  }, [open, isTyping]);

  // A bot reply scrolls to its first line; anything else (your message, typing) scrolls to the end.
  useEffect(() => {
    const log = logRef.current;
    if (!open || !log?.scrollTo) return;
    const last = messages[messages.length - 1];
    const reply = last?.sender === 'bot' ? log.querySelector<HTMLElement>(`[data-msg-id="${last.id}"]`) : null;
    log.scrollTo({ top: reply ? Math.max(0, reply.offsetTop - 8) : log.scrollHeight });
  }, [open, messages, isTyping]);

  // `sky-submit` fires with the trimmed text; the field is mounted only while the window is open.
  useCustomEvent<{ value: string }>(
    fieldRef,
    'sky-submit',
    (e) => {
      const text = e.detail.value;
      if (!text || isTyping) return;
      if (fieldRef.current) fieldRef.current.value = '';
      void send(text);
    },
    [open],
  );

  if (!hydrated || loading || !userId) return null;

  return (
    <div className="mt-chat">
      <Fab
        ref={launcherRef}
        variant="primary"
        className="mt-chat__launcher"
        aria-expanded={open}
        aria-controls={WINDOW_ID}
        aria-haspopup="dialog"
        aria-label={open ? copy.close : copy.open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <Icon slot="icon" aria-hidden="true">
          {open ? 'close' : 'support_agent'}
        </Icon>
      </Fab>

      {open && (
        <sky-card id={WINDOW_ID} variant="elevated" role="dialog" aria-modal="false" aria-label={copy.name} className="mt-chat__window">
          <header className="mt-chat__header">
            <div className="mt-chat__heading">
              <h2 className="mt-chat__title">{copy.name}</h2>
              <p className="mt-chat__subtitle">{copy.subtitle}</p>
            </div>
            {messages.length > 0 && (
              <TextButton onClick={reset}>
                <Icon slot="icon" aria-hidden="true">
                  add
                </Icon>
                {copy.newChat}
              </TextButton>
            )}
            <IconButton aria-label={copy.close} onClick={close}>
              <Icon aria-hidden="true">close</Icon>
            </IconButton>
          </header>
          <Divider />

          <div ref={logRef} className="mt-chat__log" role="log" aria-live="polite" aria-relevant="additions text">
            <div className="mt-chat__row">
              <div className="mt-chat__bubble mt-chat__bubble--bot">
                <span className="mt-chat__sr">{copy.botSaid}</span>
                {copy.greeting}
              </div>
            </div>

            {messages.map((m) => (
              <div
                key={m.id}
                data-msg-id={m.id}
                className={`mt-chat__row${m.sender === 'user' ? ' mt-chat__row--user' : ''}`}
              >
                <div
                  className={`mt-chat__bubble mt-chat__bubble--${
                    m.sender === 'user' ? 'user' : m.isError ? 'error' : 'bot'
                  }`}
                >
                  <span className="mt-chat__sr">{m.sender === 'user' ? copy.youSaid : copy.botSaid}</span>
                  <MessageText text={m.text} />
                  {m.isError && m.retryText && (
                    <TextButton disabled={isTyping} onClick={() => void send(m.retryText as string, true)}>
                      <Icon slot="icon" aria-hidden="true">
                        refresh
                      </Icon>
                      {copy.retry}
                    </TextButton>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="mt-chat__row" role="status">
                <div className="mt-chat__bubble mt-chat__bubble--bot mt-chat__typing">
                  <CircularProgress indeterminate aria-hidden="true" />
                </div>
                <span className="mt-chat__sr">{copy.typing}</span>
              </div>
            )}

            {messages.length === 0 && !isTyping && (
              <ChipSet aria-label={copy.quickLabel}>
                {copy.quickQuestions.map((q) =>
                  createElement('md-suggestion-chip', { key: q, label: q, onClick: () => void send(q) }),
                )}
              </ChipSet>
            )}
          </div>

          <Divider />
          <sky-action-field
            ref={fieldRef}
            className="mt-chat__field"
            label={copy.inputLabel}
            placeholder={copy.placeholder}
            action-label={copy.send}
            action-icon="send"
            enterkeyhint="send"
            autocomplete="off"
            maxlength={MAX_MESSAGE_LENGTH}
            disabled={isTyping}
          />
        </sky-card>
      )}
    </div>
  );
}
