import { days } from './model.ts';

export function dateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dateFromKey(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function addDays(key: string, amount: number) {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}

export function weekday(key: string) {
  return days[(dateFromKey(key).getDay() + 6) % 7];
}

export function startOfWeek(key: string) {
  return addDays(key, -days.indexOf(weekday(key)));
}

export function weekDates(key: string) {
  const monday = startOfWeek(key);
  return days.map((_, index) => addDays(monday, index));
}

export function readableDate(key: string) {
  return dateFromKey(key).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function validDate(key: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(key) && dateKey(dateFromKey(key)) === key;
}
