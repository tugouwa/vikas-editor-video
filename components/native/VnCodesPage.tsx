import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { Closing, FinderLink, CtaRow, DataTable, Faq, MediaCard, RichText, SectionHead, Steps, fmtDate } from "./bits";
import { AdSlot } from "./AdSlot";
import { VnQrCanvas } from "./VnQrCanvas";

type QrRowLike = { cells?: unknown; recordKey?: unknown; observedAt?: unknown; sourceUrl?: unknown };

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Real scannable QR cards: each canvas encodes that entry's verified VN
 * template share link, with the per-code verification date on top and the
 * honest "scan with the VN app" note. No text pseudo-codes anywhere on the
 * page — the settings table below carries the verified facts only. */
function QrCards({ rows }: { rows: QrRowLike[] }) {
  return (
    <>
      {/* One honest instruction for the whole grid, said once: these are live
       * QRs for the phone app; a desktop camera can't load them into VN. */}
      <p className="qr-hint">
        Every card below is a live, scannable QR — scan it with the VN app on
        your phone (in VN: Template → Scan) and the template page opens on the
        phone. A desktop camera can&apos;t load it into the app.
      </p>
      <div className="qr-grid">
        {rows.map((row) => {
          const style = Array.isArray(row.cells) && typeof row.cells[0] === "string" ? row.cells[0] : "";
          const date = str(row.observedAt);
          const href = str(row.sourceUrl);
          const key = str(row.recordKey) || style;
          return (
            <div className="qr-card" key={key} data-qr data-qr-code={key}>
              {date ? (
                <p className="qr-checked">
                  <time dateTime={date}>Checked {fmtDate(date)}</time>
                </p>
              ) : null}
              <h3 className="qr-style">{style}</h3>
              {href ? (
                <VnQrCanvas
                  value={href}
                  label={`QR code for ${style}. Scan it with the VN app to open ${hostOf(href)}.`}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function VnCodesPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
  const lastSec = sections[sections.length - 1];
  const bodySecs = lastSec?.id === "closing" ? sections.slice(0, -1) : sections;

  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main">
        <article>
        <section className="hero">
          <div className="container">
            <h1 className="display">{content.h1}</h1>
            <RichText text={content.heroText} className="lead muted" />
            <CtaRow ctas={content.ctas ?? []} t={t} quietAll />
          </div>
        </section>

        <FinderLink
          title="Verified VN code finder"
          line="The finder lives on the home page — pick a list, search, grab this week's entries."
          cta="Open the entry finder"
        />
        <div className="container">
          <AdSlot t={t} id="ad-vn-codes" />
        </div>

        {bodySecs.map((sec) => {
          if (sec.id === "code-list") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  {sec.items?.map((item, i) => (
                    <div className="panel" key={i}>
                      <h3>{item.title}</h3>
                      <RichText text={item.body} />
                    </div>
                  ))}
                  {sec.table ? (
                    <>
                      <QrCards rows={sec.table.rows as QrRowLike[]} />
                      <DataTable table={sec.table} t={t} />
                    </>
                  ) : null}
                </div>
              </section>
            );
          }
          if (sec.id === "how-to-scan") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container split">
                  <div>
                    <SectionHead section={sec} />
                    <Steps steps={sec.steps ?? []} />
                  </div>
                  <MediaCard image={{ src: "/images/vn-scan.png", alt: "A smartphone scanning a printed QR code on a green wall display; the camera app frames the code.", caption: "Scanning works exactly like this: VN's scanner reads the code, and the edit opens in the app." }} sealDate="2026-12-02" sealUid="mc" />
                </div>
              </section>
            );
          }
          if (sec.id === "export-steps") {
            return (
              <section id={sec.id} className="section" key={sec.id}>
                <div className="container">
                  <SectionHead section={sec} />
                  <Steps steps={sec.steps ?? []} />
                </div>
              </section>
            );
          }
          return (
            <section id={sec.id} className="section" key={sec.id}>
              <div className="container">
                <SectionHead section={sec} />
              </div>
            </section>
          );
        })}

        <Faq items={content.faq ?? []} heading={t.faqHeading} />

        {lastSec?.id === "closing" ? (
          <Closing
            id="closing"
            title={lastSec.title}
            body={lastSec.body || t.actionNote}
            actionLabel={t.closingCta}
            targetId="library"
          />
        ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
