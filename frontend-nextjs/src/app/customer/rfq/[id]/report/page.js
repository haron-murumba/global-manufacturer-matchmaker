"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getCustomerRFQs } from "@/lib/api";
const EMPTY_QUOTATIONS = [];

function formatDate(value) {
  if (!value) return "Not specified";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not specified";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatLocalDate(value) {
  if (!value) return "Not specified";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not specified";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatMoney(value, currency = "USD") {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Not provided";

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function getTotal(quote, quantity) {
  if (quote.totalPrice !== undefined && quote.totalPrice !== null) {
    const total = Number(quote.totalPrice);
    return Number.isFinite(total) ? total : null;
  }

  if (quote.unitPrice === undefined || quote.unitPrice === null) {
    return null;
  }

  const total = Number(quote.unitPrice) * Number(quantity || 0);
  return Number.isFinite(total) ? total : null;
}

function Field({ label, value }) {
  return (
    <div className="field">
      <span>{label}</span>
      <strong>{value || "Not specified"}</strong>
    </div>
  );
}

export default function CustomerSourcingReportPage() {
  const params = useParams();
  const router = useRouter();

  const [rfq, setRfq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const rfqId = params?.id;

  useEffect(() => {
    let active = true;

    async function loadReport() {
      const token = localStorage.getItem("customerToken");

      if (!token) {
        router.push("/login");
        return;
      }

      if (!rfqId) return;

      try {
        setLoading(true);
        setError("");

        const result = await getCustomerRFQs(token);
        const records = result.rfqs || [];
        const found = records.find(
          (item) => String(item._id) === String(rfqId)
        );

        if (!active) return;

        if (!found) {
          setError("This sourcing report could not be found in your account.");
          return;
        }

        setRfq(found);
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load the sourcing report.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReport();

    return () => {
      active = false;
    };
  }, [rfqId, router]);

  const quotations = rfq?.quotations || EMPTY_QUOTATIONS;

  const submitted = useMemo(
    () => quotations.filter((item) => item.status === "Submitted"),
    [quotations]
  );

  const pending = quotations.filter((item) => item.status === "Pending");
  const declined = quotations.filter((item) => item.status === "Declined");

  const currencies = [
    ...new Set(
      submitted.map((item) =>
        String(item.currency || rfq?.currency || "USD").toUpperCase()
      )
    ),
  ];

  const mixedCurrencies = currencies.length > 1;

  const comparedQuotes = useMemo(() => {
    const quotes = [...submitted];

    if (currencies.length <= 1) {
      quotes.sort((a, b) => {
        const aTotal = getTotal(a, rfq?.quantity);
        const bTotal = getTotal(b, rfq?.quantity);

        if (aTotal === null) return 1;
        if (bTotal === null) return -1;
        return aTotal - bTotal;
      });
    }

    return quotes;
  }, [submitted, currencies.length, rfq?.quantity]);

  const missingRequirements = rfq
    ? [
        ["Intended use", rfq.intendedUse],
        ["Material grade", rfq.materialGrade],
        ["Packaging requirements", rfq.packagingRequirements],
        ["Target market", rfq.targetMarket],
        ["Delivery location", rfq.deliveryLocation],
        ["Required delivery date", rfq.requiredDeliveryDate],
        ["Additional specifications", rfq.specifications],
      ].filter(([, value]) => !String(value || "").trim())
    : [];

  if (loading) {
    return <main className="report-shell"><p>Preparing your sourcing report...</p></main>;
  }

  if (error || !rfq) {
    return (
      <main className="report-shell">
        <Link href="/customer/rfq" className="back-link">← Back to RFQ Manager</Link>
        <div className="notice error">{error || "Report unavailable."}</div>
      </main>
    );
  }

  const project = rfq.project || {};
  const selected = rfq.selectedManufacturer;
  const generatedAt = new Date();

  return (
    <main className="report-shell">
      <div className="report-toolbar no-print">
        <Link href="/customer/rfq" className="back-link">← Back to RFQ Manager</Link>
        <button onClick={() => window.print()} className="print-button">
          Print / Save as PDF
        </button>
      </div>

      <article className="report-document">
        <header className="report-header">
          <div>
            <p className="eyebrow">GLOBAL MANUFACTURER MATCHMAKER</p>
            <h1>Product Sourcing Report</h1>
            <p className="subtitle">
              Supplier outreach, quotation review and sourcing decision record
            </p>
          </div>
          <div className="report-status">
            <span>RFQ STATUS</span>
            <strong>{rfq.status || "Unknown"}</strong>
          </div>
        </header>

        <section className="report-meta">
          <div><span>Report reference</span><strong>{String(rfq._id)}</strong></div>
          <div><span>RFQ created</span><strong>{formatDate(rfq.createdAt)}</strong></div>
          <div><span>Report generated</span><strong>{formatLocalDate(generatedAt)}</strong></div>
        </section>

        <section className="report-section">
          <h2>1. Executive summary</h2>
          <p>
            This report records the supplier invitations and quotation
            responses associated with this GMM sourcing request. It reflects
            the information currently stored in the RFQ record at the time
            this report is generated.
          </p>

          <div className="metric-grid">
            <div><strong>{quotations.length}</strong><span>Invited suppliers</span></div>
            <div><strong>{submitted.length}</strong><span>Submitted quotations</span></div>
            <div><strong>{pending.length}</strong><span>Pending responses</span></div>
            <div><strong>{declined.length}</strong><span>Declined invitations</span></div>
          </div>

          {selected ? (
            <div className="decision-banner">
              <strong>Recorded award decision</strong>
              <p>
                {selected.companyName}
                {selected.city || selected.country
                  ? ` — ${[selected.city, selected.country].filter(Boolean).join(", ")}`
                  : ""}
              </p>
              <span>Award recorded: {formatDate(rfq.awardedAt)}</span>
            </div>
          ) : (
            <div className="notice">
              No supplier award is recorded for this RFQ.
            </div>
          )}
        </section>

        <section className="report-section">
          <h2>2. Product brief and requirements</h2>
          <div className="fields-grid">
            <Field label="Product" value={project.productName} />
            <Field label="Order quantity" value={Number(rfq.quantity || 0).toLocaleString()} />
            <Field label="Material" value={rfq.material || project.material} />
            <Field label="Manufacturing process" value={rfq.process || project.process} />
            <Field label="Intended use" value={rfq.intendedUse} />
            <Field label="Material grade" value={rfq.materialGrade} />
            <Field label="Packaging requirements" value={rfq.packagingRequirements} />
            <Field label="Target market" value={rfq.targetMarket} />
            <Field label="Delivery location" value={rfq.deliveryLocation} />
            <Field label="Required delivery date" value={formatDate(rfq.requiredDeliveryDate)} />
            <Field label="Quotation deadline" value={formatDate(rfq.quotationDeadline)} />
            <Field label="Delivery deadline" value={formatDate(rfq.deliveryDeadline)} />
            <Field label="RFQ currency" value={rfq.currency} />
          </div>

          {rfq.specifications && (
            <div className="long-field">
              <span>Additional specifications</span>
              <p>{rfq.specifications}</p>
            </div>
          )}

          {missingRequirements.length > 0 && (
            <div className="notice warning">
              <strong>Information not recorded in this RFQ</strong>
              <ul>
                {missingRequirements.map(([label]) => <li key={label}>{label}</li>)}
              </ul>
              Missing information is not assumed or automatically inferred.
            </div>
          )}
        </section>

        <section className="report-section">
          <h2>3. Supplier outreach and response record</h2>
          <p className="section-intro">
            The following companies are the manufacturers assigned to this
            RFQ in GMM. This table records application invitations and their
            response statuses; it does not represent outreach outside this
            platform.
          </p>

          {quotations.length === 0 ? (
            <p>No supplier invitations are recorded.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Manufacturer</th><th>Location</th><th>Response status</th></tr>
                </thead>
                <tbody>
                  {quotations.map((item, index) => {
                    const manufacturer = item.manufacturer || {};
                    return (
                      <tr key={item._id || manufacturer._id || index}>
                        <td>{manufacturer.companyName || "Manufacturer name unavailable"}</td>
                        <td>{[manufacturer.city, manufacturer.country].filter(Boolean).join(", ") || "Not provided"}</td>
                        <td>{item.status || "Unknown"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="report-section">
          <h2>4. Submitted quotation comparison</h2>

          {submitted.length === 0 ? (
            <div className="notice">
              No submitted supplier quotations are currently recorded.
              Pending invitations and declined responses are not treated as quotes.
            </div>
          ) : (
            <>
              {mixedCurrencies && (
                <div className="notice warning">
                  Submitted quotations use different currencies ({currencies.join(", ")}).
                  Their prices are shown separately and are not ranked or converted.
                </div>
              )}

              {!mixedCurrencies && (
                <p className="section-intro">
                  Prices are shown in {currencies[0]}. Lower totals are displayed
                  first where comparable totals are available. Price alone does
                  not establish overall supplier suitability.
                </p>
              )}

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Supplier</th>
                      <th>Currency</th>
                      <th>Unit price</th>
                      <th>Total price</th>
                      <th>Lead time</th>
                      <th>Payment terms</th>
                      <th>Decision</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparedQuotes.map((quote, index) => {
                      const manufacturer = quote.manufacturer || {};
                      const currency = quote.currency || rfq.currency || "USD";
                      const total = getTotal(quote, rfq.quantity);
                      const awarded = selected &&
                        String(selected._id) === String(manufacturer._id);

                      return (
                        <tr key={quote._id || manufacturer._id || index}>
                          <td>{manufacturer.companyName || "Manufacturer unavailable"}</td>
                          <td>{currency}</td>
                          <td>{formatMoney(quote.unitPrice, currency)}</td>
                          <td>{total === null ? "Not provided" : formatMoney(total, currency)}</td>
                          <td>{quote.leadTime || "Not provided"}</td>
                          <td>{quote.paymentTerms || "Not provided"}</td>
                          <td>{awarded ? "Awarded" : selected ? "Not selected" : "No award recorded"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <p className="disclaimer">
            Supplier quotations are supplier-provided offers, not independently
            audited prices. They do not establish final landed cost. Freight,
            insurance, duties, taxes, customs, tooling, samples and other
            additional charges may not be included unless explicitly stated
            in the supplier quotation.
          </p>
        </section>

        <section className="report-section">
          <h2>5. Sourcing assessment and limitations</h2>
          <ul className="assessment-list">
            <li>
              This report reflects the RFQ and quotation records available
              in GMM when the report was generated.
            </li>
            <li>
              Manufacturer invitations are not proof of factory audits,
              independent capability validation or production capacity.
            </li>
            <li>
              This RFQ record does not contain a historical snapshot of
              manufacturer verification evidence. Confirm current verification
              status and supporting documents before making a commitment.
            </li>
            <li>
              Product CAD geometry is not automatically extracted or analysed
              by this report. Engineering interpretation is limited to
              information actually reviewed and recorded.
            </li>
            <li>
              Supplier responses, prices, lead times and payment terms remain
              subject to supplier confirmation and contract.
            </li>
            <li>
              An RFQ award records a customer selection. It does not mean
              production has started or that delivery is guaranteed.
            </li>
          </ul>

          <h3>Items outside this report unless separately agreed</h3>
          <p>
            Tooling and moulds, samples, laboratory testing, factory audits,
            inspections, translation, freight, customs clearance, duties,
            taxes, production management, supplier deposits and legal or
            regulatory advice.
          </p>
        </section>

        <section className="report-section">
          <h2>6. Recommended next steps</h2>
          <ol className="next-steps">
            <li>Clarify any missing product or delivery requirements.</li>
            <li>Request outstanding supplier responses where appropriate.</li>
            <li>Confirm quotation validity, scope, currency and excluded charges directly with suppliers.</li>
            <li>Conduct independent verification and due diligence appropriate to the order risk.</li>
            <li>Agree samples, quality criteria, payment protections and contractual terms before production.</li>
          </ol>
        </section>

        <footer className="report-footer">
          <strong>Global Manufacturer Matchmaker</strong>
          <p>
            Customer sourcing record · Generated from live RFQ data ·
            Not a guarantee of supplier performance, final cost or delivery.
          </p>
        </footer>
      </article>

      <style jsx>{`
        .report-shell {
          min-height: 100vh;
          padding: 30px 20px 60px;
          background: #080f1b;
          color: #e5edf8;
        }
        .report-document {
          max-width: 1050px;
          margin: 24px auto;
          padding: 48px;
          background: #111c2c;
          border: 1px solid #26364b;
          border-radius: 14px;
        }
        .report-toolbar {
          max-width: 1050px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
        }
        .back-link { color: #8bb9ff; text-decoration: none; font-size: 13px; }
        .print-button {
          border: 0;
          border-radius: 8px;
          padding: 11px 17px;
          color: #08111e;
          background: #9bc5ff;
          font-weight: 750;
          cursor: pointer;
        }
        .report-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 24px;
          padding-bottom: 28px;
          border-bottom: 1px solid #34445a;
        }
        .eyebrow { color: #8bb9ff; font-size: 10px; font-weight: 800; letter-spacing: 1.6px; }
        h1 { margin: 8px 0; font-size: clamp(27px, 4vw, 38px); }
        .subtitle, .section-intro { color: #a9b8cb; line-height: 1.7; font-size: 13px; }
        .report-status { min-width: 120px; padding: 13px; border: 1px solid #34445a; border-radius: 9px; }
        .report-status span, .report-meta span, .field span, .long-field span {
          display: block; color: #91a3ba; font-size: 10px; text-transform: uppercase; letter-spacing: .6px;
        }
        .report-status strong { display: block; margin-top: 6px; }
        .report-meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; padding: 22px 0; border-bottom: 1px solid #34445a; }
        .report-meta strong { display: block; margin-top: 6px; font-size: 12px; overflow-wrap: anywhere; }
        .report-section { padding: 25px 0; border-bottom: 1px solid #34445a; }
        .report-section h2 { margin: 0 0 15px; font-size: 18px; }
        .report-section h3 { margin: 20px 0 8px; font-size: 14px; }
        .report-section p, .report-section li { font-size: 12px; line-height: 1.8; color: #c1ccda; }
        .metric-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 20px; }
        .metric-grid div { padding: 15px; background: #19283b; border: 1px solid #34445a; border-radius: 8px; }
        .metric-grid strong { display: block; font-size: 24px; }
        .metric-grid span { color: #9eafc4; font-size: 11px; }
        .decision-banner, .notice { margin-top: 16px; padding: 14px 16px; border-radius: 8px; background: #19283b; border: 1px solid #40546c; }
        .decision-banner p { margin: 5px 0; font-weight: 700; }
        .decision-banner span { color: #a9b8cb; font-size: 11px; }
        .notice { color: #c5d1e0; font-size: 12px; line-height: 1.7; }
        .notice.warning { border-color: #8b713d; }
        .notice.error { border-color: #9a4c55; }
        .notice ul { margin: 8px 0; padding-left: 20px; }
        .fields-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
        :global(.field) {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 6px;
          min-width: 0;
          padding: 10px 12px;
          border: 1px solid #26364b;
          border-radius: 7px;
          background: #142236;
        }
        :global(.field span) {
          display: block;
          margin: 0;
          line-height: 1.4;
        }
        :global(.field strong) {
          display: block;
          margin: 0;
          font-size: 12px;
          line-height: 1.6;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }
        .long-field { margin-top: 18px; padding-top: 16px; border-top: 1px solid #34445a; }
        .long-field p { white-space: pre-wrap; }
        .table-wrap { width: 100%; overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th, td { text-align: left; padding: 11px 9px; border-bottom: 1px solid #34445a; vertical-align: top; }
        th { color: #9db0c8; font-weight: 700; }
        td { color: #d3ddeb; }
        .disclaimer { margin-top: 15px; padding: 13px; background: #19283b; border-radius: 7px; }
        .assessment-list, .next-steps { padding-left: 20px; }
        .assessment-list li, .next-steps li { margin-bottom: 8px; }
        .report-footer { padding-top: 24px; text-align: center; }
        .report-footer p { color: #91a3ba; font-size: 10px; line-height: 1.6; }
        @media (max-width: 650px) {
          .report-shell { padding: 18px 10px 35px; }
          .report-document { padding: 22px 16px; }
          .report-header { flex-direction: column; }
          .report-meta, .fields-grid { grid-template-columns: 1fr 1fr; }
          .metric-grid { grid-template-columns: 1fr 1fr; }
          .report-toolbar { align-items: flex-start; }
        }
        @media print {
          :global(html), :global(body) { background: #fff !important; }
          .report-shell { padding: 0; background: #fff !important; color: #111 !important; }
          .report-document { max-width: none; margin: 0; padding: 12mm; border: 0; border-radius: 0; background: #fff !important; color: #111 !important; }
          .no-print { display: none !important; }
          .report-header, .report-meta, .report-section { border-color: #ccc !important; }
          .report-section p, .report-section li, td, .decision-banner p { color: #222 !important; }
          :global(.field) { background: #fff !important; border-color: #ddd !important; }
          :global(.field strong) { color: #222 !important; }
          :global(.field span) { color: #444 !important; }
          .eyebrow, .report-status span, .report-meta span, .long-field span, th { color: #444 !important; }
          .report-status, .metric-grid div, .decision-banner, .notice, .disclaimer { background: #f4f6f8 !important; border-color: #ccc !important; color: #222 !important; }
          .metric-grid span, .decision-banner span, .report-footer p { color: #444 !important; }
          .report-section { break-inside: auto; }
          tr, .metric-grid div, .decision-banner { break-inside: avoid; }
          table { font-size: 9pt; }
          th, td { border-color: #ccc !important; }
          .report-footer { break-inside: avoid; }
        }
      `}</style>
    </main>
  );
}
