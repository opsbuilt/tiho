// First guess for country lists: the browser's region, then the page language's own country.
import { getLocale, languages } from './i18n.js';

export function guessCountry(codes) {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const region = tag.split('-')[1]?.toUpperCase();
    if (region && codes.includes(region)) return region;
  }
  const own = languages.find((lang) => lang.code === getLocale())?.country;
  return codes.includes(own) ? own : null;
}
