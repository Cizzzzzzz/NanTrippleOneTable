import { z } from 'zod'
export default {
  min: 1,
  max: 4,
  view: z.strictObject({ seats: z.array(z.int()), points: z.array(z.int()) }),
  action: z.strictObject({ type: z.literal('point') }),
  setup: ({ seats }) => ({ seats, points: seats.map(() => 0) }),
  project: (state) => state,
  reduce(state, { seat }) {
    const value = ++state.points[state.seats.indexOf(seat)]
    return value === 3 ? { scores: state.points } : {}
  },
}
