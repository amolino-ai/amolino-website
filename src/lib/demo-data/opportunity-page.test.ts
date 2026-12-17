import { beforeAll, describe, expect, it } from 'vitest'
import { loadYAML } from '../content/loaders'
import type { APITimelineItem } from './app-types.generated'
import {
  countSources,
  getOpportunityPage,
  getPiecesInArea,
  getQualificationStatus,
  MEDDPICC_FIELD_ORDER,
  OpportunityPageArea,
  OpportunityPagePiece,
  QualificationStatus,
} from './opportunity-page'
import { parseSampleCompany, SAMPLE_COMPANY_FILE, type SampleCompany } from './sample-company'

const SALTBUSH = 'saltbush-consumables-agreement'

function timelineItem(id: string, documentIds: string[]): APITimelineItem {
  return { id, date: '2026-10-20T00:00:00Z', summary: null, document_ids: documentIds }
}

describe('getQualificationStatus', () => {
  it('colours identified and confirmed green, negative as a risk, and anything else grey', () => {
    expect(getQualificationStatus('identified')).toBe(QualificationStatus.Positive)
    expect(getQualificationStatus('confirmed')).toBe(QualificationStatus.Positive)
    expect(getQualificationStatus('negative')).toBe(QualificationStatus.Risk)
    expect(getQualificationStatus('neutral')).toBe(QualificationStatus.Unknown)
    expect(getQualificationStatus(undefined)).toBe(QualificationStatus.Unknown)
  })
})

describe('getPiecesInArea', () => {
  it('puts every piece in exactly one area, in page order', () => {
    const areas = Object.values(OpportunityPageArea).map(getPiecesInArea)
    expect(areas.flat()).toEqual(Object.values(OpportunityPagePiece))
    expect(getPiecesInArea(OpportunityPageArea.Header)).toEqual([OpportunityPagePiece.Header])
    expect(getPiecesInArea(OpportunityPageArea.Details)[0]).toBe(OpportunityPagePiece.Indicators)
  })
})

describe('countSources', () => {
  it('counts each document once, split into files and emails', () => {
    const timeline = [
      timelineItem('a', ['email_1', 'file_report.pdf']),
      timelineItem('b', ['email_1', 'email_2']),
      timelineItem('c', ['note_3']),
    ]
    expect(countSources(timeline)).toEqual({ files: 1, emails: 2 })
  })
})

describe('getOpportunityPage', () => {
  let company: SampleCompany

  beforeAll(async () => {
    company = parseSampleCompany(await loadYAML<unknown>(SAMPLE_COMPANY_FILE))
  })

  it('builds the wireframe data for Saltbush Civil', () => {
    const page = getOpportunityPage(company, SALTBUSH)
    expect(page.indicators.displayName).toMatch(/^Saltbush Civil/)
    expect(page.ownerName).toBe('Sofia Marchetti')
    expect(page.pipelineName).toBe('New business')
    expect(page.lastUpdateDate).toBe(company.as_of)
    expect(page.createdDate).toBe(company.opportunities.find((o) => o.id === SALTBUSH)!.health_history![0].date)
    expect(page.qualifications.map((q) => q.field)).toEqual(MEDDPICC_FIELD_ORDER)
    expect(page.indicators.id).toBe(SALTBUSH)
    expect(page.peopleCount).toBe(company.opportunities.find((o) => o.id === SALTBUSH)!.stakeholders?.length ?? 0)
  })

  it('throws on an unknown opportunity', () => {
    expect(() => getOpportunityPage(company, 'nope')).toThrow(/Unknown sample opportunity "nope"/)
  })
})
