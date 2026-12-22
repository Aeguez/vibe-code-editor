// Only offer a patch for the standalone, single-component Vite starter.
// Leave custom bootstrap options and component import lists to the author.
export function angularSetupFix(source: string): string | null {
  const bootstrap = /\bbootstrapApplication\(\s*([\w$]+)\s*\)/;
  if (
    !bootstrap.test(source) ||
    !source.includes("@angular/platform-browser") ||
    !source.includes("@angular/core") ||
    source.includes("provideZonelessChangeDetection") ||
    source.match(/@Component\s*\(/g)?.length !== 1 ||
    !/standalone:\s*true/.test(source)
  )
    return null;

  let result = source.replace(
    bootstrap,
    "bootstrapApplication($1, { providers: [provideZonelessChangeDetection()] })",
  );
  const imports = [
    'import { provideZonelessChangeDetection } from "@angular/core";',
  ];
  if (
    /\*ng(?:For|If)\b|\|\s*(?:currency|date)\b/.test(source) &&
    !source.includes("CommonModule")
  ) {
    if (/\bimports\s*:/.test(source)) return null;
    imports.push('import { CommonModule } from "@angular/common";');
    result = result.replace(
      /standalone:\s*true\s*,/,
      "$&\n  imports: [CommonModule],",
    );
    if (!result.includes("imports: [CommonModule]")) return null;
  }
  result = result.replace(
    /^\s*import\s*["']@angular\/compiler["'];?\s*/m,
    "\n",
  );
  imports.unshift('import "@angular/compiler";');
  return imports.join("\n") + "\n" + result;
}
