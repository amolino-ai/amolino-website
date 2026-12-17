/** Client-safe values for explainers. explainer-copy.ts loads the YAML, so client components import only its types. */

/** How Amolino treats an example: it uses it, or it ignores it. Picks the verdict's colour and icon. */
export enum VerdictTone {
  Used = 'used',
  Ignored = 'ignored',
}
