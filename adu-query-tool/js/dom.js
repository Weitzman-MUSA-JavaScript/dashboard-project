// Small DOM helper shared by the popup and the legend

export function el(tag, text, props = {}) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  Object.assign(e, props);
  return e;
}

// <a> that opens in a new tab
export function link(text, href) {
  return el('a', text, { href, target: '_blank', rel: 'noopener' });
}
