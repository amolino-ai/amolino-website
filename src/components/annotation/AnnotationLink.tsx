'use client';

import type { AnnotationType, ResolvedAnnotation } from '@/lib/content/annotation-types';
import {
  BookOpenIcon,
  LightBulbIcon,
  PuzzlePieceIcon,
  QuestionMarkCircleIcon,
  WindowIcon,
} from '@heroicons/react/16/solid';
import { HoverCard } from '@mantine/core';
import { clsx } from 'clsx';
import NextLink from 'next/link';
import type { ReactNode } from 'react';

/** Mirrors the app's ActorMention hover card (DescriptionMarkdown/ActorMention). */
const HOVER_CARD_CLOSE_DELAY_MS = 150;
const HOVER_CARD_MAX_WIDTH_PX = 300;
const FIRST_WORD = /^(\S+)([\s\S]*)$/;

/** Each type's icon, and the colours of the icon and the circle behind it. */
const TYPE_STYLES: Record<AnnotationType, { icon: typeof LightBulbIcon; circle: string; iconColour: string }> = {
  concept: { icon: LightBulbIcon, circle: 'bg-warning-100', iconColour: 'text-warning-600' },
  page: { icon: WindowIcon, circle: 'bg-primary-100', iconColour: 'text-primary-600' },
  integration: { icon: PuzzlePieceIcon, circle: 'bg-tertiary-100', iconColour: 'text-tertiary-600' },
  workflow: { icon: QuestionMarkCircleIcon, circle: 'bg-success-100', iconColour: 'text-success-600' },
  glossary: { icon: BookOpenIcon, circle: 'bg-teal-100', iconColour: 'text-teal-600' },
};

function TypeIcon({ type, large = false }: { type: AnnotationType; large?: boolean }) {
  const { icon: Icon, circle, iconColour } = TYPE_STYLES[type];
  return (
    <span
      aria-hidden="true"
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        circle,
        large ? 'size-8' : 'mr-1 size-5 align-[-0.3em]',
      )}
    >
      <Icon className={clsx(iconColour, large ? 'size-4' : 'size-3')} />
    </span>
  );
}

/**
 * The icon, then the link text. When the text is plain, the icon and its first word share an unbreakable
 * span, so the icon never ends a line on its own (browsers allow a break after an icon otherwise).
 */
function IconWithText({ type, children }: { type: AnnotationType; children: ReactNode }) {
  const match = typeof children === 'string' ? FIRST_WORD.exec(children) : null;
  if (!match) {
    return (
      <>
        <TypeIcon type={type} />
        {children}
      </>
    );
  }
  return (
    <>
      <span className="whitespace-nowrap">
        <TypeIcon type={type} />
        {match[1]}
      </span>
      {match[2]}
    </>
  );
}

export function AnnotationLink({ annotation, children }: { annotation: ResolvedAnnotation; children: ReactNode }) {
  return (
    <HoverCard
      openDelay={0}
      closeDelay={HOVER_CARD_CLOSE_DELAY_MS}
      position="bottom"
      offset={0}
      withinPortal
      withArrow
      shadow="md"
      classNames={{ dropdown: 'p-2.5' }}
      styles={{ dropdown: { maxWidth: HOVER_CARD_MAX_WIDTH_PX } }}
    >
      <HoverCard.Target>
        <NextLink
          href={annotation.href}
          className="not-prose text-neutral-950 underline decoration-neutral-600 decoration-solid underline-offset-[24%] transition-colors [text-decoration-skip-ink:none] hover:decoration-neutral-950"
        >
          <IconWithText type={annotation.type}>{children}</IconWithText>
        </NextLink>
      </HoverCard.Target>
      <HoverCard.Dropdown>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-start gap-2">
            <TypeIcon type={annotation.type} large />
            <div className="grid min-w-0 grow">
              <p className="text-sm font-medium text-neutral-950">{annotation.title}</p>
              <p className="truncate text-xs text-neutral-600">{annotation.typeLabel}</p>
            </div>
          </div>

          <hr className="border-neutral-200" />

          <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2 gap-y-2.5">
            <div className="col-span-full grid grid-cols-subgrid items-start">
              <dt className="text-xs text-neutral-600">{annotation.labels.summary}</dt>
              <dd className="m-0 min-w-0 text-xs text-neutral-950">{annotation.summary}</dd>
            </div>
            <div className="col-span-full grid grid-cols-subgrid items-center">
              <dt className="text-xs text-neutral-600">{annotation.labels.updated}</dt>
              <dd className="m-0 min-w-0 text-xs text-neutral-950">{annotation.updated}</dd>
            </div>
          </dl>
        </div>
      </HoverCard.Dropdown>
    </HoverCard>
  );
}
