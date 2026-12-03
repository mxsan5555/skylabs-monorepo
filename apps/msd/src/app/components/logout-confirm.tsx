import { useRef } from 'react';
import content from '../../content.json';
import { useConfirmDialog } from './confirm-dialog';

const t = content.logoutConfirm;

/**
 * Asks "Are you sure you want to logout?" in the shared confirm dialog before running the
 * existing sign-out. Render `LogoutDialog` once in the component and call `requestLogout` from the
 * Logout control. Yes runs `onConfirm`; No, Escape or the scrim close the dialog and change nothing.
 * Extra clicks while the dialog is open are ignored, so sign-out never runs twice.
 */
export function useLogoutConfirm(onConfirm: () => void) {
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const busy = useRef(false);

  const requestLogout = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const confirmed = await confirm({ title: t.title, message: t.message, confirmLabel: t.yes, cancelLabel: t.no });
      if (confirmed) onConfirm();
    } finally {
      busy.current = false;
    }
  };

  return { requestLogout, LogoutDialog: ConfirmDialog };
}
