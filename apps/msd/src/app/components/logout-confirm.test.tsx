import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { useLogoutConfirm } from './logout-confirm';
import content from '../../content.json';

const t = content.logoutConfirm;

function Harness({ onConfirm }: { onConfirm: () => void }) {
  const { requestLogout, LogoutDialog } = useLogoutConfirm(onConfirm);
  return (
    <>
      <button type="button" onClick={requestLogout}>
        logout
      </button>
      {LogoutDialog}
    </>
  );
}

const dialogButton = (label: string) =>
  Array.from(document.querySelectorAll('[slot="actions"] *')).find((el) => el.textContent === label) as HTMLElement;

describe('useLogoutConfirm', () => {
  it('asks first and does not sign out until Yes', async () => {
    const onConfirm = vi.fn();
    const { getByText } = render(<Harness onConfirm={onConfirm} />);
    await act(async () => fireEvent.click(getByText('logout')));
    expect(onConfirm).not.toHaveBeenCalled();
    await act(async () => fireEvent.click(dialogButton(t.yes)));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('No closes without signing out', async () => {
    const onConfirm = vi.fn();
    const { getByText } = render(<Harness onConfirm={onConfirm} />);
    await act(async () => fireEvent.click(getByText('logout')));
    await act(async () => fireEvent.click(dialogButton(t.no)));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('signs out once even when Logout is clicked repeatedly', async () => {
    const onConfirm = vi.fn();
    const { getByText } = render(<Harness onConfirm={onConfirm} />);
    await act(async () => {
      fireEvent.click(getByText('logout'));
      fireEvent.click(getByText('logout'));
    });
    await act(async () => fireEvent.click(dialogButton(t.yes)));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
