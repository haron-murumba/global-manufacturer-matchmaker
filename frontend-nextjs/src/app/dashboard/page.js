
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getMyProjects,
  getCustomerProfile,
  getManufacturers,
  getManufacturerMatches,
} from "@/lib/api";

const navigation = [
  {
    section: "WORKSPACE",
    items: [
      "Dashboard",
      "My Projects",
      "Manufacturers",
      "RFQ Manager",
    ],
  },
  {
    section: "MANAGEMENT",
    items: ["Settings"],
  },
];

const icons = ["▦", "▤", "◈", "↗", "⚙"];

const routes = {
  Dashboard: "/dashboard",
  "My Projects": "/projects",
  Manufacturers: "/manufacturers",
  "RFQ Manager": "/customer/rfq",
  Settings: "/settings",
  "Help Center": "/help",
};

function formatQuantity(quantity) {
  return `${Number(quantity || 0).toLocaleString()} units`;
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Home() {
  const [active, setActive] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const router = useRouter();
  const [projects, setProjects] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [manufacturers, setManufacturers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [incompatibleMatches, setIncompatibleMatches] = useState([]);
  const [locationExcluded, setLocationExcluded] = useState([]);
  const [locationPreference, setLocationPreference] = useState(null);
  const [technicallyCompatibleCount, setTechnicallyCompatibleCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matchError, setMatchError] = useState("");

  useEffect(() => {
  async function loadDashboard() {
    const token = localStorage.getItem("customerToken");

    if (!token) {
      router.push("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMatchError("");

      const [profileResult, projectsResult, manufacturersResult] =
        await Promise.all([
          getCustomerProfile(token),
          getMyProjects(token),
          getManufacturers(),
        ]);

      setCustomer(profileResult.customer);

      const projectRecords = projectsResult.projects || [];
      const manufacturerRecords =
        manufacturersResult.manufacturers || [];

      setProjects(projectRecords);
      setManufacturers(manufacturerRecords);

      const confirmedProject =
        projectRecords.find(
          (project) =>
            project.specificationStatus === "Confirmed" &&
            (project.preferredCountry?.trim() ||
              project.preferredRegion?.trim())
        ) ||
        projectRecords.find(
          (project) => project.specificationStatus === "Confirmed"
        );

      if (confirmedProject) {
        try {
          const matchingResult = await getManufacturerMatches(
            confirmedProject._id,
            token
          );

          setMatches(matchingResult.matches || []);
          setIncompatibleMatches(matchingResult.incompatible || []);
          setLocationExcluded(matchingResult.locationExcluded || []);
          setLocationPreference(matchingResult.locationPreference || null);
          setTechnicallyCompatibleCount(
            matchingResult.technicallyCompatibleCount ??
            (matchingResult.matches || []).length
          );
        } catch (matchErr) {
          setMatchError(matchErr.message);
        }
      } else {
        setMatches([]);
        setIncompatibleMatches([]);
        setLocationExcluded([]);
        setLocationPreference(null);
        setTechnicallyCompatibleCount(0);
      }
    } catch (err) {
      setError(err.message || "Unable to load dashboard data.");

      if (
        err.message?.toLowerCase().includes("authentication") ||
        err.message?.toLowerCase().includes("token") ||
        err.message?.toLowerCase().includes("unauthorized")
      ) {
        localStorage.removeItem("customerToken");
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  }

  loadDashboard();
}, [router]);

  const latestProject = projects[0];
  const matchingProject =
    projects.find(
      (project) =>
        project.specificationStatus === "Confirmed" &&
        (project.preferredCountry?.trim() ||
          project.preferredRegion?.trim())
    ) ||
    projects.find(
      (project) => project.specificationStatus === "Confirmed"
    );

  const verifiedManufacturers = manufacturers.filter(
    (manufacturer) => manufacturer.verificationStatus === "Verified"
  );

  const bestMatch = matches.reduce(
    (best, current) =>
      !best || current.matchScore > best.matchScore
        ? current
        : best,
    null
  );

  const stats = [
  {
    label: "Total Projects",
    value: loading ? "—" : projects.length,
    detail: "Projects in your database",
    icon: "▦",
    href: "/projects",
  },
  {
    label: "Verified Manufacturers",
    value: loading ? "—" : verifiedManufacturers.length,
    detail: "Approved suppliers",
    icon: "◈",
    href: "/manufacturers",
  },
  {
    label: "Matches for Selected Project",
    value: loading ? "—" : matches.length,
    detail: "Compatible manufacturers for the selected project",
    icon: "✓",
    href:
      matchingProject?._id && matchingProject.status === "Ready for Matching"
        ? `/projects/${matchingProject._id}/matching`
        : "/projects",
  },


  {
  label: "Projects In Progress",
  value: loading
    ? "—"
    : projects.filter(
        (project) => project.status !== "Completed"
      ).length,
  detail: "Projects not yet completed",
  icon: "◷",
  href: "/projects",
},

];

  return (
    <div className="gmm-layout">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-logo">G</div>
          <div>
            <h2>GMM</h2>
            <span>MANUFACTURER MATCHMAKER</span>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <div className="workspace-switch">
          <span className="workspace-icon">G</span>
          <span>Global Manufacturing</span>
          <span className="switch-arrow">⌄</span>
        </div>

        <nav className="navigation">
          {navigation.map((group, groupIndex) => (
            <div key={group.section}>
              <p className="nav-section">{group.section}</p>

              {group.items.map((item, index) => {
                const iconIndex =
                  navigation
                    .slice(0, groupIndex)
                    .reduce(
                      (total, current) =>
                        total + current.items.length,
                      0
                    ) + index;

                return (
                  <Link
                    key={item}
                    href={routes[item]}
                    className={`nav-item ${
                      active === item ? "active" : ""
                    }`}
                    onClick={() => {
                      setActive(item);
                      setMenuOpen(false);
                    }}
                  >
                    <span className="nav-icon">
                      {icons[iconIndex]}
                    </span>
                    {item}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div>
            <strong>Need assistance?</strong>
            <p>Get help with your manufacturing journey.</p>
            <button
              onClick={() => {
                setActive("Help Center");
                router.push("/help");
              }}
            >
              Visit Help Center ↗
            </button>
          </div>

          <div className="user-profile">
            <div className="avatar">
              {customer?.fullName
                ? customer.fullName
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()
                : "CU"}
            </div>

            <div className="user-details">
              <strong>{customer?.fullName || "Customer"}</strong>
              <span>Customer Account</span>
            </div>

            <div className="profile-menu-wrapper">
              <button
                className="profile-menu"
                aria-label="Open account menu"
                aria-expanded={profileMenuOpen}
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
              >
                •••
              </button>

              {profileMenuOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-heading">
                    <strong>{customer?.fullName || "Customer"}</strong>
                    <span>{customer?.email || ""}</span>
                  </div>

                  <button
                    onClick={() => {
                      setShowProfile(!showProfile);
                      setProfileMenuOpen(false);
                    }}
                  >
                    <span>♙</span> My Profile
                  </button>

                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      router.push("/settings");
                    }}
                  >
                    <span>⚙</span> Settings
                  </button>

                  <div className="dropdown-divider" />

                  <button
                    className="logout-option"
                    onClick={() => {
                      localStorage.removeItem("customerToken");
                      router.push("/login");
                    }}
                  >
                    <span>↪</span> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle navigation"
            >
              ☰
            </button>

            <div className="breadcrumb">
              Workspace <span>/</span> <strong>{active}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <span className="system-status">
              <i /> System operational
            </span>
            <button
              className="notification-button"
              aria-label="Notifications"
            >
              ♧
              <span />
            </button>
            <div className="top-avatar">HM</div>
          </div>
        </header>

        <div className="page-container">
          <section className="welcome-section">
            <div>
              <p className="eyebrow">
                GLOBAL MANUFACTURER MATCHMAKER
              </p>

              <h1>
                {active === "Dashboard"
                  ? "Welcome to GMM"
                  : active}
              </h1>

              <p className="welcome-description">
                Your manufacturing sourcing operations, all in one place.
              </p>
            </div>

            <Link
              href="/projects/new"
              className="primary-button"
            >
              <span>＋</span> Create New Project
            </Link>
          </section>

          {error && (
            <div className="panel">
              <strong>Dashboard data could not be loaded.</strong>
              <p>{error}</p>
              <p>Check your API connection and try refreshing the page.</p>
            </div>
          )}

          <section className="stats-grid">
            {stats.map((stat) => (
              <Link
                href={stat.href}
                className="stat-card stat-card-link"
                key={stat.label}
              >
                <div className="stat-top">
                  <span>{stat.label}</span>
                  <span className="stat-icon">{stat.icon}</span>
                </div>

                <h2>{stat.value}</h2>
                <p>{stat.detail}</p>

                <span className="stat-arrow">→</span>
              </Link>
            ))}
          </section>

          <section className="partner-invite">
            <div className="partner-invite-content">
              <span className="partner-invite-kicker">
                GMM MANUFACTURING NETWORK
              </span>
              <h2>Manufacture with GMM</h2>
              <p>
                Does your company manufacture products for other businesses?
                Apply to join the GMM manufacturing network and connect with
                businesses seeking manufacturing expertise.
              </p>
            </div>

            <div className="partner-invite-action">
              <div className="partner-invite-icon">◈</div>
              <strong>A separate manufacturer account</strong>
              <p>
                Supplier access requires a separate application and approval.
                Your customer workspace remains unchanged.
              </p>
              <Link href="/manufacturers" className="partner-invite-button">
                Apply as a Manufacturing Partner →
              </Link>
              <small>Applications are reviewed before supplier access is granted.</small>
            </div>
          </section>

          <section className="dashboard-grid">
            <article className="panel projects-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent Projects</h3>
                  <p>
                    Latest projects retrieved from your database.
                  </p>
                </div>

                <Link
                  href="/projects"
                  className="text-button"
                >
                  View all →
                </Link>
              </div>

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>PROJECT</th>
                      <th>PROCESS</th>
                      <th>QUANTITY</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {!loading && projects.length === 0 && (
                      <tr>
                        <td colSpan="4">No projects found.</td>
                      </tr>
                    )}

                    {projects.slice(0, 5).map((project) => (
                      <tr key={project._id}>
                        <td>
                          <Link
                            href={
                              project.specificationStatus === "Confirmed" &&
                              project.status === "Ready for Matching"
                                ? `/projects/${project._id}/matching`
                                : `/projects/${project._id}/review`
                            }
                            className="project-name-link"
                          >
                            {project.productName}
                          </Link>
                          <span className="table-subtitle">
                            {project.material ||
                              "Material not specified"}
                          </span>
                        </td>

                        <td>{project.process || "Not specified"}</td>

                        <td>{formatQuantity(project.quantity)}</td>

                        <td>
                          <span
                            className={`status status-${(
                              project.status || "draft"
                            )
                              .toLowerCase()
                              .replaceAll(" ", "-")}`}
                          >
                            {project.status || "Draft"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="panel matching-panel dashboard-matching-summary">
              <div className="panel-heading">
                <div>
                  <h3>Matching Overview</h3>
                  <p>Compatibility summary for your selected project</p>
                </div>
                <span className="overview-icon">◈</span>
              </div>

              {loading && <p>Loading matching results...</p>}

              {!loading && !projects.length && (
                <div className="dashboard-summary-empty">
                  <strong>Start with your first project</strong>
                  <p>Create a project and confirm its specifications to see compatible manufacturers.</p>
                  <Link href="/projects/new" className="text-button">
                    Create a project →
                  </Link>
                </div>
              )}

              {!loading && projects.length > 0 && !matchingProject && (
                <div className="dashboard-summary-empty">
                  <strong>Specifications need confirmation</strong>
                  <p>Review and confirm a project&apos;s specifications before manufacturer matching can begin.</p>
                  <Link href="/projects" className="text-button">
                    Review your projects →
                  </Link>
                </div>
              )}

              {!loading && matchingProject && (
                <>
                  <div className="dashboard-match-project">
                    <span>SELECTED PROJECT</span>
                    <strong>{matchingProject.productName}</strong>
                    <p>
                      {locationPreference?.preferredCountry ||
                        locationPreference?.preferredRegion ||
                        "No geographic restriction"}
                    </p>
                  </div>

                  {matchError ? (
                    <div className="dashboard-summary-empty">
                      <strong>Matching results could not be loaded</strong>
                      <p>{matchError}</p>
                    </div>
                  ) : (
                    <>
                      <div className="dashboard-match-counts">
                        <div>
                          <strong>{technicallyCompatibleCount}</strong>
                          <span>Technically compatible</span>
                        </div>
                        <div>
                          <strong>{matches.length}</strong>
                          <span>Within preferred location</span>
                        </div>
                        <div>
                          <strong>{locationExcluded.length}</strong>
                          <span>Excluded by location</span>
                        </div>
                      </div>

                      {bestMatch ? (
                        <div className="dashboard-best-match">
                          <div>
                            <span>BEST COMPATIBLE MATCH</span>
                            <strong>{bestMatch.companyName}</strong>
                          </div>
                          <strong className="dashboard-best-score">
                            {bestMatch.matchScore}%
                          </strong>
                        </div>
                      ) : (
                        <div className="dashboard-summary-empty">
                          <strong>No compatible manufacturers found</strong>
                          <p>
                            {technicallyCompatibleCount > 0 && locationPreference?.active
                              ? "Technically compatible manufacturers were found, but none meet your preferred geographic location."
                              : "No verified manufacturers currently meet the required material and manufacturing process criteria."}
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  <Link
                    href={`/projects/${matchingProject._id}/matching`}
                    className="outline-button"
                  >
                    View Full Matching Overview →
                  </Link>
                </>
              )}
            </article>
          </section>

          <section className="dashboard-next-steps">
            <article className="panel dashboard-next-panel">
              <div className="panel-heading">
                <div>
                  <h3>Next Steps</h3>
                  <p>Continue your product sourcing workflow.</p>
                </div>
              </div>

              {loading ? (
                <p>Checking your projects...</p>
              ) : !projects.length ? (
                <div className="dashboard-next-action">
                  <div>
                    <strong>Create your first project</strong>
                    <p>Describe your product and its manufacturing requirements to get started.</p>
                  </div>
                  <Link href="/projects/new" className="outline-button">
                    Create Project →
                  </Link>
                </div>
              ) : !matchingProject ? (
                <div className="dashboard-next-action">
                  <div>
                    <strong>Review and confirm your specifications</strong>
                    <p>Your project specifications must be confirmed before manufacturer matching can begin.</p>
                  </div>
                  <Link href="/projects" className="outline-button">
                    Review Projects →
                  </Link>
                </div>
              ) : matchingProject.status === "Ready for Matching" ? (
                <div className="dashboard-next-action">
                  <div>
                    <strong>Explore compatible manufacturers</strong>
                    <p>Review matching results for {matchingProject.productName}.</p>
                  </div>
                  <Link
                    href={`/projects/${matchingProject._id}/matching`}
                    className="outline-button"
                  >
                    View Matching →
                  </Link>
                </div>
              ) : (
                <div className="dashboard-next-action">
                  <div>
                    <strong>Review your project</strong>
                    <p>Open your project to check its current status and available actions.</p>
                  </div>
                  <Link href="/projects" className="outline-button">
                    View Projects →
                  </Link>
                </div>
              )}

              <div className="dashboard-next-footer">
                <span>Already working with supplier quotations?</span>
                <Link href="/customer/rfq" className="text-button">
                  Manage RFQs →
                </Link>
              </div>
            </article>
          </section>

          <footer className="footer">
            <span>© 2026 Global Manufacturer Matchmaker</span>
            <span>
              Connecting products to the right manufacturers.
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
