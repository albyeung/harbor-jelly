// The types of `shares.mjs`, for the tests. The file itself is plain JavaScript because GitHub's machines run it before anything is installed.
export interface Unit { key: string; plan: Record<string, unknown> }
export interface Row { ref: string; key: string; print?: string; again?: boolean; failed?: boolean }
export interface Request {
  kind: string; refs: { label: string; sha: string; changed?: true }[]; shares: number; players?: string[]; hours?: string[]; owned?: string[]; seeds?: string; length?: number; luck?: number; deep?: number; experiment?: string
}
export interface Spread { mean: number | null; half: number | null; n: number }
export const KINDS: string[]
export const LIMITS: { shares: number; atOnce: number; inFlight: number; minutes: number; refs: number }
export function keyOf(value: unknown): string
export function seedsOf(text: string): number[]
export function secondsOf(text: string): number
export function check(request: Request): Request
export function unitsOf(request: Request, trials?: Record<string, unknown>[]): Unit[]
export function dealt(units: Unit[], share: number, shares: number): Unit[]
export function again(units: Unit[], share: number, shares: number): Unit[]
export function advised(units: Unit[], request: Request): number
export function printOf(result: Record<string, unknown>): string
export function audit(units: Unit[], refs: { label: string }[], rows: Row[]): { missing: string[]; twice: string[]; strange: string[]; failed: string[]; differs: string[]; checkedTwice: number; whole: boolean }
export function spread(list: number[]): Spread
export function compared(pairs: { group: string; before: number; after: number; same: boolean }[]): Record<string, { before: number; after: number; change: Spread; same: number }>
export function ratios(machines: { before: number; after: number }[]): { ratio: number; low: number | null; high: number | null; n: number }
