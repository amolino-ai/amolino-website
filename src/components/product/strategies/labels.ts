/**
 * Text written into the app's Strategies tab and Action plan components, so the widgets use the app's own words.
 * Paths are under app/web/components/pages/OpportunityDetailsPage/ in the app repo. Website-only text lives in
 * content/product-widgets/strategies.yaml, and the build stages' text is synced (STAGE_LABELS in app-types.generated.ts).
 */
export const APP_LABELS = {
  /** StrategiesTab/StrategiesTab.tsx */
  strategies: 'Strategies',
  createdAt: 'Created at',
  /** StrategiesTab/StrategyDetails/StrategyDetails.tsx */
  summary: 'Summary',
  strategy: 'Strategy',
  goToActionPlan: 'Go to action plan',
  /** StrategyDetails/StrategyActionLink/StrategyActionLink.tsx */
  action: 'Action',
  /** StrategyDetails/RationaleBlock/RationaleBlock.tsx */
  rationale: 'Rationale',
  /** StrategiesTab/states/NotGeneratedStrategiesState/NotGeneratedStrategiesState.tsx */
  noStrategies: 'No strategies yet.',
  noStrategiesDescription:
    'Amolino can analyze similar opportunities your team has won and suggest approaches that worked.',
  buildStrategies: 'Build strategies',
  /** StrategiesTab/states/StrategiesGeneratingState/StrategiesGeneratingState.tsx */
  canClose: 'You can close this window or page during this process and get back to your flow.',
  /** CompassTab/Playbook/ActionPlan/ActionPlan.tsx */
  actionPlan: 'Action plan',
  actionTitle: (number: number) => `Action ${number}`,
  /** ActionPlan/ActionPanel/ActionCard/ActionCard.tsx */
  openAction: 'Open action details',
  /** ActionPlan/ActionDueDate/ActionDueDate.tsx */
  due: 'Due:',
  noDueDate: '-',
  /** ActionPlan/ActionPicker/ActionPicker.tsx */
  previousAction: 'Previous action',
  nextAction: 'Next action',
  actionPosition: (number: number, count: number) => `${number} of ${count} actions`,
} as const

/** The two parts of the live strategies widget: the app's Strategies tab, and the action plan made from it. */
export enum StrategiesPart {
  Strategies = 'strategies',
  ActionPlan = 'action-plan',
}

const SECONDS_PER_MINUTE = 60

/** GenerationProgress.tsx formatTimeLeft. The sample never takes hours. */
export function formatTimeLeft(seconds: number): string {
  if (seconds < SECONDS_PER_MINUTE) return `${seconds} sec left`
  return `${Math.ceil(seconds / SECONDS_PER_MINUTE)} min left`
}
