'use client'

import {
  DevModeTone,
  type DevModeBannerEntry,
  type DevModeBannerLabels,
  type DevModePageGroup,
  type DevModePageMessage,
} from '@/lib/dev-mode'
import { Menu, MenuButton, MenuHeading, MenuItem, MenuItems, MenuSection, MenuSeparator } from '@headlessui/react'
import { CheckIcon, ChevronDownIcon } from '@heroicons/react/16/solid'
import { clsx } from 'clsx'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Fragment, useEffect, useSyncExternalStore } from 'react'

/** ?dev_mode=true turns dev mode on in this browser, and ?dev_mode=false turns it off. */
const DEV_MODE_QUERY_PARAM = 'dev_mode'
const DEV_MODE_ON = 'true'
const DEV_MODE_OFF = 'false'
/** Remembers dev mode across pages until it's turned off. */
const DEV_MODE_STORAGE_KEY = 'amolino_dev_mode'
/** Fired on this window when dev mode is turned on or off, since the storage event only reaches other tabs. */
const DEV_MODE_CHANGE_EVENT = 'amolino-dev-mode-change'

/** Background and border per tone; the text stays neutral so it meets WCAG AA on every tone. */
const TONE_STYLES: Record<DevModeTone, string> = {
  [DevModeTone.Reviewed]: 'border-success-200 bg-success-50',
  [DevModeTone.NotReviewed]: 'border-warning-300 bg-warning-50',
  [DevModeTone.Invalid]: 'border-error-200 bg-error-50',
  [DevModeTone.BuiltInCode]: 'border-neutral-200 bg-neutral-100',
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(DEV_MODE_CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(DEV_MODE_CHANGE_EVENT, onChange)
  }
}
const isDevModeOn = () => window.localStorage.getItem(DEV_MODE_STORAGE_KEY) === DEV_MODE_ON
/** Off while rendering on the server, so the banner only appears once the page is running in the browser. */
const isDevModeOnServer = () => false

/** Saves ?dev_mode=true or ?dev_mode=false, if the URL has either. Any other value is ignored. */
function applyDevModeParam(value: string | null) {
  if (value !== DEV_MODE_ON && value !== DEV_MODE_OFF) return
  if ((value === DEV_MODE_ON) === isDevModeOn()) return
  if (value === DEV_MODE_ON) {
    window.localStorage.setItem(DEV_MODE_STORAGE_KEY, DEV_MODE_ON)
  } else {
    window.localStorage.removeItem(DEV_MODE_STORAGE_KEY)
  }
  window.dispatchEvent(new Event(DEV_MODE_CHANGE_EVENT))
}

/** /help/pages/ -> /help/pages, so a trailing slash still finds the page. */
function normalizePath(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
}

/**
 * The dev-mode bar at the top of every page: who reviewed the page and when, or that it isn't reviewed.
 * Rendered only under `next dev` (see DevModeBanner); needs a Suspense boundary for useSearchParams.
 */
export function DevModeBannerBar({
  entries,
  groups,
  builtInCode,
  labels,
}: {
  /** By URL path, for every page with a content file. */
  entries: Record<string, DevModeBannerEntry>
  /** The page menus' headings, in order. */
  groups: DevModePageGroup[]
  /** Shown for a page that isn't in entries. */
  builtInCode: DevModePageMessage
  labels: DevModeBannerLabels
}) {
  const pathname = usePathname()
  const devModeParam = useSearchParams().get(DEV_MODE_QUERY_PARAM)
  useEffect(() => applyDevModeParam(devModeParam), [devModeParam])
  const on = useSyncExternalStore(subscribe, isDevModeOn, isDevModeOnServer)
  if (!on) return null

  const currentPath = normalizePath(pathname)
  const entry: DevModePageMessage = entries[currentPath] ?? builtInCode
  const pages = Object.entries(entries)
    .map(([pagePath, pageEntry]) => ({ path: pagePath, entry: pageEntry }))
    .sort((a, b) => a.path.localeCompare(b.path))
  const reviewed = pages.filter((page) => page.entry.tone === DevModeTone.Reviewed)
  const notReviewed = pages.filter((page) => page.entry.tone !== DevModeTone.Reviewed)

  return (
    <div className={clsx('border-b px-4 py-2 text-sm text-neutral-800 sm:px-6 lg:px-8', TONE_STYLES[entry.tone])}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold tracking-wide uppercase">{labels.label}</span>
        <span role="status" className="font-medium">
          {entry.message}
        </span>
        {entry.file && <code className="font-mono text-xs">{entry.file}</code>}
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <PageMenu
            label={labels.reviewedMenu}
            pages={reviewed}
            groups={groups}
            currentPath={currentPath}
            labels={labels}
          />
          <PageMenu
            label={labels.notReviewedMenu}
            pages={notReviewed}
            groups={groups}
            currentPath={currentPath}
            labels={labels}
          />
          <span className="text-xs">{labels.turnOff}</span>
        </div>
      </div>
    </div>
  )
}

/** A menu of pages under group headings, linking to each and marking the page you're on. Empty groups are left out. */
function PageMenu({
  label,
  pages,
  groups,
  currentPath,
  labels,
}: {
  label: string
  pages: { path: string; entry: DevModeBannerEntry }[]
  groups: DevModePageGroup[]
  currentPath: string
  labels: DevModeBannerLabels
}) {
  const sections = groups
    .map((group) => ({ group, pages: pages.filter((page) => page.entry.group === group.id) }))
    .filter((section) => section.pages.length > 0)
  return (
    <Menu>
      <MenuButton className="flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-neutral-300 data-focus:outline-2 data-focus:outline-primary-600 data-hover:bg-neutral-50">
        {label}
        <ChevronDownIcon aria-hidden="true" className="size-4 fill-neutral-600" />
      </MenuButton>
      <MenuItems
        anchor="bottom end"
        className="z-50 max-h-[70vh] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-lg bg-white p-1 shadow-lg ring-1 ring-neutral-200 [--anchor-gap:6px] focus:outline-none"
      >
        {sections.map(({ group, pages: groupPages }, index) => (
          <Fragment key={group.id}>
            {index > 0 && <MenuSeparator className="my-1 h-px bg-neutral-200" />}
            <MenuSection>
              <MenuHeading className="px-2 pt-1 pb-0.5 text-xs font-semibold text-neutral-600">
                {group.title} ({groupPages.length})
              </MenuHeading>
              {groupPages.map((page) => (
                <MenuItem key={page.path}>
                  <Link
                    href={page.path}
                    data-selected={page.path === currentPath ? true : undefined}
                    className="group grid grid-cols-[1rem_1fr] items-start gap-2 rounded-md px-2 py-1 data-focus:bg-neutral-950/5"
                  >
                    <CheckIcon aria-hidden="true" className="mt-0.5 hidden size-4 group-data-selected:block" />
                    <span className="col-start-2 min-w-0">
                      <span className="block font-mono text-xs break-all text-neutral-900">{page.path}</span>
                      {page.entry.review && (
                        <span className="block text-xs text-neutral-600">
                          {page.entry.review.date} · {page.entry.review.by}
                        </span>
                      )}
                      {page.entry.tone === DevModeTone.Invalid && (
                        <span className="block text-xs text-error-700">{labels.invalidTag}</span>
                      )}
                    </span>
                  </Link>
                </MenuItem>
              ))}
            </MenuSection>
          </Fragment>
        ))}
      </MenuItems>
    </Menu>
  )
}
