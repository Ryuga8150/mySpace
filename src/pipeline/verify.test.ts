import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFiles } from './check.ts';
import {
  homeWeight,
  leakTargetsOf,
  verifyOutput,
  WEIGHT_TARGET_BYTES,
  type VerifyInput,
} from './verify.ts';
import { validFiles, validFilesWith } from './test-support.ts';

const GOOD_HTML = '<!doctype html><html><body><main><p>Hello, sample.</p></main></body></html>';

function makeOut(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'myspace-verify-'));
  for (const [path, text] of Object.entries({
    'index.html': GOOD_HTML,
    '404.html': GOOD_HTML,
    ...files,
  })) {
    const full = join(dir, path);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, text);
  }
  return dir;
}

function verify(files: Record<string, string>, extra: Partial<VerifyInput> = {}) {
  return verifyOutput({
    outDir: makeOut(files),
    releaseMode: false,
    numberExceptions: [],
    leaks: { draftIds: [], tempValues: [] },
    ...extra,
  });
}

const errorCodes = (result: ReturnType<typeof verify>) =>
  result.findings.filter((f) => f.severity === 'error').map((f) => f.code);

describe('verify: a clean output', () => {
  it('passes with nothing to report', () => {
    const result = verify({});
    expect(result.findings).toEqual([]);
    expect(result.weight?.files.map((f) => f.path)).toEqual(['index.html']);
  });
});

describe('verify: seeded violations', () => {
  it('missing out/ is an error', () => {
    const result = verifyOutput({
      outDir: join(tmpdir(), 'myspace-no-such-folder'),
      releaseMode: false,
      numberExceptions: [],
      leaks: { draftIds: [], tempValues: [] },
    });
    expect(result.findings.map((f) => f.code)).toEqual(['PIPELINE-OUTPUT-MISSING']);
  });

  it('a missing 404.html is an error', () => {
    const dir = mkdtempSync(join(tmpdir(), 'myspace-verify-'));
    writeFileSync(join(dir, 'index.html'), GOOD_HTML);
    const result = verifyOutput({
      outDir: dir,
      releaseMode: false,
      numberExceptions: [],
      leaks: { draftIds: [], tempValues: [] },
    });
    expect(result.findings.map((f) => f.code)).toEqual(['PIPELINE-OUTPUT-MISSING']);
    expect(result.findings[0]!.message).toContain('404.html');
  });

  it('a symbolic link in out/ is an error', () => {
    const dir = makeOut({});
    symlinkSync('/etc/hosts', join(dir, 'link.txt'));
    const result = verifyOutput({
      outDir: dir,
      releaseMode: false,
      numberExceptions: [],
      leaks: { draftIds: [], tempValues: [] },
    });
    expect(result.findings.map((f) => f.code)).toEqual(['PIPELINE-OUTPUT-MISSING']);
  });

  it('MEDIA-OUTPUT-COPY: any image or video outside the allowed list', () => {
    for (const path of [
      'photos/trip.jpg',
      'a.PNG',
      'x/y.webp',
      'clip.mp4',
      'logo.svg',
      'img/pic.avif',
      'media/room.heic',
    ]) {
      expect(errorCodes(verify({ [path]: 'x' })), path).toEqual(['MEDIA-OUTPUT-COPY']);
    }
  });

  it("MEDIA-OUTPUT-COPY: the repository's own assets are allowed by the explicit list", () => {
    expect(
      errorCodes(verify({ 'favicon.ico': 'x', '_next/static/media/logo.abc.svg': 'x' })),
    ).toEqual([]);
  });

  it('DRAFT-IN-OUTPUT: a draft ID, whole-token only', () => {
    const leaks = { draftIds: ['sample-draft'], tempValues: [] };
    expect(
      errorCodes(verify({ 'workbench.html': '<a href="/projects/sample-draft">x</a>' }, { leaks })),
    ).toEqual(['DRAFT-IN-OUTPUT']);
    expect(errorCodes(verify({ 'workbench.txt': '"id":"sample-draft"' }, { leaks }))).toEqual([
      'DRAFT-IN-OUTPUT',
    ]);
    expect(
      errorCodes(verify({ 'a.html': 'sample-draft-longer sample-drafts' }, { leaks })),
    ).toEqual([]);
  });

  it('DRAFT-IN-OUTPUT: a temp value, a draft state and the preview markers', () => {
    expect(
      errorCodes(
        verify(
          { 'a.html': 'Placeholder text to replace' },
          { leaks: { draftIds: [], tempValues: ['Placeholder text to replace'] } },
        ),
      ),
    ).toEqual(['DRAFT-IN-OUTPUT']);
    expect(errorCodes(verify({ 'a.txt': '{"state":"draft"}' }))).toEqual(['DRAFT-IN-OUTPUT']);
    expect(errorCodes(verify({ 'a.html': '<div data-banner="preview">' }))).toEqual([
      'DRAFT-IN-OUTPUT',
    ]);
    expect(
      errorCodes(verify({ 'a.html': '<script>x({\\"mode\\":\\"preview\\"})</script>' })),
    ).toEqual(['DRAFT-IN-OUTPUT']);
  });

  it('SAFE-PHONE-LIKE: unreviewed phone-like text in a page or data file, not in bundled code', () => {
    expect(errorCodes(verify({ 'contact.html': '<p>Call 555-0100</p>' }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
    expect(errorCodes(verify({ 'data.json': '{"a":"+91 98765 43210"}' }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
    expect(errorCodes(verify({ '_next/static/chunks/app.js': 'var a=1234567890' }))).toEqual([]);
    expect(
      errorCodes(verify({ 'a.html': '<style>.x{margin:1234567890px}</style><p>ok</p>' })),
    ).toEqual([]);
    expect(
      errorCodes(verify({ 'a.html': '<p>Call 555-0100</p>' }, { numberExceptions: ['555-0100'] })),
    ).toEqual([]);
  });

  it('SAFE-PHONE-LIKE: a number hidden from the file text but visible on the page', () => {
    const visible: Record<string, string> = {
      'markup split by bold': '<p><b>98765</b> 43210</p>',
      'markup split without a gap': '<p><strong>98765</strong>43210</p>',
      'markup split by spans and a comment': '<p><span>98765</span><!-- -->43210</p>',
      'a non-breaking space entity': '<p>98765&nbsp;43210</p>',
      'a numeric entity': '<p>&#57;876543210</p>',
      'a hex entity': '<p>&#x39;876543210</p>',
      'dash entity': '<p>98765&ndash;43210</p>',
      'invisible characters': '<p>98765​43210</p>',
      'other-script digits': '<p>९८७६५४३२१०</p>',
      'fullwidth digits': '<p>９８７６５４３２１０</p>',
      'glued to a word': '<p>Phone-9876543210</p>',
      separators: '<p>987/654_3210</p>',
      'the text of a link': '<p><a href="/x">98765</a> <em>43210</em></p>',
    };
    for (const [name, html] of Object.entries(visible)) {
      expect(errorCodes(verify({ 'a.html': html })), name).toEqual(['SAFE-PHONE-LIKE']);
    }
    // JSON escapes in the data
    expect(errorCodes(verify({ 'data.json': String.raw`{"a":"9876543210"}` }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
    expect(errorCodes(verify({ 'data.json': String.raw`{"a":"987\n654\n3210"}` }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
    // one finding per number, not one per reading
    expect(verify({ 'a.html': '<p>98765 43210</p>' }).findings).toHaveLength(1);
  });

  it('SAFE-PHONE-LIKE: a link in the page that starts a call or a text', () => {
    for (const html of [
      '<a href="tel:+15550100">call</a>',
      "<a href='sms:+15550100'>text</a>",
      '<a href="&#116;el:+15550100">call</a>',
      '<a href="whatsapp://send?phone=1">chat</a>',
    ]) {
      expect(errorCodes(verify({ 'a.html': html })), html).toContain('SAFE-PHONE-LIKE');
    }
    expect(errorCodes(verify({ 'data.json': '{"href":"tel:+15550100"}' }))).toContain(
      'SAFE-PHONE-LIKE',
    );
    // the scheme alone (no digits) is still reported, with no exception possible
    expect(
      errorCodes(verify({ 'data.json': '{"href":"tel:call"}' }, { numberExceptions: ['call'] })),
    ).toEqual(['SAFE-PHONE-LIKE']);
    // the word "tel:" in a sentence is not a link
    expect(errorCodes(verify({ 'a.html': '<p>The hotel: nice. Tel: n/a</p>' }))).toEqual([]);
  });

  it('SAFE-PHONE-LIKE: the verify message never repeats the number', () => {
    const result = verify({ 'a.html': '<p>Call 98765 43210</p>' });
    expect(JSON.stringify(result.findings)).not.toMatch(/98765|43210/);
  });

  it('SAFE-PHONE-LIKE: an exception covers a whole number, never a part of one', () => {
    const page = { 'a.html': '<p>Call 98765 43210</p>' };
    expect(errorCodes(verify(page, { numberExceptions: ['3210'] }))).toEqual(['SAFE-PHONE-LIKE']);
    expect(errorCodes(verify(page, { numberExceptions: ['98765 43210'] }))).toEqual([]);
  });

  it('SAFE-PHONE-LIKE: adjacent dates in separate blocks are not one number', () => {
    for (const html of [
      '<h5>2024-05-20</h5><p>2024-05-20</p>',
      '<h5>2024-05-20</h5><p>2024-05-21</p>',
      '<li>2024-05-20</li><li>2024-05-20</li>',
      '<p>2024-05-20T10:30</p><p>2024-05-21 11:45</p>',
      '<td>2024-05-20</td><td>2024-05-20</td>',
      '<p>2024-05-20 2024-05-20</p>',
    ]) {
      expect(errorCodes(verify({ 'a.html': html })), html).toEqual([]);
    }
    // a phone number beside a date is still caught
    expect(errorCodes(verify({ 'a.html': '<h5>2024-05-20</h5><p>98765 43210</p>' }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
    expect(errorCodes(verify({ 'a.html': '<p>2024-05-20 98765 43210</p>' }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
  });

  it('SAFE-PHONE-LIKE: block tags are hard breaks, inline tags join', () => {
    for (const tag of [
      'p',
      'li',
      'td',
      'th',
      'div',
      'h1',
      'h5',
      'section',
      'tr',
      'dd',
      'figcaption',
    ]) {
      expect(
        errorCodes(verify({ 'a.html': `<${tag}>98765</${tag}><${tag}>43210</${tag}>` })),
        tag,
      ).toEqual([]);
      // the whole number in one block is caught
      expect(errorCodes(verify({ 'a.html': `<${tag}>98765 43210</${tag}>` })), tag).toEqual([
        'SAFE-PHONE-LIKE',
      ]);
    }
    expect(errorCodes(verify({ 'a.html': '98765<br>43210' }))).toEqual([]);
    for (const tag of ['b', 'strong', 'em', 'i', 'span', 'a', 'code', 'small', 'mark']) {
      expect(errorCodes(verify({ 'a.html': `<${tag}>98765</${tag}> 43210` })), tag).toEqual([
        'SAFE-PHONE-LIKE',
      ]);
      expect(errorCodes(verify({ 'a.html': `<${tag}>98765</${tag}>43210` })), tag).toEqual([
        'SAFE-PHONE-LIKE',
      ]);
    }
  });

  it("SAFE-PHONE-LIKE: names of the site's own static files are not read", () => {
    const chunk = 'jkg5077259utx';
    expect(
      errorCodes(
        verify({
          'a.html': `<script src="/_next/static/chunks/${chunk}.js" async=""></script><link rel="stylesheet" href="/_next/static/css/${chunk}.css"><p>ok</p>`,
        }),
      ),
    ).toEqual([]);
    // the same names in the page data
    expect(
      errorCodes(
        verify({
          'a.txt': `1:["/_next/static/chunks/${chunk}.js","static/chunks/${chunk}.js"]\n{"b":"${chunk}"}`,
          'b.html': `<script>self.__next_f.push([1,"\\"static/chunks/${chunk}.js\\" \\"b\\":\\"${chunk}\\""])</script>`,
        }),
      ),
    ).toEqual([]);
    // a local file of a static type in an attribute
    expect(
      errorCodes(
        verify({
          'c.html': `<img src="/media/${chunk}.png" srcset="/media/${chunk}.png 1x, /media/${chunk}.webp 2x"><a href="./${chunk}.svg">x</a>`,
        }),
      ),
    ).toEqual([]);
    // but text, other pages and external addresses are still read
    expect(errorCodes(verify({ 'd.html': `<p>ph${'9876543210'}</p>` }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
    expect(errorCodes(verify({ 'e.html': '<a href="/projects/ph9876543210">x</a>' }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
    expect(
      errorCodes(verify({ 'f.html': '<a href="https://example.com/9876543210">x</a>' })),
    ).toEqual(['SAFE-PHONE-LIKE']);
    expect(errorCodes(verify({ 'g.html': '<a href="tel:+919876543210">x</a>' }))).toContain(
      'SAFE-PHONE-LIKE',
    );
    expect(errorCodes(verify({ 'h.html': `<a href="tel:${chunk}">x</a>` }))).toContain(
      'SAFE-PHONE-LIKE',
    );
  });

  it('SAFE-PHONE-LIKE: separate blocks are read as separated, scripts are read as written', () => {
    expect(errorCodes(verify({ 'a.html': '<ul><li>12</li><li>345</li></ul>' }))).toEqual([]);
    // numbers in a script are read as written, with the comma as a separator (the owner can record an exception)
    expect(
      errorCodes(verify({ 'a.html': '<script>var a=[1,2,3,4,5,6,7,8]</script><p>ok</p>' })),
    ).toEqual(['SAFE-PHONE-LIKE']);
  });

  it("SAFE-PHONE-LIKE: Next's flight-row numbers are not a number, a real number in a row still is", () => {
    // The trailer of the root layout segment: row 13 is `300`, row 14 follows after a row break.
    const trailer = 'a:["$undefined"]\n13:300\n14:true\n13:C\n12:"$undefined"\n';
    expect(errorCodes(verify({ '__next._index.txt': trailer }))).toEqual([]);
    expect(errorCodes(verify({ '__next._index.txt': trailer.replaceAll('\n', '\\n') }))).toEqual(
      [],
    );
    expect(
      errorCodes(
        verify({ 'a.html': `<p>ok</p><script>x="${trailer.replaceAll('\n', '\\n')}"</script>` }),
      ),
    ).toEqual([]);

    // A real phone-like number inside one row, or in the rows around it, is still found.
    const real = '+91 98765 43210';
    const rows: Record<string, string> = {
      'one row': `8:["$","p",null,{"children":"${real}"}]\n13:300\n14:true\n`,
      'one row, escaped breaks': `8:["$","p",null,{"children":"${real}"}]\\n13:300\\n14:true\\n`,
      'the last row': `13:300\n14:"${real}"\n`,
      'the first row': `8:"${real}"\n13:300\n`,
      'a number in a row after a boundary': `13:300\n14:true\n15:"call ${real}"\n`,
    };
    for (const [name, text] of Object.entries(rows)) {
      expect(errorCodes(verify({ '__next._index.txt': text })), name).toEqual(['SAFE-PHONE-LIKE']);
    }
    expect(
      errorCodes(verify({ '__next._index.txt': `8:"${real}"\n9:"98765-43210"\n` })),
      'two rows, a number in each',
    ).toEqual(['SAFE-PHONE-LIKE', 'SAFE-PHONE-LIKE']);
    // A long run of digits is still one number when a row break sits between its groups and no row ID follows.
    expect(errorCodes(verify({ 'x.txt': '98765\n43210\n' }))).toEqual(['SAFE-PHONE-LIKE']);
    // The same number in a page, as text, in a script, with newlines around it, and next to a row break.
    expect(errorCodes(verify({ 'a.html': `<p>${real}</p>` }))).toEqual(['SAFE-PHONE-LIKE']);
    expect(errorCodes(verify({ 'a.html': `<p>98765\n43210: call</p>` }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
    expect(errorCodes(verify({ 'a.html': `<p>98765\\n43210: call</p>` }))).toEqual([
      'SAFE-PHONE-LIKE',
    ]);
    expect(
      errorCodes(
        verify({
          'a.html': `<script>self.__next_f.push([1,"8:\\"${real}\\"\\n13:300\\n14:true\\n"])</script>`,
        }),
      ),
    ).toEqual(['SAFE-PHONE-LIKE']);
  });

  it('release mode: the banner marker, sampleData and fixture IDs', () => {
    const release = { releaseMode: true };
    expect(errorCodes(verify({ 'a.html': '<div data-banner="sample-data">' }, release))).toContain(
      'PIPELINE-RELEASE-MODE',
    );
    expect(errorCodes(verify({ 'a.txt': '{"sampleData":true}' }, release))).toEqual([
      'PIPELINE-RELEASE-MODE',
    ]);
    expect(
      errorCodes(verify({ 'a.html': '<script>x(\\"sampleData\\":true)</script>' }, release)),
    ).toEqual(['PIPELINE-RELEASE-MODE']);
    expect(
      errorCodes(verify({ 'a.html': '<a href="/projects/sample-project-featured">' }, release)),
    ).toEqual(['PIPELINE-RELEASE-MODE']);
    // Outside release mode the same output is fine (it is staging).
    expect(
      errorCodes(
        verify({
          'a.html': '<div data-banner="sample-data"><a href="/projects/sample-project-featured">',
        }),
      ),
    ).toEqual([]);
    // The marker in bundled code is not the banner being shown.
    expect(
      errorCodes(verify({ '_next/static/chunks/app.js': '"data-banner":"sample-data"' }, release)),
    ).toEqual([]);
  });
});

describe('verify: the weight warning', () => {
  it('warns, and never errors, when Home is over the 1 MB target', () => {
    // Random bytes do not compress, so this stays over the target after gzip, whatever the bytes are.
    const noise = randomBytes(1_200_000).toString('base64');
    const result = verify({
      'index.html':
        '<html><head><script src="/_next/static/chunks/big.js"></script></head><body></body></html>',
      '_next/static/chunks/big.js': noise,
    });
    expect(result.weight!.bytes).toBeGreaterThan(WEIGHT_TARGET_BYTES);
    expect(result.findings.map((f) => [f.code, f.severity])).toEqual([
      ['PIPELINE-WEIGHT', 'warning'],
    ]);
  });

  it('adds up the page and the local files it loads, and skips other hosts', () => {
    const dir = makeOut({
      'index.html':
        '<html><head><link rel="stylesheet" href="/_next/static/css/a.css"><link rel="icon" href="/favicon.ico"><script src="/_next/static/chunks/b.js"></script><script src="https://cdn.example.com/c.js"></script></head></html>',
      '_next/static/css/a.css': 'body{}',
      '_next/static/chunks/b.js': 'var b=1;',
      'favicon.ico': 'x',
    });
    expect(homeWeight(dir)!.files.map((f) => f.path)).toEqual([
      '_next/static/chunks/b.js',
      '_next/static/css/a.css',
      'index.html',
    ]);
  });
});

describe('leakTargetsOf', () => {
  it('lists draft IDs (including draft build-log entries) and long temp values', () => {
    const files = validFilesWith({
      replace: {
        'sample-project-featured.md': (t) =>
          t.replace(
            'id: sample-project-featured-log-2024-05-20\ndate: "2024-05-20"\nstate: published',
            'id: sample-project-featured-log-2024-05-20\ndate: "2024-05-20"\nstate: draft\ntemp:\n  - changed',
          ),
      },
    });
    const set = checkFiles(files).set;
    const leaks = leakTargetsOf(set);
    expect(leaks.draftIds).toEqual(['sample-project-featured-log-2024-05-20']);
    // The temp marker names the field ("changed"); the check looks for that field's text in the output.
    expect(leaks.tempValues).toEqual(['A second synthetic log entry, with a photo.']);
  });

  it('is empty for the valid set', () => {
    expect(leakTargetsOf(checkFiles(validFiles()).set)).toEqual({ draftIds: [], tempValues: [] });
  });
});
