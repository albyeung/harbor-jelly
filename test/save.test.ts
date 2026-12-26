// What closing and opening the game must never do. Each of these once went wrong, or would have without anyone hearing of it.
import { afterEach, expect, test, vi } from 'vitest'
import { Game } from '../src/sim/game'

const SAVE = 'harbor-jelly-save-v2'
afterEach(() => void vi.restoreAllMocks())

test('a save that cannot be read is put aside whole, and the game begins anew', () => {
  // It was thrown away, and the game went on with whatever had been read by then.
  const heard = vi.spyOn(console, 'error').mockImplementation(() => {})
  const old = new Game()
  old.ports[0].money = 123_456
  old.begun = true
  old.save()
  const whole = JSON.parse(localStorage.getItem(SAVE)!) as { ports: Record<string, object> }
  for (const bad of ['{"company": 5, "por', JSON.stringify({ ...whole, company: 777, ports: { ...whole.ports, malaga: { contracts: 5 } } })]) {
    localStorage.removeItem('harbor-jelly-save-spoilt')
    localStorage.setItem(SAVE, bad)
    const game = Game.load()
    expect(localStorage.getItem('harbor-jelly-save-spoilt')).toBe(bad)
    expect(heard).toHaveBeenCalled()
    expect(game.awayNote).toContain('could not be read')
    expect([game.company, game.begun, game.ports[0].money]).toEqual([0, false, new Game().ports[0].money])
  }
})
