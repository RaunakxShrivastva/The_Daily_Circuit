import React from 'react';
import { ArrowUpRight, Clock } from 'lucide-react';
import type { BroadsheetPage, ClassifiedBox, NewsStory } from '../../data/broadsheetPages';
import type { Story } from '../../data/types';

interface BroadsheetBeatSectionProps {
  page: BroadsheetPage;
  sectionCode: string;
  edgeTag: string;
  onReadStory: (story: Story) => void;
}

function toReaderStory(ns: NewsStory, page: BroadsheetPage, idx: number): Story {
  const paragraphs = [
    ns.summary,
    ns.subhead
      ? `${ns.subhead} Reporting from ${ns.source || 'The Daily Circuit Desk'} traces how teams are shipping this shift in production rather than treating it as a slide-deck benchmark.`
      : `Reporting from ${ns.source || 'The Daily Circuit Desk'} examines the engineering trade-offs, system constraints, and operational evidence behind this dispatch.`,
    `In the ${page.beat} beat (Page 0${page.pageNumber}), engineers noted that durable gains came from measurable runtime invariants—verifiable outputs, predictable memory footprints, and clean failure modes.`,
  ];

  return {
    no: page.pageNumber * 10 + idx + 1,
    id: ns.id,
    kicker: ns.tag || page.beat,
    headline: ns.headline,
    standfirst: ns.subhead || ns.summary,
    byline: ns.source || 'Circuit Editorial Desk',
    dateline: `PAGE 0${page.pageNumber} · ${page.beat.toUpperCase()}`,
    readTime: ns.readTime || '5 min',
    photo: '',
    photoCaption: `${page.beat} · Broadsheet Dispatch`,
    body: paragraphs,
    pullQuote: ns.subhead || ns.summary,
    sources: [
      {
        title: `${page.beat} Desk Briefing`,
        kind: 'filing',
        detail: ns.source || 'Daily Circuit Archive',
        date: 'Vol. XXIV',
      },
    ],
    timeline: [
      {
        when: 'Edition Dispatch',
        title: ns.headline,
        body: ns.summary,
      },
    ],
    tags: [page.beat, ns.tag || 'Dispatch'],
  };
}

function ClassifiedMicroCard({ box }: { box: ClassifiedBox }) {
  const isWanted = box.kind === 'WANTED';
  const isDeadline = box.kind === 'DEADLINE';
  const isSpotlight = box.kind === 'SPOTLIGHT';

  const borderStyle: React.CSSProperties = isWanted
    ? {
        border: '2px solid #141416',
        outline: '1px solid #141416',
        outlineOffset: '3px',
        backgroundColor: '#FAF7F1',
      }
    : isDeadline
      ? {
          border: '1px solid rgba(20, 20, 22, 0.22)',
          borderTop: '3px solid #E42B1A',
          backgroundColor: '#FAF7F1',
        }
      : isSpotlight
        ? {
            border: '1px solid rgba(20, 20, 22, 0.25)',
            backgroundColor: '#141416',
            color: '#F4EFE6',
          }
        : {
            border: '1px dashed rgba(20, 20, 22, 0.35)',
            backgroundColor: '#F4EFE6',
          };

  const inner = (
    <div
      className="p-3.5 transition-transform duration-150 hover:-translate-y-0.5 flex flex-col justify-between gap-2 h-full"
      style={borderStyle}
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em]"
            style={{
              color: isSpotlight
                ? '#E42B1A'
                : isWanted || isDeadline
                  ? '#B91C1C'
                  : '#57534E',
            }}
          >
            {box.kicker}
          </span>
          {box.isSponsorSlot && (
            <span className="font-mono text-[8.5px] uppercase tracking-wider px-1.5 py-0.5 border border-black/25 text-black/60">
              AD SLOT
            </span>
          )}
        </div>
        <h4
          className="font-serif text-[15px] leading-snug font-semibold"
          style={{ color: isSpotlight ? '#FAF7F1' : '#141416' }}
        >
          {box.title}
        </h4>
        <p
          className="text-[12px] leading-relaxed"
          style={{ color: isSpotlight ? 'rgba(250,247,241,0.78)' : '#3A3835' }}
        >
          {box.detail}
        </p>
      </div>

      {(box.meta || box.href) && (
        <div
          className="pt-2 border-t flex items-center justify-between gap-2 font-mono text-[9.5px]"
          style={{
            borderColor: isSpotlight ? 'rgba(255,255,255,0.14)' : 'rgba(20,20,22,0.14)',
            color: isSpotlight ? '#FAF7F1' : '#57534E',
          }}
        >
          <span className="truncate">{box.meta || 'Open Link'}</span>
          {box.href && <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />}
        </div>
      )}
    </div>
  );

  if (box.href) {
    const isExternal = box.href.startsWith('http');
    return (
      <a
        href={box.href}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        className="block no-underline"
      >
        {inner}
      </a>
    );
  }
  return inner;
}

export const BroadsheetBeatSection: React.FC<BroadsheetBeatSectionProps> = ({
  page,
  sectionCode,
  edgeTag,
  onReadStory,
}) => {
  const padded = String(page.pageNumber).padStart(2, '0');
  const lead = page.stories.find((s) => s.isLead) || page.stories[0];
  const secondary = page.stories.filter((s) => s.id !== lead?.id);
  const cappedBoxes = page.classifieds.slice(0, page.maxBoxes);
  const isOpportunities = page.mode === 'opportunities-signals';

  return (
    <>
      <div className="miranda-folio-divider">
        <span>THE DAILY CIRCUIT · VOL. XXIV</span>
        <div className="miranda-folio-divider__center">
          <span className="miranda-folio-divider__pill">PAGE {padded}</span>
          <span>{page.beat.toUpperCase()}</span>
        </div>
        <span>
          SECTION {sectionCode} · {isOpportunities ? 'SIGNALS' : 'NEWS BEAT'}
        </span>
      </div>

      <section id={`page-${padded}`} className="miranda-page-section">
        <div className="miranda-page-edge-tag">{edgeTag}</div>

        <div className="miranda-section-header">
          <div>
            <h2>{page.beat.toUpperCase()}</h2>
            <p className="miranda-section-sub">
              {isOpportunities
                ? 'Dispatches, open engineering bounties, deadlines, and curated classified listings.'
                : 'Primary reporting & technical dispatches — paired with editorial marginalia.'}
            </p>
          </div>
          <span className="miranda-section-meta">
            PAGE {padded} OF 08 · {page.stories.length} STORIES · {cappedBoxes.length} BOXES
          </span>
        </div>

        {!isOpportunities ? (
          /* PAGES 2–6: STRICT NEWS-FIRST BROADSHEET (72% NEWS + 28% MAX-2 MICRO-BOXES) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-5 lg:pr-5 lg:border-r border-black/15">
              {lead && (
                <article
                  onClick={() => onReadStory(toReaderStory(lead, page, 0))}
                  className="pb-5 border-b border-black/20 cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#B91C1C] font-bold mb-1.5">
                    <span>{lead.tag || 'LEAD REPORT'}</span>
                    {lead.readTime && (
                      <span className="text-black/55 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {lead.readTime}
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif text-[26px] sm:text-[32px] leading-[1.12] font-semibold text-[#141416] group-hover:text-[#B91C1C] transition-colors">
                    {lead.headline}
                  </h3>
                  {lead.subhead && (
                    <p className="font-serif text-[16px] leading-snug text-[#292524] mt-2">
                      {lead.subhead}
                    </p>
                  )}
                  <p className="text-[14px] leading-relaxed text-[#44403C] mt-2.5">
                    {lead.summary}
                  </p>
                  <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-black/60">
                    <span>{lead.source || 'Circuit News Desk'}</span>
                    <span className="text-[#141416] font-bold group-hover:text-[#B91C1C]">
                      Read Full Dispatch →
                    </span>
                  </div>
                </article>
              )}

              {secondary.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {secondary.map((st, idx) => (
                    <article
                      key={st.id}
                      onClick={() => onReadStory(toReaderStory(st, page, idx + 1))}
                      className="cursor-pointer group flex flex-col justify-between gap-2 p-3.5 border border-black/15 bg-[#FAF7F1]/70 hover:border-black/40 transition"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#B91C1C] font-bold mb-1">
                          <span>{st.tag || 'DISPATCH'}</span>
                          {st.readTime && <span className="text-black/50">{st.readTime}</span>}
                        </div>
                        <h4 className="font-serif text-[18px] leading-snug font-semibold text-[#141416] group-hover:text-[#B91C1C] transition-colors">
                          {st.headline}
                        </h4>
                        <p className="text-[13px] leading-relaxed text-[#44403C] mt-1.5">
                          {st.summary}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-black/10 flex items-center justify-between font-mono text-[9.5px] text-black/55">
                        <span>{st.source}</span>
                        <span className="font-bold text-[#141416]">Read →</span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <aside className="lg:col-span-4 space-y-4">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-black/60 pb-1.5 border-b border-black/20">
                MARGINALIA &amp; NOTICES
              </div>
              <div className="space-y-4">
                {cappedBoxes.map((box) => (
                  <ClassifiedMicroCard key={box.id} box={box} />
                ))}
              </div>
            </aside>
          </div>
        ) : (
          /* PAGES 7–8: DISPATCHES, OPPORTUNITIES & SIGNALS */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-4 lg:pr-5 lg:border-r border-black/15">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-black/60 pb-1.5 border-b border-black/20">
                EDITORIAL DISPATCHES
              </div>
              {page.stories.map((st, idx) => (
                <article
                  key={st.id}
                  onClick={() => onReadStory(toReaderStory(st, page, idx))}
                  className="pb-4 border-b border-black/15 last:border-b-0 cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#B91C1C] font-bold mb-1">
                    <span>{st.tag || 'DISPATCH'}</span>
                    {st.readTime && <span className="text-black/55">{st.readTime}</span>}
                  </div>
                  <h3 className="font-serif text-[21px] leading-snug font-semibold text-[#141416] group-hover:text-[#B91C1C] transition-colors">
                    {st.headline}
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-[#44403C] mt-1.5">
                    {st.summary}
                  </p>
                  <div className="mt-2 flex items-center justify-between font-mono text-[9.5px] text-black/55">
                    <span>{st.source}</span>
                    <span className="font-bold text-[#141416]">Open Dispatch →</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-black/60 pb-1.5 border-b border-black/20">
                CLASSIFIEDS, BOUNTIES &amp; SIGNALS
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {cappedBoxes.map((box) => (
                  <ClassifiedMicroCard key={box.id} box={box} />
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
};
