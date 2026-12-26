/** Client-safe ids of the boxes in the strategies wireframes. Their text is in content/product-widgets/strategies.yaml. */

/** The parts of the Strategies tab. */
export enum StrategiesPiece {
  StrategyList = 'strategy-list',
  Summary = 'summary',
  Steps = 'steps',
  Actions = 'actions',
  Rationale = 'rationale',
}

/** The parts of an open action in the action plan. */
export enum ActionPlanPiece {
  Picker = 'picker',
  RelatedStrategies = 'related-strategies',
  Action = 'action',
  Due = 'due',
  Details = 'details',
}
