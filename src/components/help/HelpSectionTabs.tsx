'use client';

import type { HelpSectionIcon } from '@/lib/content/types';
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import {
  DocumentTextIcon,
  LightBulbIcon,
  PuzzlePieceIcon,
  QuestionMarkCircleIcon,
  WindowIcon,
} from '@heroicons/react/24/outline';
import { useEffect, useState, type ReactNode } from 'react';

const ICONS: Record<HelpSectionIcon, typeof DocumentTextIcon> = {
  'light-bulb': LightBulbIcon,
  window: WindowIcon,
  'question-mark-circle': QuestionMarkCircleIcon,
  'puzzle-piece': PuzzlePieceIcon,
  'document-text': DocumentTextIcon,
};

const HASH_PREFIX = '#';

export interface HelpSectionTab {
  slug: string;
  title: string;
  icon: HelpSectionIcon;
  count: number;
  /** The section's content, shown when its tab is selected. */
  panel: ReactNode;
}

/**
 * The Help Center's sections as tabs, styled like the tabs on an opportunity's page in the app.
 * The address follows the selected tab (/help#pages), so a link to /help#pages opens the Pages tab.
 * Every panel stays in the page while hidden, so search engines still see every article link.
 */
export function HelpSectionTabs({ tabs }: { tabs: HelpSectionTab[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const selectFromHash = () => {
      const index = tabs.findIndex((tab) => HASH_PREFIX + tab.slug === window.location.hash);
      if (index !== -1) {
        setSelectedIndex(index);
      }
    };
    selectFromHash();
    window.addEventListener('hashchange', selectFromHash);
    return () => window.removeEventListener('hashchange', selectFromHash);
  }, [tabs]);

  const selectTab = (index: number) => {
    setSelectedIndex(index);
    window.history.replaceState(null, '', HASH_PREFIX + tabs[index].slug);
  };

  return (
    <TabGroup selectedIndex={selectedIndex} onChange={selectTab}>
      <TabList className="-mx-2 flex gap-2 overflow-x-auto border-b border-neutral-200 px-2 sm:gap-6">
        {tabs.map((tab) => {
          const Icon = ICONS[tab.icon];
          return (
            <Tab
              key={tab.slug}
              className="group -mb-px flex shrink-0 items-center gap-2 border-b-2 border-transparent px-2 pt-1 pb-3 text-neutral-600 outline-none data-focus:rounded-t-md data-focus:ring-2 data-focus:ring-primary-600 data-hover:text-neutral-900 data-selected:border-primary-600 data-selected:text-neutral-950"
            >
              <Icon
                aria-hidden="true"
                className="size-5 text-neutral-500 group-data-selected:text-primary-600"
              />
              <span className="text-base whitespace-nowrap">{tab.title}</span>
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700">{tab.count}</span>
            </Tab>
          );
        })}
      </TabList>
      <TabPanels className="mt-4">
        {tabs.map((tab) => (
          <TabPanel key={tab.slug} unmount={false} className="outline-none">
            {tab.panel}
          </TabPanel>
        ))}
      </TabPanels>
    </TabGroup>
  );
}
