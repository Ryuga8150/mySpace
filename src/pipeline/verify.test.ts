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

  describe("SAFE-PHONE-LIKE: Next's flight rows", () => {
    // The start and the trailer of a real root layout segment (row 14 is a number, row 15 follows).
    const head =
      '1:"$Sreact.fragment"\n:HL["/_next/static/chunks/a.css","style"]\n5:I[22016,["$3"],"Tabs"]\n';
    const trailer = '14:300\n15:true\n14:C\n13:"$undefined"\n';
    /** A text row: its length is in bytes, and the next row follows its last byte. */
    const textRow = (id: string, body: string) =>
      `${id}:T${Buffer.byteLength(body).toString(16)},${body}`;
    /** The inline chunk of a page: a JSON string in `self.__next_f.push`. */
    const push = (chunk: string) =>
      `<script>self.__next_f.push([1,${JSON.stringify(chunk)}])</script>`;
    const caught = (files: Record<string, string>) => errorCodes(verify(files));
    const real = '+91 98765 43210';

    it('the row numbers around a row boundary are not one number', () => {
      // 14:300 then 15:true was `300`, a newline and `15`: seven digits.
      expect(caught({ '__next._index.txt': head + trailer })).toEqual([]);
      expect(caught({ '__next._index.txt': `13:300\n14:true\n` })).toEqual([]);
      // After a text row the next row follows its last byte, with no newline.
      expect(
        caught({
          '__next._index.txt': `${head}${textRow('2', 'document.title = 1;\nx')}${trailer}`,
        }),
      ).toEqual([]);
      // The same rows, as an inline chunk of a page.
      expect(caught({ 'a.html': `<p>ok</p>${push(head + trailer)}` })).toEqual([]);
      expect(
        caught({ 'a.html': `<p>ok</p>${push(`${head}${textRow('2', 'a\nb')}${trailer}`)}` }),
      ).toEqual([]);
    });

    it('a real number in a row is still found, however the rows around it look', () => {
      const rows: Record<string, string> = {
        'one row': `${head}8:["$","p",null,{"children":"${real}"}]\n${trailer}`,
        'the last row': `${head}${trailer}14:"${real}"\n`,
        'the first row': `8:"${real}"\n${trailer}`,
        'a text row': `${head}${textRow('2', `Call ${real} now`)}${trailer}`,
        'a number row': `${head}8:9876543210\n${trailer}`,
      };
      for (const [name, text] of Object.entries(rows)) {
        expect(caught({ '__next._index.txt': text }), name).toEqual(['SAFE-PHONE-LIKE']);
        expect(caught({ 'a.html': push(text) }), `${name}, in a page`).toEqual(['SAFE-PHONE-LIKE']);
      }
    });

    it('a number split by a newline inside a row string is not a row boundary', () => {
      // An escaped newline in the row's JSON string, then something that looks like a row ID.
      const inString: Record<string, string> = {
        'a row ID and text': '98765\\n43210: call me',
        'a row ID and no space': '+91 98765\\n43210:x',
        'no colon at all': '98765\\n43210',
        'three lines': '987\\n654\\n3210: x',
        'a paragraph break': '9876\\n\\n54321:x',
        'a carriage return': '98765\\r\\n43210:x',
        'seven digits, then a short ID': '+91 98765\\na1: x',
        'ten digits, then a row ID': '9876543\\n210:x',
        'text before it': 'line one\\n12: 34567 89012',
      };
      for (const [name, text] of Object.entries(inString)) {
        const row = `5:["$","p",null,{"children":"${text}"}]\n`;
        expect(caught({ '__next._index.txt': head + row }), name).toEqual(['SAFE-PHONE-LIKE']);
        expect(caught({ 'a.html': push(head + row) }), `${name}, in a page`).toEqual([
          'SAFE-PHONE-LIKE',
        ]);
      }
      expect(
        caught({
          'a.html': `<script>self.__next_f.push([1,"5:[\\"$\\",\\"p\\",null,{\\"children\\":\\"98765\\\\n43210: call me\\"}]\\n"])</script>`,
        }),
        'a doubled escape in a page',
      ).toEqual(['SAFE-PHONE-LIKE']);
    });

    it('a newline inside the text of a text row is not a row boundary', () => {
      const text = `${head}${textRow('2', 'Call\n98765\n43210: call me\nthanks')}${trailer}`;
      expect(caught({ '__next._index.txt': text })).toEqual(['SAFE-PHONE-LIKE']);
      expect(caught({ 'a.html': push(text) })).toEqual(['SAFE-PHONE-LIKE']);
      // A declared length that is wrong ends the breaking, so the text is read as it was before.
      expect(caught({ '__next._index.txt': `${head}2:T4,98765\n43210: call me\n` })).toEqual([
        'SAFE-PHONE-LIKE',
      ]);
    });

    it('a real newline that is not between two complete rows is not a boundary', () => {
      const files: Record<string, string> = {
        'a raw newline in a JSON string': `${head}5:["98765\n43210:x"]\n`,
        'a row that is not JSON': `${head}5:x 98765\n43210:y\n`,
        'a row with a carriage return': `${head}5:98765\r\n43210:x\n`,
        'a row with a space after it': `${head}5:98765 \n43210:x\n`,
        'a chunk that does not start with a row': '98765\n43210:x\n',
      };
      for (const [name, text] of Object.entries(files)) {
        expect(caught({ '__next._index.txt': text }), name).toEqual(['SAFE-PHONE-LIKE']);
      }
      expect(caught({ 'a.html': push('98765\n43210:x\n') })).toEqual(['SAFE-PHONE-LIKE']);
    });

    it('a row whose declared length is too short does not put a break inside a number', () => {
      // `T7` covers `a 98765`; the "row" after it would start at `43210:`, but it is not a whole row.
      const short = (rest: string) => `${head}5:T7,a 9876543210:x b${rest}`;
      expect(caught({ '__next._index.txt': short('\n') })).toEqual(['SAFE-PHONE-LIKE']);
      expect(caught({ '__next._index.txt': short('\n6:true\n') })).toEqual(['SAFE-PHONE-LIKE']);
      expect(caught({ 'a.html': push(short('\n6:true\n')) })).toEqual(['SAFE-PHONE-LIKE']);
      // The same shape with a whole row after it is two rows, and the break is right.
      expect(caught({ '__next._index.txt': `${head}5:T7,a 9876543210:true\n` })).toEqual([]);
      expect(caught({ '__next._index.txt': `${head}5:98765\n43210:true\n` })).toEqual([]);
    });

    it('a changed chunk cannot hide the page from the scan with a comment or a style in its text', () => {
      // Next writes `<` and `>` as \u003c and \u003e inside a chunk. Whatever happens to the chunk, it must
      // not become a comment or a style for the reading that strips them.
      const pushEscaped = (chunk: string) =>
        push(chunk)
          .replaceAll('<', '\\u003c')
          .replaceAll('>', '\\u003e')
          .replace('\\u003cscript\\u003e', '<script>')
          .replace('\\u003c/script\\u003e', '</script>');
      const ldNumber = `<script type="application/ld+json">{"d":"${real}"}</script>`;
      const rows = (text: string) => `5:["$","p",null,{"children":"${text}"}]\n6:true\n`;
      expect(caught({ 'a.html': `${pushEscaped(rows('<!-- x'))}${ldNumber}<!-- -->` })).toEqual([
        'SAFE-PHONE-LIKE',
      ]);
      expect(caught({ 'a.html': `${pushEscaped(rows('<style>'))}${ldNumber}</style>` })).toEqual([
        'SAFE-PHONE-LIKE',
      ]);
      expect(
        caught({
          'a.html': `${pushEscaped(`${rows('<!-- ')}7:["$","p",null,{"children":"${real}"}]\n`)}<!-- -->`,
        }),
      ).toEqual(['SAFE-PHONE-LIKE']);
      // And the trailer in a chunk like that is still not a number.
      expect(caught({ 'a.html': pushEscaped(`${rows('<b>')}${trailer}`) })).toEqual([]);
    });

    it('only a data file that is rows, and only the inline chunks of a page, get a break', () => {
      const plain: Record<string, string> = {
        'humans.txt': 'Contact\n98765\n43210: call me\n',
        'robots.txt': 'User-agent: *\n98765\n43210: x\n',
        'plain.txt, a paragraph': 'Call\n\n98765\n\n43210:x',
        'a.json': '{"a":"98765\\n43210: x"}',
        'sitemap.xml': '<urlset><loc>https://e.com/98765\n43210: x</loc></urlset>',
        'JSON-LD, escaped':
          '<script type="application/ld+json">{"description":"98765\\n43210: x"}</script>',
        'JSON-LD, a real newline':
          '<script type="application/ld+json">{"description":"98765\n43210: x"}</script>',
        'an attribute': '<div data-x="98765\\n43210: x"></div>',
        'an address': '<a href="https://e.com/?q=98765\\n43210: x">x</a>',
        'another script': '<script>var a="98765\\n43210: x"</script>',
        'visible text': '<p>98765\n43210: call me</p>',
        'a pre block': '<pre>98765\n43210: x</pre>',
        'a label': '<a aria-label="98765\n43210: x" href="https://e.com">x</a>',
      };
      for (const [name, text] of Object.entries(plain)) {
        const file = name.includes('.') && !name.includes(' ') ? name : 'a.html';
        expect(caught({ [file]: text }), name).toEqual(['SAFE-PHONE-LIKE']);
      }
      // A plain text file that begins like a row is not trusted either, and a page's text outside the chunks.
      expect(caught({ 'humans.txt': '1:x\n98765\n43210:y\n' })).toEqual(['SAFE-PHONE-LIKE']);
      expect(caught({ 'a.html': `${push(head)}<p>98765\n43210: x</p>` })).toEqual([
        'SAFE-PHONE-LIKE',
      ]);
    });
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
