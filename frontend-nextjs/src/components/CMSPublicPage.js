import Link from "next/link";
import styles from "./CMSPublicPage.module.css";
import ContactForm from "./ContactForm";
import { getPublicHomepageContent } from "@/lib/api";

function safeHref(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  const href = value.trim();

  if (href.startsWith("/") && !href.startsWith("//")) return href;

  try {
    const url = new URL(href);
    return ["http:", "https:"].includes(url.protocol) ? href : "";
  } catch {
    return "";
  }
}

function PageLink({ href, children, className }) {
  const safe = safeHref(href);
  if (!safe || !children) return null;

  if (safe.startsWith("/")) {
    return <Link className={className} href={safe}>{children}</Link>;
  }

  return (
    <a className={className} href={safe} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function SiteLink({ href, children, className }) {
  const normalizedHref =
    typeof href === "string" && href.startsWith("#")
      ? `/${href}`
      : href;

  return (
    <PageLink href={normalizedHref} className={className}>
      {children}
    </PageLink>
  );
}

function ImageBlock({ src, alt, className = "" }) {
  if (!safeHref(src)) return null;

  return (
    <div className={`${styles.imageFrame} ${className}`}>
      <img src={src} alt={alt || ""} />
    </div>
  );
}

function TextBody({ children }) {
  if (!children) return null;
  return <p className={styles.body}>{children}</p>;
}

function SectionHeading({ heading, subheading }) {
  if (!heading && !subheading) return null;

  return (
    <div className={styles.sectionHeading}>
      {heading && <h2>{heading}</h2>}
      {subheading && <p>{subheading}</p>}
    </div>
  );
}

function SectionItems({ items = [], type }) {
  if (!items.length) return null;

  return (
    <div className={`${styles.itemGrid} ${type === "team" ? styles.teamGrid : ""}`}>
      {items.map((item, index) => (
        <article className={styles.itemCard} key={`${item.title || item.label || "item"}-${index}`}>
          {item.imageUrl && (
            <ImageBlock src={item.imageUrl} alt={item.imageAlt || item.title} />
          )}

          {item.value && <strong className={styles.statValue}>{item.value}</strong>}
          {item.label && <span className={styles.itemLabel}>{item.label}</span>}
          {item.title && <h3>{item.title}</h3>}
          <TextBody>{item.description}</TextBody>

          {item.href && (
            <PageLink href={item.href} className={styles.textLink}>
              Learn more →
            </PageLink>
          )}
        </article>
      ))}
    </div>
  );
}

function MediaBlock({ section }) {
  const mediaUrl = safeHref(section.mediaUrl || section.imageUrl);
  if (!mediaUrl) return null;

  if (section.mediaType === "video") {
    return (
      <div className={styles.mediaFrame}>
        <video controls preload="metadata" aria-label={section.heading || "Page video"}>
          <source src={mediaUrl} />
          Your browser does not support video playback.
        </video>
      </div>
    );
  }

  return (
    <ImageBlock
      src={mediaUrl}
      alt={section.imageAlt || section.heading || ""}
      className={styles.mediaFrame}
    />
  );
}

function PageSection({ section, index }) {
  const items = Array.isArray(section.items) ? section.items : [];

  return (
    <section className={styles.section} key={`${section.type}-${index}`}>
      {section.type !== "cta" && (
        <SectionHeading heading={section.heading} subheading={section.subheading} />
      )}

      {section.type === "text" && (
        <div className={styles.textSection}>
          <TextBody>{section.body}</TextBody>
          <SectionItems items={items} type="text" />
        </div>
      )}

      {section.type === "imageText" && (
        <div className={styles.imageText}>
          <ImageBlock src={section.imageUrl} alt={section.imageAlt || section.heading} />
          <div><TextBody>{section.body}</TextBody></div>
        </div>
      )}

      {section.type === "featureGrid" && (
        <>
          <TextBody>{section.body}</TextBody>
          <SectionItems items={items} type="featureGrid" />
        </>
      )}

      {section.type === "stats" && (
        <SectionItems items={items} type="stats" />
      )}

      {section.type === "cta" && (
        <div className={styles.cta}>
          <SectionHeading heading={section.heading} subheading={section.subheading} />
          <TextBody>{section.body}</TextBody>
          {section.buttonLabel && (
            <PageLink href={section.buttonHref} className={styles.primaryButton}>
              {section.buttonLabel}
            </PageLink>
          )}
        </div>
      )}

      {section.type === "faq" && (
        <>
          <TextBody>{section.body}</TextBody>
          <div className={styles.faqList}>
            {items.map((item, itemIndex) => (
              <article key={`${item.title || "faq"}-${itemIndex}`}>
                <h3>{item.title || item.label}</h3>
                <TextBody>{item.description}</TextBody>
              </article>
            ))}
          </div>
        </>
      )}

      {section.type === "team" && (
        <>
          <TextBody>{section.body}</TextBody>
          <SectionItems items={items} type="team" />
        </>
      )}

      {section.type === "testimonials" && (
        <>
          <TextBody>{section.body}</TextBody>
          <SectionItems items={items} type="testimonials" />
        </>
      )}

      {section.type === "media" && (
        <>
          <TextBody>{section.body}</TextBody>
          <MediaBlock section={section} />
        </>
      )}
    </section>
  );
}

export default async function CMSPublicPage({ content, slug }) {
  let homepageContent = null;

  try {
    const response = await getPublicHomepageContent();
    homepageContent = response?.content || null;
  } catch (error) {
    console.error("Published homepage navigation unavailable:", error.message);
  }

  const configuredNavigation = homepageContent?.navigation?.items?.length
    ? homepageContent.navigation.items
    : [
        { title: "Home", href: "/" },
      ];

  const navigationItems = configuredNavigation.some((item) => item.href === "/blog")
    ? configuredNavigation
    : [...configuredNavigation, { title: "Blog", href: "/blog" }];

  const footerLinks = homepageContent?.footer?.links?.length
    ? homepageContent.footer.links
    : [
        { title: "Home", href: "/" },
        { title: "Sign in", href: "/login" },
        { title: "Manufacturer Portal", href: "/supplier/login" },
      ];

  const copyrightText =
    homepageContent?.footer?.copyrightText ||
    `© ${new Date().getFullYear()} Global Manufacturer Matchmaker. All rights reserved.`;

  const hero = content?.hero || {};
  const sections = Array.isArray(content?.sections) ? content.sections : [];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandMark}>G</span>
          <span>GLOBAL MANUFACTURER MATCHMAKER</span>
        </Link>
        <nav aria-label="Main navigation">
          {navigationItems.map((item, index) => (
            <SiteLink
              key={`${item.title || "navigation"}-${index}`}
              href={item.href}
            >
              {item.title}
            </SiteLink>
          ))}
          <Link href="/login">Sign in</Link>
          <Link href="/register" className={styles.navButton}>
            Get started
          </Link>
        </nav>
      </header>

      <article>
        {(hero.heading || content.title || content.summary || hero.imageUrl) && (
          <section className={styles.hero}>
            <div className={styles.heroContent}>
              {hero.eyebrow && <span className={styles.eyebrow}>{hero.eyebrow}</span>}
              <h1>{hero.heading || content.title}</h1>
              {(hero.subheading || content.summary) && (
                <p>{hero.subheading || content.summary}</p>
              )}
              {hero.buttonLabel && (
                <PageLink href={hero.buttonHref} className={styles.primaryButton}>
                  {hero.buttonLabel}
                </PageLink>
              )}
            </div>
            {hero.imageUrl && (
              <ImageBlock src={hero.imageUrl} alt={hero.imageAlt || content.title} />
            )}
          </section>
        )}

        <div className={styles.content}>
          {sections.map((section, index) => (
            <PageSection section={section} index={index} key={`${slug}-${index}`} />
          ))}
        </div>
        {[
          "contact-us",
          "careers",
          "clients-partners",
          "feedback",
          "it-support",
        ].includes(slug) && <ContactForm slug={slug} />}
      </article>

      <footer className={styles.footer}>
        <span>{copyrightText}</span>
        <span className={styles.footerLinks}>
          {footerLinks.map((item, index) => (
            <span key={`${item.title || "footer"}-${index}`}>
              {index > 0 ? " · " : ""}
              <SiteLink href={item.href}>{item.title}</SiteLink>
            </span>
          ))}
        </span>
      </footer>
    </main>
  );
}
