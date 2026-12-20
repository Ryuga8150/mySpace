/**
 * The footer clock's text (FR-GLB-06): Asia/Kolkata time as `HH:MM:SS IST`, 24-hour. A pure function of the
 * instant it is given, so a test can pass a fixed one. `hourCycle: 'h23'` keeps midnight as `00`, never `24`.
 * It reads nothing from the network and nothing about the visitor except their clock.
 */
const FORMATTER = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export function formatIst(instant: Date): string {
  return `${FORMATTER.format(instant)} IST`;
}

/** What the clock shows before the scripts take over: the same width, so nothing moves when the time arrives. */
export const CLOCK_PLACEHOLDER = '--:--:-- IST';
