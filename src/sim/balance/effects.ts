// How much each step does for a port, apart from what it pays. Numbers alone. How fast the first machines go is in `motion.ts`: that is how the port
// works, and this is what buying something makes of it.

// How much faster than the first machines each level makes them go, as a share.
export const STEP = { crane: 0.2, tractor: 0.2, yard: 0.25, tug: 0.25, truck: 0.2, tools: 0.2 }

// What each level past the first does in a town with designs of its own: the share of its pace the port keeps up while the player is away, the pace of
// everyone at work, the share of lost trust that is spared, how much oftener rush jobs come, the pace of the night
// shift, and how much oftener ships ask to call.
export const JOB = { homes: 0.03, cafes: 0.02, gardens: 0.12, boats: 0.12, lamps: 0.04, promenade: 0.15 }

// What the sights do, by how far each has come: not there, standing, restored. Their cards say the same in words (`SIGHTS`).
export const SIGHT = {
  // Everything built here costs so much of its price.
  alcazaba: [1, 0.85, 0.7],
  // Every ship pays so many times as much.
  gibralfaro: [1, 1.5, 2],
  // A chilled box pays so many times its fee.
  atarazanas: [1, 2, 3],
  // Every so many ships on time one pays this many times her bonus.
  malagueta: { every: [0, 10, 5], pays: 3 },
  // How many times its usual share of the boxes a better good takes.
  cubo: { luxury: [1, 2, 2], others: [1, 1, 1.5] },
}

// How much slower a crane goes with something heavy on the hook.
export const HEFTY = 1.8
