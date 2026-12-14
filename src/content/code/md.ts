/**
 * Template tag for authoring code content.
 *
 * Raw (backslashes are kept, so Python's "\n" stays an escape inside the
 * code), with ´ standing in for a backtick so Markdown inline code and code
 * fences can be written inside a template literal: ´print()´, ´´´python.
 * "\${" becomes "${" for JavaScript template strings. A leading newline and
 * trailing blank line are trimmed.
 */
export function md(strings: TemplateStringsArray, ...values: unknown[]): string {
  return String.raw({ raw: strings.raw }, ...values)
    .replace(/´/g, "`")
    .replace(/\\\$\{/g, "${")
    .replace(/^\n/, "")
    .replace(/\n[ \t]*$/, "");
}
