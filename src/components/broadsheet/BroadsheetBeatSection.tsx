import React from 'react';
import { ArrowUpRight, CheckCircle2, Clock } from 'lucide-react';
import type { BroadsheetPage, ClassifiedBox, NewsStory } from '../../data/broadsheetPages';
import type { Story } from '../../data/types';

interface BroadsheetBeatSectionProps {
  page: BroadsheetPage;
  sectionCode: string;
  edgeTag: string;
  onReadStory: (story: Story) => void;
  companionSection?: React.ReactNode;
}

function toReaderStory(ns: NewsStory, page: BroadsheetPage, idx: number): Story {
  const paragraphs = [
    ns.summary,
    ns.subhead
      ? `${ns.subhead} Verified reporting sourced from ${ns.source} examines how engineering teams deploy this architecture under production constraints.`
      : `Verified reporting sourced from ${ns.source} examines the empirical benchmarks, system trade-offs, and runtime invariants behind this dispatch.`,
  ];

  return {
    no: page.pageNumber * 10 + idx + 1,
    id: ns.id,
    kicker: ns.tag || page.beat,
    headline: ns.headline,
    standfirst: ns.subhead || ns.summary,
    byline: ns.source,
    dateline: `PAGE 0${page.pageNumber} · ${page.beat.toUpperCase()}`,
    readTime: ns.readTime || '5 min',
    url: ns.sourceUrl,
    photo: '',
    photoCaption: `${page.beat} · Verified Source`,
    body: paragraphs,
    pullQuote: ns.subhead || ns.summary,
    sources: ns.evidence,
    timeline: [
      {
        when: ns.evidence[0]?.date || 'Verified Record',
        title: ns.evidence[0]?.title || ns.headline,
        body: ns.summary,
      },
    ],
    tags: [page.beat, ns.tag || 'Verified'],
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
              SPONSOR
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
          <span className="truncate">{box.meta || 'Open'}</span>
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
  companionSection,
}) => {
  const padded = String(page.pageNumber).padStart(2, '0');
  // Enforce verified-only news (must carry sourceUrl + evidence)
  const verifiedStories = page.stories.filter(
    (s) => Boolean(s.sourceUrl && s.evidence && s.evidence.length > 0)
  );
  const lead = verifiedStories.find((s) => s.isLead) || verifiedStories[0];
  const secondary = verifiedStories.filter((s) => s.id !== lead?.id);
  const notices = page.classifieds.slice(0, page.maxBoxes);
  const isOpportunities = page.mode === 'opportunities-signals';

  return (
    <>
      <div className="miranda-folio-divider">
        <span>THE DAILY CIRCUIT · VOL. XXIV</span>
        <div className="miranda-folio-divider__center">
          <span className="miranda-folio-divider__pill">PAGE {padded}</span>
          <span>{page.beat.toUpperCase()}</span>
        </div>
        <span>SECTION {sectionCode}</span>
      </div>

      <section id={`page-${padded}`} className="miranda-page-section">
        <div className="miranda-page-edge-tag">{edgeTag}</div>

        <div className="miranda-section-header">
          <div>
            <h2>{page.beat.toUpperCase()}</h2>
          </div>
          <span className="miranda-section-meta">
            VERIFIED EDITION · {page.beat.toUpperCase()}
          </span>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main News Columns */}
            <div
              className={`${
                isOpportunities ? 'lg:col-span-7' : 'lg:col-span-8'
              } space-y-5 lg:pr-5 lg:border-r border-black/15`}
            >
              {lead && (
                <article
                  onClick={() => onReadStory(toReaderStory(lead, page, 0))}
                  className="pb-5 border-b border-black/20 cursor-pointer group"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#B91C1C] font-bold mb-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                      {lead.tag || 'VERIFIED REPORT'}
                    </span>
                    <span className="text-black/55 inline-flex items-center gap-2">
                      <span>{lead.evidence.length} Evidence</span>
                      {lead.readTime && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {lead.readTime}
                        </span>
                      )}
                    </span>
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
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-wider">
                    <a
                      href={lead.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-black/65 hover:text-[#B91C1C] inline-flex items-center gap-1 underline underline-offset-2"
                    >
                      {lead.source} <ArrowUpRight className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReadStory(toReaderStory(lead, page, 0));
                      }}
                      className="px-3 py-1 bg-[#141416] text-[#FAF7F1] hover:bg-[#B91C1C] transition cursor-pointer font-bold"
                    >
                      Read Full Story &amp; Evidence →
                    </button>
                  </div>
                </article>
              )}

              {secondary.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {secondary.map((st, idx) => (
                    <article
                      key={st.id}
                      onClick={() => onReadStory(toReaderStory(st, page, idx + 1))}
                      className="cursor-pointer group flex flex-col justify-between gap-3 pb-4 border-b border-black/15 md:border-b-0 md:pr-4 md:border-r last:border-r-0"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#B91C1C] font-bold mb-1">
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                            {st.tag || 'VERIFIED'}
                          </span>
                          {st.readTime && <span className="text-black/50">{st.readTime}</span>}
                        </div>
                        <h4 className="font-serif text-[19px] leading-snug font-semibold text-[#141416] group-hover:text-[#B91C1C] transition-colors">
                          {st.headline}
                        </h4>
                        <p className="text-[13px] leading-relaxed text-[#44403C] mt-1.5">
                          {st.summary}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 font-mono text-[9.5px]">
                        <a
                          href={st.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-black/60 hover:text-[#B91C1C] inline-flex items-center gap-0.5 underline underline-offset-2 truncate max-w-[170px]"
                        >
                          {st.source} <ArrowUpRight className="w-3 h-3 shrink-0" />
                        </a>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onReadStory(toReaderStory(st, page, idx + 1));
                          }}
                          className="font-bold text-[#141416] hover:text-[#B91C1C] cursor-pointer"
                        >
                          Read →
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Right Rail: Print Notices / Classifieds / Spotlights */}
            <aside className={`${isOpportunities ? 'lg:col-span-5' : 'lg:col-span-4'} space-y-3.5`}>
              {isOpportunities ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {notices.map((box) => (
                    <ClassifiedMicroCard key={box.id} box={box} />
                  ))}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {notices.map((box) => (
                    <ClassifiedMicroCard key={box.id} box={box} />
                  ))}
                </div>
              )}
            </aside>
          </div>

          {/* Organic Companion Strip (Top GitHub Repos, Best Models, GPU Weather, Post-Mortem, Evidence Desk) */}
          {companionSection && (
            <div className="pt-4 border-t border-black/20">{companionSection}</div>
          )}
        </div>
      </section>
    </>
  );
};
