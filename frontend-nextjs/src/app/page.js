import Link from "next/link";
import Image from "next/image";
import { getPublicHomepageContent } from "@/lib/api";
import {
  ClipboardList,
  Factory,
  FileCheck,
  ShieldCheck,
  Target,
  MessagesSquare,
  Scale,
  UserRound,
  Building2,
  BarChart3,
} from "lucide-react";
import styles from "./landing.module.css";

const steps = [
  {
    number: "01",
    Icon: ClipboardList,
    title: "Submit Your Product",
    description:
      "Upload your product specifications and CAD files. Tell us about your materials, processes and production requirements.",
  },
  {
    number: "02",
    Icon: Factory,
    title: "Find Matching Manufacturers",
    description:
      "GMM evaluates your requirements and connects your project with manufacturers that match your production needs.",
  },
  {
    number: "03",
    Icon: FileCheck,
    title: "Compare Quotes & Choose",
    description:
      "Request quotations, review supplier responses and compare offers to make informed sourcing decisions.",
  },
];

const benefits = [
  {
    Icon: ShieldCheck,
    title: "Verified Manufacturers",
    description: "Connect with manufacturers reviewed through our verification process.",
  },
  {
    Icon: Target,
    title: "Smarter Matching",
    description: "Find potential manufacturing partners based on your project requirements.",
  },
  {
    Icon: MessagesSquare,
    title: "Centralized RFQs",
    description: "Manage quotation requests and supplier responses in one workspace.",
  },
  {
    Icon: Scale,
    title: "Clearer Decisions",
    description: "Compare supplier quotations and make more informed sourcing choices.",
  },
];

const faqs = [
  {
    question: "What is Global Manufacturer Matchmaker?",
    answer:
      "GMM helps businesses find potential manufacturing partners by matching product requirements with manufacturer capabilities.",
  },
  {
    question: "How do I find a suitable manufacturer?",
    answer:
      "Create a sourcing project, provide your product specifications, material, manufacturing process and quantity. GMM evaluates manufacturers against your requirements.",
  },
  {
    question: "Can I upload CAD files?",
    answer:
      "Yes. You can securely attach supported STEP, STP, IGES, IGS and PDF files. You also provide product details such as materials, manufacturing process and order quantity. Uploading a file does not currently mean GMM automatically extracts or analyses its geometry.",
  },
  {
    question: "Are manufacturers verified?",
    answer:
      "Manufacturers submit a company application with their business and production details. The GMM team reviews each application. Approved manufacturers receive verified status and instructions to activate supplier access.",
  },
  {
    question: "Can I request and compare quotations?",
    answer:
      "GMM supports RFQ management, supplier quotation submissions, response tracking and quotation comparison. Administrators can review submitted offers and record a supplier award.",
  },
  {
    question: "How do manufacturers join GMM?",
    answer:
      "Manufacturers can apply from the Manufacturers page by selecting Apply as a Manufacturing Partner and submitting their company profile and supporting information. The GMM team reviews the application before supplier access is approved.",
  },
];

export default async function HomePage() {
  let cmsContent = null;

  try {
    const response = await getPublicHomepageContent();
    cmsContent = response?.content || null;
  } catch (error) {
    if (!error.message?.includes("Homepage content has not been published yet.")) {
      console.error("Published homepage CMS content unavailable:", error.message);
    }
  }

  const navigationItems = cmsContent?.navigation?.items;
  return (
    <main className={styles.page} id="home">
      <header className={styles.header}>
        <Link href="/" className={styles.brand} aria-label="GMM Home">
          <span className={styles.brandIcon}>G</span>
          <span>
            <span className={styles.brandName}>GMM</span>
            <span className={styles.brandSub}>
              GLOBAL MANUFACTURER MATCHMAKER
            </span>
          </span>
        </Link>

        <nav className={styles.nav} aria-label="Main navigation">
          {navigationItems?.length ? (
            navigationItems.slice(0, 6).map((item, index) =>
              item.href?.startsWith("/") ? (
                <Link href={item.href} key={`${item.title}-${index}`}>
                  {item.title}
                </Link>
              ) : (
                <a href={item.href} key={`${item.title}-${index}`}>
                  {item.title}
                </a>
              )
            )
          ) : (
            <>
              <a href="#home">Home</a>
              <a href="#how-it-works">How It Works</a>
              <Link href="/manufacturers">Manufacturers</Link>
              <Link href="/supplier/login">Supplier Login</Link>
              <a href="#capabilities">Capabilities</a>
              <a href="#faq">FAQ</a>
            </>
          )}
        </nav>

        <div className={styles.headerActions}>
          <Link href="/login" className={styles.signIn}>
            Sign In
          </Link>
          <Link href="#account-types" className={styles.primaryButton}>
            Get Started
          </Link>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>
            {cmsContent?.hero?.eyebrow || "YOUR GLOBAL SOURCING PARTNER"}
          </span>

          <h1 className={styles.heroTitle}>
            {cmsContent?.hero?.titleLine1 || "Connect."}
            <span>{cmsContent?.hero?.titleLine2 || "Source. Grow."}</span>
          </h1>

          <p className={styles.heroDescription}>
            {cmsContent?.hero?.description ||
              "Move from product design to manufacturing sourcing with one organized workspace. Share CAD files and product requirements, discover potential manufacturing partners, manage RFQs and compare supplier quotations."}
          </p>

          <div className={styles.heroActions}>
            {(() => {
              const href = cmsContent?.hero?.primaryCtaHref || "#account-types";
              const label = cmsContent?.hero?.primaryCtaLabel || "Choose Your Account →";
              return href.startsWith("/") ? (
                <Link href={href} className={styles.primaryButton}>{label}</Link>
              ) : (
                <a href={href} className={styles.primaryButton}>{label}</a>
              );
            })()}
            {(() => {
              const href = cmsContent?.hero?.secondaryCtaHref || "#how-it-works";
              const label = cmsContent?.hero?.secondaryCtaLabel || "Discover How It Works";
              return href.startsWith("/") ? (
                <Link href={href} className={styles.secondaryButton}>{label}</Link>
              ) : (
                <a href={href} className={styles.secondaryButton}>{label}</a>
              );
            })()}
          </div>

          <div className={styles.heroTrust}>
            {(cmsContent?.hero?.trustIndicators?.length
              ? cmsContent.hero.trustIndicators.slice(0, 3)
              : [
                  { title: "Verified Manufacturers" },
                  { title: "Smart Matching" },
                  { title: "Transparent Process" },
                ]
            ).map((item, index) => {
              const TrustIcon = [ShieldCheck, Target, BarChart3][index];
              return (
                <div key={`${item.title}-${index}`}>
                  <TrustIcon size={20} />
                  <span>{item.title}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.heroVisual}>
          <Image
            src="/gmm-hero-original.jpg"
            alt="Industrial robotic arm operating on a modern manufacturing production line"
            fill
            priority
            sizes="(max-width: 760px) 100vw, 50vw"
            className={styles.heroImage}
          />
          <div className={styles.imageOverlay} />
        </div>
      </section>

      <section className={styles.accountTypesSection} id="account-types">
        <div className={styles.accountTypesIntro}>
          <span className={styles.eyebrow}>GET STARTED WITH GMM</span>
          <h2>{cmsContent?.accountTypes?.heading || "How would you like to use GMM?"}</h2>
          <p>
            {cmsContent?.accountTypes?.subtitle ||
              "Choose the account that matches your role. Customers and manufacturers have separate registration and workspaces."}
          </p>
        </div>

        <div className={styles.accountTypesGrid}>
          {(cmsContent?.accountTypes?.items?.length
            ? cmsContent.accountTypes.items.slice(0, 2)
            : [
                {
                  title: "I'm a Customer",
                  description: "Find suitable manufacturing partners, create sourcing projects, upload technical documents and manage quotation requests.",
                  label: "Create Customer Account →",
                  href: "/register",
                  note: "For businesses looking to manufacture products",
                },
                {
                  title: "I'm a Manufacturer",
                  description: "Submit your company profile, manufacturing processes, materials, production capabilities and supporting documents for verification.",
                  label: "Apply as a Manufacturing Partner →",
                  href: "/manufacturers",
                  note: "Applications are reviewed before supplier access is approved",
                },
              ]
          ).map((item, index) => {
            const AccountIcon = index === 0 ? UserRound : Building2;
            const href = item.href || (index === 0 ? "/register" : "/manufacturers");
            return (
              <article className={styles.accountTypeCard} key={`${item.title}-${index}`}>
                <span className={styles.accountTypeIcon}>
                  <AccountIcon size={20} strokeWidth={1.8} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                {href.startsWith("/") ? (
                  <Link href={href} className={styles.accountTypeButton}>
                    {item.label || "Learn More →"}
                  </Link>
                ) : (
                  <a href={href} className={styles.accountTypeButton}>
                    {item.label || "Learn More →"}
                  </a>
                )}
                <span className={styles.accountTypeNote}>{item.note}</span>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.section} id="how-it-works">
        <h2 className={styles.sectionHeading}>
          {cmsContent?.howItWorks?.heading || "How GMM Works"}
        </h2>
        <p className={styles.sectionSubtitle}>
          {cmsContent?.howItWorks?.subtitle ||
            "A straightforward path from product requirements to manufacturing partners."}
        </p>

        <div className={styles.steps}>
          {(cmsContent?.howItWorks?.items?.length
            ? cmsContent.howItWorks.items.slice(0, 3)
            : steps
          ).map((step, index) => {
            const StepIcon = [ClipboardList, Factory, FileCheck][index] || FileCheck;
            return (
              <article className={styles.step} key={`${step.number || index}-${step.title}`}>
                <span className={styles.stepNumber}>{step.number || `0${index + 1}`}</span>
                <div>
                  <span className={styles.stepIcon}>
                    <StepIcon size={22} strokeWidth={1.8} />
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.benefitsSection} id="about">
        <h2 className={styles.sectionHeading}>
          {cmsContent?.benefits?.heading || "Manufacturing Sourcing, Simplified"}
        </h2>
        <p className={styles.sectionSubtitle}>
          {cmsContent?.benefits?.subtitle ||
            "Tools to help businesses discover and work with manufacturing partners."}
        </p>

        <div className={styles.benefits}>
          {(cmsContent?.benefits?.items?.length
            ? cmsContent.benefits.items.slice(0, 4)
            : benefits
          ).map((benefit, index) => {
            const BenefitIcon = [ShieldCheck, Target, MessagesSquare, Scale][index] || ShieldCheck;
            return (
              <article className={styles.benefit} key={`${benefit.title}-${index}`}>
                <span className={styles.benefitIcon}>
                  <BenefitIcon size={21} strokeWidth={1.8} />
                </span>
                <div>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.capabilitiesSection} id="capabilities">
        <div className={styles.capabilitiesIntro}>
          <span className={styles.eyebrow}>A MORE ORGANIZED SOURCING PROCESS</span>
          <h2 className={styles.sectionHeading}>
            {cmsContent?.capabilities?.heading ||
              "From Product Requirements to Supplier Decisions"}
          </h2>
          <p className={styles.sectionSubtitle}>
            {cmsContent?.capabilities?.subtitle ||
              "Bring the information manufacturers need into one structured sourcing workflow."}
          </p>
        </div>

        <div className={styles.capabilityGrid}>
          {(cmsContent?.capabilities?.items?.length
            ? cmsContent.capabilities.items.slice(0, 3)
            : [
                {
                  number: "01",
                  title: "CAD Files & Product Specifications",
                  description: "Attach supported STEP, STP, IGES, IGS or PDF files. Describe your product, category, material, manufacturing process and required production quantity.",
                  note: "Your files and project details stay together.",
                },
                {
                  number: "02",
                  title: "Global Manufacturer Sourcing",
                  description: "Organize manufacturer discovery around production requirements, capabilities and verification status, with a sourcing focus on manufacturers across Asia and Europe.",
                  note: "Actual matches depend on available supplier records.",
                },
                {
                  number: "03",
                  title: "RFQs & Quotation Comparison",
                  description: "Manage requests for quotation, track supplier responses, review submitted offers and compare quotations in one centralized workflow.",
                  note: "Keep supplier decisions connected to each project.",
                },
              ]
          ).map((item, index) => (
            <article className={styles.capabilityCard} key={`${item.title}-${index}`}>
              <span className={styles.capabilityNumber}>
                {item.number || `0${index + 1}`}
              </span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <span className={styles.capabilityNote}>{item.note}</span>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.sourcingSection}>
        <div className={styles.sourcingContent}>
          <span className={styles.eyebrow}>
            {cmsContent?.sourcing?.eyebrow || "BUILT AROUND YOUR PRODUCT"}
          </span>
          <h2>
            {cmsContent?.sourcing?.heading ||
              "Better product information. More useful manufacturer matches."}
          </h2>
          <p>
            {cmsContent?.sourcing?.description ||
              "A useful sourcing brief goes beyond a product name. Include production quantity, materials, manufacturing processes and technical requirements so potential suppliers can assess the project more effectively."}
          </p>
          {(() => {
            const href = cmsContent?.sourcing?.buttonHref || "/register";
            const label = cmsContent?.sourcing?.buttonLabel || "Create a Sourcing Project";
            return href.startsWith("/") ? (
              <Link href={href} className={styles.primaryButton}>
                {label} →
              </Link>
            ) : (
              <a href={href} className={styles.primaryButton}>
                {label} →
              </a>
            );
          })()}
        </div>
        <div className={styles.sourcingFacts}>
          {(cmsContent?.sourcing?.facts?.length
            ? cmsContent.sourcing.facts.slice(0, 3)
            : [
                {
                  title: "CAD & Documents",
                  description: "Attach technical files to your project.",
                },
                {
                  title: "Supplier Verification",
                  description: "Review manufacturer approval status.",
                },
                {
                  title: "Quotation Workflow",
                  description: "Track responses and compare submitted offers.",
                },
              ]
          ).map((fact, index) => (
            <div key={`${fact.title}-${index}`}>
              <strong>{fact.title}</strong>
              <span>{fact.description}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.businessModelSection}>
        <span className={styles.businessModelLabel}>
          {cmsContent?.businessModel?.label || "GMM BUSINESS PROPOSITION"}
        </span>
        <h2>
          {cmsContent?.businessModel?.heading ||
            "$1,200 proposed price per product sourcing project"}
        </h2>
        <p>
          {cmsContent?.businessModel?.description ||
            "GMM is developing a structured sourcing service that helps businesses identify suitable manufacturing partners, coordinate supplier quotations and compare available offers. The proposed $1,200 price is being evaluated through customer discovery and controlled pilot projects. Final pricing will depend on the agreed sourcing scope."}
        </p>
      </section>

      <section className={styles.faqSection} id="faq">
        <h2 className={styles.sectionHeading}>
          {cmsContent?.faqs?.heading || "Frequently Asked Questions"}
        </h2>

        <p className={styles.sectionSubtitle}>
          {cmsContent?.faqs?.subtitle ||
            "Everything you need to know about getting started with GMM."}
        </p>

        <div className={styles.faqList}>
          {(cmsContent?.faqs?.items?.length
            ? cmsContent.faqs.items
            : faqs
          ).map((faq, index) => (
            <details className={styles.faqItem} key={`${faq.question}-${index}`}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.cta}>
        <div>
          <h2>
            {cmsContent?.cta?.heading ||
              "Ready to find your manufacturing partner?"}
          </h2>
          <p>
            {cmsContent?.cta?.description ||
              "Start organizing your sourcing projects and discover potential manufacturing matches with GMM."}
          </p>
        </div>
        {(() => {
          const href = cmsContent?.cta?.buttonHref || "/register";
          const label = cmsContent?.cta?.buttonLabel || "Create Customer Account";
          return href.startsWith("/") ? (
            <Link href={href} className={styles.ctaButton}>
              {label} →
            </Link>
          ) : (
            <a href={href} className={styles.ctaButton}>
              {label} →
            </a>
          );
        })()}
      </section>

      <footer className={styles.footer}>
        <span>
          {cmsContent?.footer?.copyrightText ||
            "© 2026 Global Manufacturer Matchmaker. All rights reserved."}
        </span>
        <span>
          {(cmsContent?.footer?.links?.length
            ? cmsContent.footer.links
            : [
                { title: "Manufacturer Portal", href: "/supplier/login" },
                { title: "Dashboard", href: "/dashboard" },
              ]
          ).map((item, index) => (
            <span key={`${item.title}-${index}`}>
              {index > 0 ? " · " : ""}
              {item.href?.startsWith("/") ? (
                <Link href={item.href}>{item.title}</Link>
              ) : (
                <a href={item.href}>{item.title}</a>
              )}
            </span>
          ))}
        </span>
      </footer>
    </main>
  );
}