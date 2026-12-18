import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { cartItemTotal, getCart, subscribeCartUpdated } from '../api/cart';

const CartCountContext = createContext(0);

/** Holds the signed-in customer's cart item total, fetched once and refetched on every cart
 *  mutation, so the header and the mobile tab bar share one `getCart` call. Mount inside
 *  `AuthProvider`. */
export function CartCountProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, token } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      setCount(0);
      return;
    }
    let cancelled = false;
    const load = (known?: number) => {
      // A mutator that already knows the new total passes it, so there is no second GET /cart.
      if (typeof known === 'number') {
        setCount(known);
        return;
      }
      getCart(token)
        .then(({ data }) => {
          if (!cancelled) setCount(cartItemTotal(data));
        })
        .catch(() => {
          if (!cancelled) setCount(0);
        });
    };
    load();
    const unsubscribe = subscribeCartUpdated(load);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [isAuthenticated, token]);

  return createElement(CartCountContext.Provider, { value: count }, children);
}

/** Total item quantity in the signed-in customer's cart (0 outside `CartCountProvider`). */
export function useCartCount(): number {
  return useContext(CartCountContext);
}
