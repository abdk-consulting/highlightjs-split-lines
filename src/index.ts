export function hljsSanitizeLines(lines: string[]): string[] {
  const stack = [] as string[];
  return lines.map(
    line => {
      let prefix = stack.join("");
      for (const match of line.matchAll(/(<span[^>]*>)|(<\/span>)/g)) {
        if (match[1]) stack.push(match[1]);
        else if (match[2]) stack.pop();
      }
      let suffix = stack.map(() => "</span>").join("");
      return `${prefix}${line}${suffix}`;
    }
  );
}

export default function hljsSplitLines(highlightedCode: string): string[] {
  return hljsSanitizeLines(highlightedCode.split(/\n\r|\r\n|\n|\r/));
}
