/**
 * Comprehensive test suite for highlightjs-split-lines.
 *
 * Uses Node.js built-in test runner (node:test) and assert — no extra
 * dependencies needed beyond highlight.js itself.
 *
 * Run:  npm test
 */

import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import hljs from "highlight.js";
import hljsSplitLines, { hljsSanitizeLines } from "../index.js";

// ---------------------------------------------------------------------------
// hljsSanitizeLines
// ---------------------------------------------------------------------------

describe("hljsSanitizeLines", () => {
  it("returns an empty array for empty input", () => {
    assert.deepStrictEqual(hljsSanitizeLines([]), []);
  });

  it("leaves lines with no span tags unchanged", () => {
    assert.deepStrictEqual(
      hljsSanitizeLines(["hello", "world"]),
      ["hello", "world"]
    );
  });

  it("leaves lines whose spans are fully self-contained unchanged", () => {
    assert.deepStrictEqual(
      hljsSanitizeLines([
        '<span class="hljs-keyword">function</span>',
        '<span class="hljs-number">42</span>',
      ]),
      [
        '<span class="hljs-keyword">function</span>',
        '<span class="hljs-number">42</span>',
      ]
    );
  });

  it("closes an open span at end of a line and reopens it on the next", () => {
    assert.deepStrictEqual(
      hljsSanitizeLines(["<span>hello", "world</span>"]),
      ["<span>hello</span>", "<span>world</span>"]
    );
  });

  it("closes a span that is never closed at end of input", () => {
    assert.deepStrictEqual(
      hljsSanitizeLines(["<span>hello"]),
      ["<span>hello</span>"]
    );
  });

  it("handles nested spans spanning a line boundary", () => {
    assert.deepStrictEqual(
      hljsSanitizeLines([
        '<span class="a"><span class="b">hello',
        "world</span></span>",
      ]),
      [
        '<span class="a"><span class="b">hello</span></span>',
        '<span class="a"><span class="b">world</span></span>',
      ]
    );
  });

  it("handles a closed span followed by an open span spanning the boundary", () => {
    assert.deepStrictEqual(
      hljsSanitizeLines([
        '<span class="a">foo</span><span class="b">bar',
        "baz</span>",
      ]),
      [
        '<span class="a">foo</span><span class="b">bar</span>',
        '<span class="b">baz</span>',
      ]
    );
  });

  it("handles spans that both open and close within a single line (multi-span line)", () => {
    assert.deepStrictEqual(
      hljsSanitizeLines([
        '<span class="a">x</span><span class="b">y</span>',
      ]),
      ['<span class="a">x</span><span class="b">y</span>']
    );
  });

  it("handles an empty line within a multi-line span correctly", () => {
    assert.deepStrictEqual(
      hljsSanitizeLines(["<span>first", "", "last</span>"]),
      [
        "<span>first</span>",
        "<span></span>",
        "<span>last</span>",
      ]
    );
  });

  it("handles three lines with a span crossing all boundaries", () => {
    assert.deepStrictEqual(
      hljsSanitizeLines(["<span>a", "b", "c</span>"]),
      [
        "<span>a</span>",
        "<span>b</span>",
        "<span>c</span>",
      ]
    );
  });
});

// ---------------------------------------------------------------------------
// hljsSplitLines — line-ending variants
// ---------------------------------------------------------------------------

describe("hljsSplitLines – line endings", () => {
  it("splits on LF (\\n)", () => {
    assert.deepStrictEqual(hljsSplitLines("a\nb"), ["a", "b"]);
  });

  it("splits on CRLF (\\r\\n)", () => {
    assert.deepStrictEqual(hljsSplitLines("a\r\nb"), ["a", "b"]);
  });

  it("splits on CR (\\r)", () => {
    assert.deepStrictEqual(hljsSplitLines("a\rb"), ["a", "b"]);
  });

  it("splits on LFCR (\\n\\r)", () => {
    assert.deepStrictEqual(hljsSplitLines("a\n\rb"), ["a", "b"]);
  });

  it("returns a single element when there are no newlines", () => {
    assert.deepStrictEqual(hljsSplitLines("hello"), ["hello"]);
  });

  it("returns two elements when there is a trailing newline", () => {
    assert.deepStrictEqual(hljsSplitLines("hello\n"), ["hello", ""]);
  });

  it("returns an empty first element for a leading newline", () => {
    assert.deepStrictEqual(hljsSplitLines("\nhello"), ["", "hello"]);
  });

  it("handles mixed line endings in one string", () => {
    assert.deepStrictEqual(hljsSplitLines("a\nb\r\nc\rd"), ["a", "b", "c", "d"]);
  });
});

// ---------------------------------------------------------------------------
// hljsSplitLines — span sanitization
// ---------------------------------------------------------------------------

describe("hljsSplitLines – span sanitization", () => {
  it("sanitizes a span that crosses a \\n boundary", () => {
    assert.deepStrictEqual(
      hljsSplitLines("<span>hello\nworld</span>"),
      ["<span>hello</span>", "<span>world</span>"]
    );
  });

  it("sanitizes a span that crosses a \\r\\n boundary", () => {
    assert.deepStrictEqual(
      hljsSplitLines("<span>hello\r\nworld</span>"),
      ["<span>hello</span>", "<span>world</span>"]
    );
  });
});

// ---------------------------------------------------------------------------
// Integration: real highlight.js output
// ---------------------------------------------------------------------------

describe("hljsSplitLines – integration with highlight.js", () => {
  it("produces the correct number of lines for multi-line JavaScript", () => {
    const code = "function foo() {\n  return 42;\n}";
    const highlighted = hljs.highlight(code, { language: "javascript" }).value;
    const lines = hljsSplitLines(highlighted);
    assert.strictEqual(lines.length, 3);
  });

  it("produces balanced span tags on every line", () => {
    const code = [
      "function greet(name) {",
      "  const msg = `Hello, ${name}!`;",
      "  console.log(msg);",
      "  return msg;",
      "}",
    ].join("\n");

    const highlighted = hljs.highlight(code, { language: "javascript" }).value;
    const lines = hljsSplitLines(highlighted);

    assert.strictEqual(lines.length, 5);

    for (const line of lines) {
      const opens = (line.match(/<span[^>]*>/g) ?? []).length;
      const closes = (line.match(/<\/span>/g) ?? []).length;
      assert.strictEqual(
        opens,
        closes,
        `Unbalanced span tags on line: ${line}`
      );
    }
  });

  it("preserves the plain-text content of each line", () => {
    const code = "const x = 1;\nconst y = 2;";
    const highlighted = hljs.highlight(code, { language: "javascript" }).value;
    const lines = hljsSplitLines(highlighted);

    // Strip all HTML tags to get the plain-text content back.
    const plainLines = lines.map(l => l.replace(/<[^>]+>/g, ""));
    assert.deepStrictEqual(plainLines, ["const x = 1;", "const y = 2;"]);
  });
});
