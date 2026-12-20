'use client';

import { useEffect } from 'react';

/** One public link to print, with the name it goes by. */
export interface ConsoleLink {
  readonly label: string;
  readonly url: string;
}

/** Has the note been printed in this page load? A module variable, so it survives a re-mount (and React's double effect in development). */
let printed = false;

/** The note's text: a short greeting for developers and the public links, nothing else. */
export function consoleNoteText(links: readonly ConsoleLink[]): string {
  const where = links.map((link) => `${link.label}: ${link.url}`).join(' · ');
  return `Hello, fellow developer. This is a static Next.js site, built from Markdown. Say hello: ${where}`;
}

/**
 * The note for developers (FR-GLB-10): one short message in the browser console, printed once per page load.
 * It prints from an effect, so it never runs on the server and is never part of the build output. It holds only
 * the public links it is given (the owner's profiles, already on every page), and nothing about the visitor.
 */
export function ConsoleNote({ links }: Readonly<{ links: readonly ConsoleLink[] }>) {
  useEffect(() => {
    if (printed) return;
    printed = true;
    console.info(consoleNoteText(links));
  }, [links]);
  return null;
}
