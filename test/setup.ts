import { beforeEach } from 'vitest'
import { reseed } from '../src/sim/random'
import { wipe } from './playtest/browser'

// Every test sees the same sequence of chance, so a failure can be repeated.
beforeEach(() => {
  wipe()
  reseed(12345)
})
