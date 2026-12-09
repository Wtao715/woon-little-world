import { useCallback, useEffect, useState } from 'react';
import { isLocationId, type LocationId } from '../data/locations';

export type Route = { place: LocationId | null; params: URLSearchParams };

function parse(): Route {
  // Hash format: #/booknest  or  #/skill-garden?skill=react
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  return { place: isLocationId(path) ? path : null, params: new URLSearchParams(query) };
}

/** Tiny hash router: deep links, refresh and the browser Back button all work. */
export function useHashRoute() {
  const [route, setRoute] = useState<Route>(parse);

  useEffect(() => {
    const update = () => setRoute(parse());
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    return () => {
      window.removeEventListener('hashchange', update);
      window.removeEventListener('popstate', update);
    };
  }, []);

  const navigate = useCallback((place: LocationId | null, params?: Record<string, string>) => {
    if (place) {
      const q = params ? `?${new URLSearchParams(params)}` : '';
      window.location.hash = `/${place}${q}`;
    } else {
      // Clear the hash without leaving a dangling "#".
      history.pushState(null, '', window.location.pathname + window.location.search);
      setRoute(parse());
    }
  }, []);

  return { ...route, navigate };
}
