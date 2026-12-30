/** Client-safe ids of parts of the strategies widgets. Their text is in content/product-widgets/strategies.yaml. */

/** The parts of the Strategies tab, in the order of their letters. */
export enum StrategiesPiece {
  StrategyList = 'strategy-list',
  Summary = 'summary',
  Steps = 'steps',
  Actions = 'actions',
  Rationale = 'rationale',
}

/** The boxes in the action plan's wireframe: the parts of an open action. */
export enum ActionPlanPiece {
  Picker = 'picker',
  RelatedStrategies = 'related-strategies',
  Action = 'action',
  Due = 'due',
  Details = 'details',
}
