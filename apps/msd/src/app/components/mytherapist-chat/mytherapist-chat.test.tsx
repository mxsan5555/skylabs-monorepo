import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import content from '../../../content.json';
import { ChatRequestError } from '../../../api/mytherapist';
import { MyTherapistChat } from './mytherapist-chat';

const copy = content.myTherapist;

const auth = { loading: false, isAuthenticated: true, bootstrap: { user: { id: 'u1' } } as unknown };
vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => auth }));

let hydrated = true;
vi.mock('../../../hooks/use-hydrated', () => ({ useHydrated: () => hydrated }));

const startSession = vi.fn();
const sendMessage = vi.fn();
const getMessages = vi.fn();
const deleteSession = vi.fn();
vi.mock('../../../api/mytherapist', async (importActual) => ({
  ...(await importActual<typeof import('../../../api/mytherapist')>()),
  startSession: (...a: unknown[]) => startSession(...a),
  sendMessage: (...a: unknown[]) => sendMessage(...a),
  getMessages: (...a: unknown[]) => getMessages(...a),
  deleteSession: (...a: unknown[]) => deleteSession(...a),
}));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  hydrated = true;
  auth.loading = false;
  auth.isAuthenticated = true;
  startSession.mockResolvedValue('s-1');
  sendMessage.mockResolvedValue('We accept cards and UPI.');
  getMessages.mockResolvedValue([]);
  deleteSession.mockResolvedValue(undefined);
});

const launcher = () => screen.getByLabelText(copy.open);
const openChat = () => fireEvent.click(launcher());
const field = () => document.querySelector('sky-action-field') as HTMLElement & { value: string };
const submit = (value: string) => fireEvent(field(), new CustomEvent('sky-submit', { detail: { value }, bubbles: true, composed: true }));
// The chip's label is a property of the registered element, not an attribute.
const chip = (label: string) =>
  (Array.from(document.querySelectorAll('md-suggestion-chip')) as (HTMLElement & { label: string })[]).find((el) => el.label === label) as HTMLElement;

describe('MyTherapistChat', () => {
  it.each([
    ['signed out', () => (auth.isAuthenticated = false)],
    ['auth loading', () => (auth.loading = true)],
    ['before hydration', () => (hydrated = false)],
  ])('renders nothing %s', (_name, arrange) => {
    arrange();
    const { container } = render(<MyTherapistChat />);
    expect(container).toBeEmptyDOMElement();
  });

  it('is built from shared-ui parts: a fab, a sky-card window, the action field and chips', () => {
    render(<MyTherapistChat />);
    expect(document.querySelector('md-fab')).toBeTruthy();
    openChat();
    const window_ = screen.getByRole('dialog', { name: copy.name });
    expect(window_.tagName.toLowerCase()).toBe('sky-card');
    const input = field();
    expect(input.getAttribute('label')).toBe(copy.inputLabel);
    expect(input.getAttribute('action-label')).toBe(copy.send);
    expect(input.getAttribute('action-icon')).toBe('send');
    expect(input.getAttribute('maxlength')).toBe('1000');
    expect(copy.quickQuestions.every((q) => chip(q))).toBe(true);
    expect(window_.querySelector('button, input, textarea')).toBeNull();
  });

  it('opens the window with the greeting and moves focus to the message box', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    render(<MyTherapistChat />);
    openChat();
    expect(screen.getByText(copy.greeting)).toBeInTheDocument();
    expect(focus.mock.instances.some((el) => (el as HTMLElement).tagName.toLowerCase() === 'sky-action-field')).toBe(true);
    focus.mockRestore();
  });

  it('Escape closes the window and returns focus to the launcher', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    render(<MyTherapistChat />);
    openChat();
    focus.mockClear();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(focus.mock.instances.some((el) => (el as HTMLElement).tagName.toLowerCase() === 'md-fab')).toBe(true);
    focus.mockRestore();
  });

  it('sends the submitted text, clears the box and shows the reply', async () => {
    render(<MyTherapistChat />);
    openChat();
    field().value = 'Payments?';
    submit('Payments?');
    expect(await screen.findByText('We accept cards and UPI.')).toBeInTheDocument();
    expect(screen.getByText('Payments?')).toBeInTheDocument();
    expect(sendMessage).toHaveBeenCalledWith('s-1', 'Payments?', expect.anything());
    expect(field().value).toBe('');
  });

  it('ignores an empty submit', () => {
    render(<MyTherapistChat />);
    openChat();
    submit('');
    expect(startSession).not.toHaveBeenCalled();
  });

  it('shows a progress indicator while waiting for the reply', async () => {
    let resolveReply: (v: string) => void = vi.fn();
    sendMessage.mockReturnValueOnce(new Promise<string>((r) => (resolveReply = r)));
    render(<MyTherapistChat />);
    openChat();
    submit('Hi');
    const status = await screen.findByRole('status');
    expect(status.querySelector('md-circular-progress')).toBeTruthy();
    expect(status.textContent).toContain(copy.typing);
    resolveReply('Hello');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });

  it('a quick question sends and the chips go away', async () => {
    render(<MyTherapistChat />);
    openChat();
    fireEvent.click(chip(copy.quickQuestions[0]));
    await screen.findByText('We accept cards and UPI.');
    expect(chip(copy.quickQuestions[0])).toBeFalsy();
  });

  it('shows an error with Retry, and Retry sends again', async () => {
    sendMessage.mockRejectedValueOnce(new ChatRequestError('SERVER', 503));
    render(<MyTherapistChat />);
    openChat();
    fireEvent.click(chip(copy.quickQuestions[0]));
    expect(await screen.findByText(copy.errors.server)).toBeInTheDocument();
    fireEvent.click(screen.getByText(copy.retry));
    expect(await screen.findByText('We accept cards and UPI.')).toBeInTheDocument();
    expect(screen.queryByText(copy.errors.server)).toBeNull();
    expect(screen.getAllByText(copy.quickQuestions[0])).toHaveLength(1);
  });

  it('New chat appears once there are messages and clears them', async () => {
    render(<MyTherapistChat />);
    openChat();
    expect(screen.queryByText(copy.newChat)).toBeNull();
    fireEvent.click(chip(copy.quickQuestions[0]));
    await screen.findByText('We accept cards and UPI.');
    fireEvent.click(screen.getByText(copy.newChat));
    await waitFor(() => expect(screen.queryByText('We accept cards and UPI.')).toBeNull());
    expect(deleteSession).toHaveBeenCalledWith('s-1');
    expect(chip(copy.quickQuestions[0])).toBeTruthy();
  });
});
