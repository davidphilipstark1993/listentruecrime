/** Empty-slot price line: intro first month while checkout still honours it. */
export function featuredSlotPriceCopy(introOpen: boolean, standard = '£49 / month'): string {
  return introOpen
    ? `Indie shows: £29 for the first month (first 3 places), then ${standard}.`
    : `Book a paid, clearly labelled feature for ${standard}.`
}
