import { useEffect, useId, useRef, useState } from 'react';
import { FilledTonalButton, Icon } from '@skylabs-monorepo/shared-ui/react';
import { useVisitorLocation, type LocationPlace } from '../../../location/location-context';
import { getAutocomplete, getPlaceDetails, type GeoPrediction } from '../../../api/geo';
import content from '../../../content.json';
import './location-search.css';

const t = content.header.city;
const DEBOUNCE_MS = 300;
const MIN_QUERY = 3;

function newSessionToken(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

/**
 * The one location control (PLANNING §4 Location, D40, ST-56; replaces `CityPicker` and the
 * "nearest partner city" model everywhere): the current place ("{label}, {city}", or a prompt
 * when none is set), a Google Places Autocomplete field (India-biased toward the current point
 * once known, starting at 3 characters, 300ms after typing stops) and "Use my current location".
 * Shared by the header "Set location" dialog and the sidebar "Your location" section (both via
 * `CityPickerDialog`). Combobox keyboard path: arrows move through suggestions, Enter picks,
 * Escape closes the list — mirrors `SiteHeader`'s own search-field combobox wiring.
 */
export function LocationSearch({ onDone, autoFocus = false }: { onDone: () => void; autoFocus?: boolean }) {
  const { status, label, city, state, coords, setLocation, requestBrowser } = useVisitorLocation();
  const fieldRef = useRef<HTMLElement & { value: string; focus: () => void }>(null);
  const [listbox, setListbox] = useState<HTMLUListElement | null>(null);
  const listboxId = useId();
  const errorId = useId();
  const [query, setQuery] = useState('');
  const [predictions, setPredictions] = useState<GeoPrediction[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [problem, setProblem] = useState<'failed' | null>(null);
  const [busy, setBusy] = useState(false);
  const sessionToken = useRef(newSessionToken());

  const currentPlace = label ?? city ?? state;
  const activeOption = activeIndex >= 0 ? document.getElementById(`${listboxId}-${activeIndex}`) : null;

  useEffect(() => {
    if (!autoFocus) return;
    const el = fieldRef.current as (HTMLElement & { updateComplete?: Promise<unknown> }) | null;
    void el?.updateComplete?.then(() => el.focus());
  }, [autoFocus]);

  // Debounced autocomplete; biases toward the current point once coordinates are known, never
  // restricts to it (PLANNING §4: "biased towards the current point ... then localities, cities
  // and states").
  useEffect(() => {
    const q = query.trim();
    if (q.length < MIN_QUERY) {
      setPredictions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      void getAutocomplete({ query: q, sessionToken: sessionToken.current, latitude: coords?.latitude, longitude: coords?.longitude })
        .then(({ data }) => {
          if (cancelled) return;
          setPredictions(data);
          setActiveIndex(-1);
        })
        .catch(() => {
          if (!cancelled) setPredictions([]);
        });
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, coords?.latitude, coords?.longitude]);

  const pick = async (prediction: GeoPrediction) => {
    setBusy(true);
    setProblem(null);
    try {
      const { data } = await getPlaceDetails(prediction.placeId, sessionToken.current);
      const place: LocationPlace = { label: data.label, latitude: data.latitude, longitude: data.longitude, city: data.city, state: data.state };
      setLocation(place);
      sessionToken.current = newSessionToken();
      if (fieldRef.current) fieldRef.current.value = '';
      setQuery('');
      setPredictions([]);
      onDone();
    } catch {
      setProblem('failed');
    } finally {
      setBusy(false);
    }
  };

  const locate = async () => {
    setProblem(null);
    const result = await requestBrowser();
    if (result === 'located') onDone();
    else if (result === 'failed') setProblem('failed');
  };

  useEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    const onInput = () => setQuery((el as unknown as { value: string }).value);
    const onKeyDown = (e: KeyboardEvent) => {
      if (predictions.length === 0) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        setActiveIndex((i) => (i === -1 ? (delta === 1 ? 0 : predictions.length - 1) : (i + delta + predictions.length) % predictions.length));
      } else if (e.key === 'Enter') {
        if (activeIndex >= 0 && predictions[activeIndex]) {
          e.preventDefault();
          void pick(predictions[activeIndex]);
        }
      } else if (e.key === 'Escape') {
        setPredictions([]);
      }
    };
    el.addEventListener('input', onInput);
    el.addEventListener('keydown', onKeyDown as EventListener);
    return () => {
      el.removeEventListener('input', onInput);
      el.removeEventListener('keydown', onKeyDown as EventListener);
    };
    // Re-attached every render (cheap) so the keydown closure always sees the latest
    // `predictions`/`activeIndex` without a stale closure — same pattern as SiteHeader's field.
  });

  return (
    <div className="location-search">
      <p className="location-search__current body-medium">{currentPlace ?? t.noneSet}</p>
      <sky-action-field
        ref={fieldRef}
        variant="outlined"
        dense
        clearable
        clear-label={content.header.searchClear}
        icon="search"
        type="search"
        enterkeyhint="search"
        autocomplete="off"
        combobox
        expanded={predictions.length > 0}
        controlsElement={predictions.length > 0 ? listbox : null}
        activeOption={activeOption}
        label={t.searchLabel}
        placeholder={t.searchPlaceholder}
        aria-describedby={problem ? errorId : undefined}
      />
      {predictions.length > 0 && (
        <ul ref={setListbox} id={listboxId} className="location-search__list" role="listbox" aria-label={t.resultsLabel}>
          {predictions.map((p, i) => (
            <li key={p.placeId} id={`${listboxId}-${i}`} role="option" aria-selected={i === activeIndex}>
              <button type="button" className="location-search__option" onMouseEnter={() => setActiveIndex(i)} onClick={() => void pick(p)}>
                <span className="body-large">{p.primary}</span>
                {p.secondary && <span className="location-search__secondary body-small">{p.secondary}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <FilledTonalButton className="location-search__locate" disabled={status === 'locating' || busy} onClick={() => void locate()}>
        <Icon slot="icon" aria-hidden="true">
          my_location
        </Icon>
        {status === 'locating' ? t.locating : t.useCurrent}
      </FilledTonalButton>
      {problem && (
        <div id={errorId} className="location-search__error" role="alert">
          <Icon aria-hidden="true">error</Icon>
          <p className="body-medium">
            <strong>{t.locateFailedTitle}</strong> {t.locateFailedText}
          </p>
        </div>
      )}
    </div>
  );
}

export default LocationSearch;
