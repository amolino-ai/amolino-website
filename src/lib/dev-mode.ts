/** Shared by the dev-mode banner's server and client parts (an enum from a 'use client' file isn't usable on the server). */

/** How the banner presents a page's review. */
export enum DevModeTone {
  Reviewed = 'reviewed',
  NotReviewed = 'not-reviewed',
  Invalid = 'invalid',
  BuiltInCode = 'built-in-code',
}

/** What the banner says about one page. */
export interface DevModePageMessage {
  tone: DevModeTone
  message: string
  /** The page's content file, relative to the project, if it has one. */
  file?: string
  /** For a reviewed page: the formatted date and the reviewer, for the page menus. */
  review?: { date: string; by: string }
}

/** A page with a content file: what the banner says about it, and where the page menus list it. */
export interface DevModeBannerEntry extends DevModePageMessage {
  /** The id of the DevModePageGroup the page is listed under. */
  group: string
}

/** A heading in the page menus: Website, each Help center section, Blog or Glossary. */
export interface DevModePageGroup {
  id: string
  title: string
}

/** The banner's text, with counts already filled in. */
export interface DevModeBannerLabels {
  label: string
  turnOff: string
  /** The menu buttons, e.g. "Reviewed (2)" and "Not reviewed (87)". */
  reviewedMenu: string
  notReviewedMenu: string
  /** Tags a page in the Not reviewed menu whose review fields are filled in wrongly. */
  invalidTag: string
}
