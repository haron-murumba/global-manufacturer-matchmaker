import Link from "next/link";
import styles from "./help.module.css";

const topics = [
  {
    number: "01",
    title: "Create a sourcing project",
    description:
      "Start by entering your product name, intended use, quantity, material, manufacturing process and delivery requirements. Review your brief carefully before confirming it.",
    link: "/projects/new",
    linkText: "Create a project",
  },
  {
    number: "02",
    title: "Upload product files",
    description:
      "You can provide supported CAD or PDF files as part of your project brief. GMM stores these files securely. Uploading a file does not automatically extract or verify its geometry or technical measurements, so review and enter important specifications yourself.",
    link: "/projects",
    linkText: "View my projects",
  },
  {
    number: "03",
    title: "Understand manufacturer matching",
    description:
      "Matching compares project requirements with manufacturer information such as process, material, production capability, minimum order quantity and verification status. A match score is an initial compatibility indicator, not a guarantee of manufacturing suitability.",
    link: "/manufacturers",
    linkText: "Explore manufacturers",
  },
  {
    number: "04",
    title: "Create and send an RFQ",
    description:
      "Choose eligible manufacturers for your project, review the supplier disclosure information and grant consent before sending an RFQ. Only the information described in the disclosure is shared.",
    link: "/customer/rfq",
    linkText: "Open RFQ Manager",
  },
  {
    number: "05",
    title: "Track quotations and responses",
    description:
      "Follow RFQ response statuses and review quotations submitted by suppliers. Compare the actual submitted prices, quantities, lead times and other available terms before making a decision.",
    link: "/response-tracking",
    linkText: "Track responses",
  },
  {
    number: "06",
    title: "Review your sourcing report",
    description:
      "Open the report associated with your RFQ to review the project brief, invited suppliers, received quotations, award status and outstanding limitations. The report only displays information actually recorded in GMM.",
    link: "/customer/rfq",
    linkText: "View RFQ reports",
  },
];

export default function HelpPage() {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/dashboard" className={styles.backLink}>
          ← Back to dashboard
        </Link>

        <header className={styles.hero}>
          <span className={styles.eyebrow}>GMM CUSTOMER SUPPORT</span>
          <h1>How can we help you?</h1>
          <p>
            Find guidance for managing your manufacturing projects, connecting
            with suppliers and reviewing quotations.
          </p>
          <div className={styles.heroActions}>
            <Link href="/projects/new" className={styles.primaryButton}>
              Start a project
            </Link>
            <Link href="/customer/rfq" className={styles.secondaryButton}>
              Go to RFQ Manager
            </Link>
          </div>
        </header>

        <section className={styles.section}>
          <div className={styles.sectionHeading}>
            <span className={styles.eyebrow}>CUSTOMER GUIDE</span>
            <h2>Using Global Manufacturer Matchmaker</h2>
            <p>Follow these guides through the main stages of your sourcing journey.</p>
          </div>

          <div className={styles.grid}>
            {topics.map((topic) => (
              <article className={styles.topic} key={topic.number}>
                <span className={styles.number}>{topic.number}</span>
                <h3>{topic.title}</h3>
                <p>{topic.description}</p>
                <Link href={topic.link}>{topic.linkText} →</Link>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.notice}>
          <div>
            <span className={styles.eyebrow}>IMPORTANT</span>
            <h2>Understand what GMM verifies</h2>
            <p>
              Manufacturer information and capabilities may include
              self-reported details and submitted documents. An approved
              verification status does not automatically mean that every
              capability, certification, facility or production claim has
              been independently audited. Always review the available
              evidence and clarify critical requirements before placing an
              order.
            </p>
          </div>
        </section>

        <footer className={styles.footer}>
          <div>
            <h2>Ready to continue?</h2>
            <p>Return to your workspace to manage your sourcing activity.</p>
          </div>
          <Link href="/dashboard" className={styles.primaryButton}>
            Return to dashboard
          </Link>
        </footer>
      </div>
    </main>
  );
}

