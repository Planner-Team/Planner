import { PopulateSlot } from './types';

/**
 * Non-recurring shifts are created as soon as they are placed on the assign
 * board, before anyone is assigned to them. They belong on the assign board
 * (so they can receive a worker), but on the home page they should stay
 * hidden until at least one user is actually assigned to them.
 */
export const isVisibleOnHomepage = (slot: PopulateSlot): boolean => {
  if (slot.shift?.nonRecurring !== true) return true;
  return (slot.users?.length ?? 0) > 0;
};
