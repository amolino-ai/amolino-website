const PLACEHOLDER = /\{(\w+)\}/g

/** Fills in the {words} of a line of widget text, e.g. "{days} days". Throws on one with no value, to catch typos. */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(PLACEHOLDER, (placeholder, name: string) => {
    const value = values[name]
    if (value === undefined) throw new Error(`No value for ${placeholder} in "${template}"`)
    return String(value)
  })
}
