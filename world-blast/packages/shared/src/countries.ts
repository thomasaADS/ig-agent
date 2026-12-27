import { RAW } from './countries.data';

export interface Country {
  code: string;
  name: string;
  continent: string;
  capital: string;
  primary: string;
  secondary: string;
}
export const COUNTRIES: Country[] = RAW.map(([code, name, continent, capital, primary, secondary]) => ({
  code, name, continent, capital, primary, secondary,
})).sort((a, b) => (a.name < b.name ? -1 : 1));
export const COUNTRY: Record<string, Country> = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));
export const FEATURED = 'il us gb br ar fr de es it pt jp cn in ca mx au nl gr tr th kr pl ua ch se no dk be hr rs co cl za nz'.split(' ');
export const country = (code: string): Country => COUNTRY[code] ?? COUNTRY.il;

export const TEAM_COLORS = ['#f04444', '#248bff', '#78a93d', '#ffd43b', '#c65bff', '#ff7626', '#21c7b7', '#ff6fae'];
export const TEAM_NAMES = ['Red', 'Blue', 'Green', 'Gold', 'Violet', 'Orange', 'Teal', 'Pink'];
