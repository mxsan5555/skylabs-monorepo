import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MessageText, parseSafeUrl } from './message-text';

describe('MessageText', () => {
  it('turns https and http urls into safe links', () => {
    render(<MessageText text="See https://myspadeal.in/deals and http://example.com now" />);
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('href', 'https://myspadeal.in/deals');
    expect(links[0]).toHaveAttribute('target', '_blank');
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer nofollow');
  });

  it('keeps trailing punctuation outside the link', () => {
    render(<MessageText text="Visit https://myspadeal.in/deals." />);
    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://myspadeal.in/deals');
    expect(document.body.textContent).toContain('/deals (opens in a new tab).');
  });

  it('never links javascript: or data: schemes', () => {
    const scheme = 'javascript' + ':alert(1)';
    expect(parseSafeUrl(scheme)).toBeNull();
    expect(parseSafeUrl('data:text/html,hi')).toBeNull();
    render(<MessageText text={`click ${scheme} or data:text/html,x`} />);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('rejects a host without a dot', () => {
    expect(parseSafeUrl('https://intranet')).toBeNull();
  });

  it('turns emails into mailto links', () => {
    render(<MessageText text="Write to support@myspadeal.in." />);
    expect(screen.getByRole('link', { name: 'support@myspadeal.in' })).toHaveAttribute(
      'href',
      'mailto:support@myspadeal.in',
    );
  });

  it('renders **bold** as strong text', () => {
    render(<MessageText text="This is **important** news" />);
    expect(screen.getByText('important').tagName).toBe('STRONG');
  });

  it('does not inject HTML', () => {
    const { container } = render(<MessageText text={'<img src=x onerror=alert(1)> <b>hi</b>'} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });
});
