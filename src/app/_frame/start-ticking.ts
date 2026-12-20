/**
 * Calls `onTick` with the current time now and then at the start of every whole second, until the returned
 * function is called. Scheduling to the next whole second keeps the seconds from drifting. Stopping clears the
 * pending timer, so nothing runs after the clock has left the page. Kept apart from the Clock component so the
 * timing can be tested without a browser.
 */
export function startTicking(onTick: (now: Date) => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const tick = () => {
    if (stopped) return;
    const now = new Date();
    onTick(now);
    timer = setTimeout(tick, 1000 - (now.getTime() % 1000));
  };
  tick();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
