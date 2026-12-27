// The economy as it is now, written out. Whoever changes a price, a fee or a share sees here everything that it moved, and says that it was meant:
//   npx vitest run economy. -u
// writes the new one down, and the difference is there to be read before it is committed. Work that is to change nothing leaves these files alone.
import { expect, test } from 'vitest'
import { advice, pay, prices } from './economy/written'

test('everything costs what it did', async () => {
  await expect(prices()).toMatchFileSnapshot('./economy/today/prices.txt')
})
test('everything pays what it did', async () => {
  await expect(pay()).toMatchFileSnapshot('./economy/today/pay.txt')
})
test('the advice says what it did at the same ports', async () => {
  await expect(advice()).toMatchFileSnapshot('./economy/today/advice.txt')
})
