import {
  getPiecesInArea,
  OpportunityPageArea,
  OpportunityPagePiece,
  PIECE_AREAS,
} from '@/lib/demo-data/opportunity-page'
import { PIECE_NAME_PLACEHOLDER } from '@/lib/demo-data/opportunity-page-copy'
import { clsx } from 'clsx'
import { WIREFRAME_BOX_CLASS, WireframeBox } from '../shared/WireframeBox'
import { PAGE_LABELS } from './labels'
import { PIECES, type PieceProps } from './pieces'

/** The Compass tab's three columns, left to right, with their titles (CompassTab/CompassTab.tsx). */
const COLUMNS = [
  { area: OpportunityPageArea.Details, title: PAGE_LABELS.columns.details },
  { area: OpportunityPageArea.Feed, title: PAGE_LABELS.columns.feed },
  { area: OpportunityPageArea.Playbook, title: PAGE_LABELS.columns.playbook },
] as const

/** Space inside a piece's box: the header and tabs are single rows, the columns' sections are blocks. */
const PIECE_PADDING: Record<OpportunityPageArea, string> = {
  [OpportunityPageArea.Header]: 'px-4 py-3',
  [OpportunityPageArea.Tabs]: 'px-3 py-2',
  [OpportunityPageArea.Details]: 'p-4',
  [OpportunityPageArea.Feed]: 'p-4',
  [OpportunityPageArea.Playbook]: 'p-4',
}

/** The header and tabs are single rows, too small for a "Read about ..." line inside their boxes. */
const AREAS_WITHOUT_LINK_TEXT: ReadonlySet<OpportunityPageArea> = new Set([
  OpportunityPageArea.Header,
  OpportunityPageArea.Tabs,
])

/** How wide a piece is when shown on its own: about its width in the app, so it reads as that part of the page. */
const PIECE_ALONE_WIDTH: Record<OpportunityPageArea, string> = {
  [OpportunityPageArea.Header]: 'w-full',
  [OpportunityPageArea.Tabs]: 'w-fit',
  [OpportunityPageArea.Details]: 'max-w-sm',
  [OpportunityPageArea.Feed]: 'max-w-xl',
  [OpportunityPageArea.Playbook]: 'max-w-sm',
}

/**
 * A labelled wireframe of an opportunity page, using one sample opportunity, drawn as separate pieces laid out like
 * the app: the header, the tabs, then the Compass tab's Details, Feed and Playbook columns (side by side on wide
 * cards, stacked on narrow ones). Nothing inside a piece is interactive. Every piece lifts and explains itself on hover
 * and is one link to its help page (pieceDescriptions and pieceLinks in content/product-widgets/opportunity-page.yaml).
 */
export function OpportunityPageMap(props: PieceProps) {
  const { copy } = props
  const box = (piece: OpportunityPagePiece) => {
    const Piece = PIECES[piece]
    return (
      <WireframeBox
        key={piece}
        piece={piece}
        name={copy.pieceNames[piece]}
        description={copy.pieceDescriptions[piece]}
        link={copy.pieceLinks[piece]}
        isLinkTextHidden={AREAS_WITHOUT_LINK_TEXT.has(PIECE_AREAS[piece])}
        className={clsx('block', PIECE_PADDING[PIECE_AREAS[piece]])}
      >
        <Piece {...props} />
      </WireframeBox>
    )
  }

  return (
    <div role="group" aria-label={copy.label} className="@container">
      <div className="flex flex-col gap-3">
        {getPiecesInArea(OpportunityPageArea.Header).map(box)}
        <div className="flex flex-wrap gap-2">{getPiecesInArea(OpportunityPageArea.Tabs).map(box)}</div>
        <div className="mt-2 grid gap-4 @3xl:grid-cols-[18.5rem_minmax(0,1fr)_13rem]">
          {COLUMNS.map(({ area, title }) => (
            <div key={area} className="flex min-w-0 flex-col gap-3">
              <p className="px-1 text-sm font-semibold text-neutral-600">{title}</p>
              {getPiecesInArea(area).map(box)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * One piece on its own, for a help page about that part of the page. It isn't a link: the reader is already on
 * that piece's page.
 */
export function OpportunityPagePieceMap({ piece, ...pieceProps }: PieceProps & { piece: OpportunityPagePiece }) {
  const { copy } = pieceProps
  const area = PIECE_AREAS[piece]
  const Piece = PIECES[piece]
  // A size container, so the piece's content can't push the article wider than a phone screen.
  return (
    <div
      role="group"
      aria-label={copy.pieceLabel.replace(PIECE_NAME_PLACEHOLDER, copy.pieceNames[piece])}
      className="@container"
    >
      <div
        className={clsx(
          'mx-auto block',
          WIREFRAME_BOX_CLASS,
          'ring-neutral-200',
          PIECE_ALONE_WIDTH[area],
          PIECE_PADDING[area],
        )}
      >
        <Piece {...pieceProps} />
      </div>
    </div>
  )
}
