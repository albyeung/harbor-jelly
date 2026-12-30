// Brings what is on the page in line with new markup and leaves alone whatever is the same. An element that is still there stays the same element, so a button is never
// replaced between press and release, a picture is not drawn again and what has the focus keeps it.
export function patch(at: Element, html: string): void {
  if (drawn.get(at) === html) return
  drawn.set(at, html)
  const sheet = document.createElement('template')
  sheet.innerHTML = html
  match(at, sheet.content)
}
const drawn = new WeakMap<Element, string>()

const same = (a: ChildNode, b: ChildNode): boolean => a.nodeName === b.nodeName && (a as Element).id === (b as Element).id
function match(old: ParentNode & Node, now: ParentNode & Node): void {
  const fresh = [...now.childNodes]
  fresh.forEach((want, k) => {
    // Something was put in or taken out before this one: look further along for it.
    let have = old.childNodes[k] as ChildNode | undefined
    const { id } = want as Element
    if (have && id && !same(have, want)) {
      const later = [...old.childNodes].slice(k).find((one) => same(one, want))
      if (later) {
        old.insertBefore(later, have)
        have = later
      }
    }
    if (!have) old.appendChild(want)
    else if (!same(have, want)) have.replaceWith(want)
    else if (want instanceof Element) {
      const element = have as Element
      for (const { name } of [...element.attributes]) if (!want.hasAttribute(name)) element.removeAttribute(name)
      for (const { name, value } of [...want.attributes]) if (element.getAttribute(name) !== value) element.setAttribute(name, value)
      match(element, want)
    } else if (have.nodeValue !== want.nodeValue) have.nodeValue = want.nodeValue
  })
  while (old.childNodes.length > fresh.length) old.lastChild!.remove()
}
