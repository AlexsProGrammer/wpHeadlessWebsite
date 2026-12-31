/** The hour (0 to 23) set by the test switch `?hour=`, or null. */
function testHour(): number | null {
  if (!(import.meta.env.DEV || import.meta.env.PUBLIC_EVENT_SWITCH === '1')) return null;
  const value = new URLSearchParams(window.location.search).get('hour');
  return value === null ? null : Number(value);
}

export function localHour(): number {
  return testHour() ?? new Date().getHours();
}

export function greetingKey(hour = localHour()): string {
  if (hour >= 5 && hour < 11) return 'greeting.morning';
  if (hour >= 11 && hour < 18) return 'greeting.day';
  if (hour >= 18 && hour < 22) return 'greeting.evening';
  return 'greeting.night';
}

/**
 * How far the nebula hues turn, by the time in Munich: warmer around dawn and
 * dusk (towards magenta), deeper at night (towards blue).
 */
export function skyHueShift(): number {
  const hour = testHour()
    ?? Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Berlin' }).format(new Date()));
  if (hour >= 5 && hour < 9) return 20;
  if (hour >= 17 && hour < 21) return 35;
  if (hour >= 22 || hour < 5) return -25;
  return 0;
}
