// What both games write on the page with: sums of money, and movements that play once.

// Made once: looking up how the player writes numbers takes far longer than writing one.
const figures = new Intl.NumberFormat()
export const dollars = (n: number): string => `${n < -0.5 ? '−' : ''}$${figures.format(Math.abs(Math.round(n)))}`
// A sum too long for a card's button.
export const brief = (n: number): string => (n >= 1e6 ? `$${Math.round(n / 1e5) / 10}M` : n >= 1e4 ? `$${Math.round(n / 1e3)}K` : dollars(n))

// Plays an animation that plays once, from the start even if it is still at it. The class of that name in the style sheet has it.
export function kick(node: HTMLElement, name: string): void {
  node.classList.remove(name)
  void node.offsetWidth
  node.classList.add(name)
}
