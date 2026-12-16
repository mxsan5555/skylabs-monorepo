import type { ReactNode } from 'react';
import content from '../../../content.json';

const copy = content.myTherapist;

/** Strip wrapping punctuation from a token, keeping a ")" that closes a "(" inside the URL. */
function trimPunctuation(raw: string): { leading: string; core: string; trailing: string } {
  let leading = '';
  let trailing = '';
  let core = raw;
  while (core.length > 0 && /[([{"'<]/.test(core[0])) {
    leading += core[0];
    core = core.slice(1);
  }
  while (core.length > 0) {
    const last = core.slice(-1);
    if (/[.,;:!?"'>\]]/.test(last)) {
      trailing = last + trailing;
      core = core.slice(0, -1);
    } else if (last === ')' && (core.match(/\)/g) ?? []).length > (core.match(/\(/g) ?? []).length) {
      trailing = last + trailing;
      core = core.slice(0, -1);
    } else {
      break;
    }
  }
  return { leading, core, trailing };
}

/** Only `http:` and `https:` links with a real host are linked; everything else stays text. */
export function parseSafeUrl(raw: string): { leading: string; url: string; href: string; trailing: string } | null {
  const { leading, core, trailing } = trimPunctuation(raw);
  try {
    const parsed = new URL(core);
    const okProtocol = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    const okHost = parsed.hostname.includes('.') || parsed.hostname === 'localhost';
    return okProtocol && okHost ? { leading, url: core, href: parsed.href, trailing } : null;
  } catch {
    return null;
  }
}

const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function parseSafeEmail(raw: string): { leading: string; email: string; trailing: string } | null {
  const { leading, core, trailing } = trimPunctuation(raw);
  return EMAIL.test(core) && !core.includes('..') ? { leading, email: core, trailing } : null;
}

function withBold(text: string): ReactNode {
  if (!text.includes('**')) return text;
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      part
    ),
  );
}

const TOKEN = /(https?:\/\/[^\s<>"'{}|\\^`]+|[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

/**
 * Renders chat text as React nodes (never HTML): safe links, mailto links and **bold**.
 * The service's reply is untrusted, so anything that is not a plain http(s) link or email is text.
 */
export function MessageText({ text }: { text: string }) {
  return (
    <>
      {text.split(TOKEN).map((part, i) => {
        if (!part) return null;
        if (/^https?:\/\//i.test(part)) {
          const link = parseSafeUrl(part);
          if (!link) return <span key={i}>{part}</span>;
          return (
            <span key={i}>
              {link.leading}
              <a href={link.href} target="_blank" rel="noopener noreferrer nofollow" className="mt-chat__link">
                {link.url}
                <span className="mt-chat__sr"> {copy.opensInNewTab}</span>
              </a>
              {link.trailing}
            </span>
          );
        }
        if (part.includes('@')) {
          const mail = parseSafeEmail(part);
          if (mail) {
            return (
              <span key={i}>
                {mail.leading}
                <a href={`mailto:${mail.email}`} className="mt-chat__link">
                  {mail.email}
                </a>
                {mail.trailing}
              </span>
            );
          }
        }
        return <span key={i}>{withBold(part)}</span>;
      })}
    </>
  );
}
