// The twelve parts of a port that points go into. Numbers somebody chose, and nothing else. A save counts parts by their place in this list, so a new one goes at the end.
export const PARTS = ['Tugs', 'Quay', 'Yard', 'Tanks', 'Sheds', 'Cold rooms', 'Guards', 'Fire crew', 'Packers', 'Customs', 'Trains', 'Gate'] as const
// What the lists beside this one call them.
export const PART_KEYS = ['tugs', 'quay', 'yard', 'tanks', 'sheds', 'cold', 'guards', 'fire', 'packers', 'customs', 'trains', 'gate'] as const
export type PartKey = (typeof PART_KEYS)[number]
export const TUGS = 0, QUAY = 1, PACKERS = 8, CUSTOMS = 9
// Where goods lie, who looks after them while they do, and how they go to and from the port. A ship waits for the ones in `NEEDED`; goods are lost where one of `CARE` falls short.
export const ROOM = [2, 3, 4], CARE = [5, 6, 7, 8], ROADS = [10, 11]
export const NEEDED = [TUGS, QUAY, ...ROOM, CUSTOMS, ...ROADS]
export const nils = (n: number): number[] => Array<number>(n).fill(0)
export const ones = (n: number): number[] => Array<number>(n).fill(1)
export const total = (points: number[]): number => points.reduce((sum, own) => sum + own, 0)
