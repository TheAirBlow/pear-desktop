const PAINT_PROPERTIES = ['color-scheme', 'color', 'background-color'];

/** Adopts mdui's stylesheet with its dark theme as default and the page left unpainted. */
export const adoptMduiStyles = (css: string) => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);

  for (const rule of sheet.cssRules) {
    if (!(rule instanceof CSSStyleRule)) continue;
    const isLight = rule.selectorText.includes('.mdui-theme-light');
    const isDark = rule.selectorText === '.mdui-theme-dark';
    if (!isLight && !isDark) continue;

    for (const property of PAINT_PROPERTIES) {
      rule.style.removeProperty(property);
    }
    rule.selectorText = isDark ? ':root, .mdui-theme-dark' : '.mdui-theme-light';
  }

  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
};
