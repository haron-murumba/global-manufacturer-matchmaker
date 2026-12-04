"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  getMyProjects,
  getManufacturerMatches,
} from "@/lib/api";

function formatLocation(match) {
  return [match.city, match.country].filter(Boolean).join(", ") || "Not specified";
}

function MatchDetails({ match }) {
  return (
    <details className="match-diagnostic">
      <summary>
        {match.companyName} — {match.matchScore}% match
      </summary>

      <p><strong>Location:</strong> {formatLocation(match)}</p>
      <p><strong>Verification:</strong> {match.verificationStatus || "Unknown"}</p>
      <p><strong>Manufacturing processes:</strong> {(match.manufacturingProcesses || []).join(", ") || "Not specified"}</p>
      <p><strong>Materials:</strong> {(match.materials || []).join(", ") || "Not specified"}</p>
      <p><strong>Product categories:</strong> {(match.productCategories || []).join(", ") || "Not specified"}</p>
      <p><strong>Additional capabilities:</strong> {(match.capabilities || []).join(", ") || "Not specified"}</p>
      <p><strong>Minimum order quantity:</strong> {match.minimumOrderQuantity ?? "Unknown"}</p>
      <p><strong>Small-order responsiveness:</strong> {match.smallOrderResponsiveness || "Unknown"}</p>

      <strong>Score breakdown</strong>
      <ul>
        {Object.entries(match.scoreBreakdown || {}).map(([criterion, points]) => (
          <li key={criterion}>
            {criterion.replace(/([A-Z])/g, " $1")}: {points} points
          </li>
        ))}
      </ul>

      <strong>Reasons for matching</strong>
      <ul>
        {(match.reasons || []).map((reason, index) => (
          <li key={index}>{reason}</li>
        ))}
      </ul>

      {match.missing?.length > 0 && (
        <>
          <strong>Remaining gaps</strong>
          <ul>
            {match.missing.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}

export default function ProjectMatchingPage() {
  const { id: projectId } = useParams();
  const router = useRouter();

  const [project, setProject] = useState(null);
  const [matchingResult, setMatchingResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadMatchingOverview() {
      const token = localStorage.getItem("customerToken");

      if (!token) {
        router.push("/login");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const projectsResult = await getMyProjects(token);
        const projectRecords = projectsResult.projects || [];

        const selectedProject = projectRecords.find(
          (item) => item._id === projectId
        );

        if (!selectedProject) {
          throw new Error("Project not found in your customer account.");
        }

        if (cancelled) return;

        setProject(selectedProject);

        if (selectedProject.specificationStatus !== "Confirmed") {
          throw new Error(
            "This project's specifications must be confirmed before matching can begin."
          );
        }

        if (selectedProject.status !== "Ready for Matching") {
          throw new Error(
            "This project is not currently marked Ready for Matching."
          );
        }

        const result = await getManufacturerMatches(projectId, token);

        if (cancelled) return;

        setMatchingResult(result);
      } catch (err) {
        if (cancelled) return;

        setError(err.message || "Unable to load manufacturer matching results.");

        if (
          err.message?.toLowerCase().includes("authentication") ||
          err.message?.toLowerCase().includes("token") ||
          err.message?.toLowerCase().includes("unauthorized")
        ) {
          localStorage.removeItem("customerToken");
          router.push("/login");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (projectId) loadMatchingOverview();

    return () => {
      cancelled = true;
    };
  }, [projectId, router]);

  const matches = matchingResult?.matches || [];
  const excluded = matchingResult?.locationExcluded || [];
  const incompatible = matchingResult?.incompatible || [];
  const locationPreference = matchingResult?.locationPreference;
  const technicallyCompatibleCount =
    matchingResult?.technicallyCompatibleCount ?? matches.length;

  const bestMatch = matches.reduce(
    (best, current) =>
      !best || current.matchScore > best.matchScore ? current : best,
    null
  );

  return (
    <main className="matching-page">
      <div className="matching-page-header">
        <div>
          <p className="eyebrow">GLOBAL MANUFACTURER MATCHMAKER</p>
          <h1>Manufacturer Matching Overview</h1>
          <p>Review technical compatibility and geographic suitability for this project.</p>
        </div>

        <Link href="/projects" className="outline-button">
          ← Back to My Projects
        </Link>
      </div>

      {loading && (
        <section className="panel matching-panel">
          <p>Loading project and manufacturer matching results...</p>
        </section>
      )}

      {!loading && error && (
        <section className="panel matching-panel">
          <div className="matching-empty-state">
            <strong>Matching overview unavailable</strong>
            <p>{error}</p>
            {project && project.specificationStatus !== "Confirmed" && (
              <Link
                href={`/projects/${projectId}/review`}
                className="primary-button"
              >
                Review project specifications →
              </Link>
            )}
          </div>
        </section>
      )}

      {!loading && !error && project && matchingResult && (
        <>
          <section className="panel matching-project-summary">
            <div>
              <p className="eyebrow">SELECTED PROJECT</p>
              <h2>{project.productName}</h2>
              <p>
                {project.productCategory || "Category not specified"} ·{" "}
                {project.quantity?.toLocaleString?.() ?? project.quantity ?? "Quantity not specified"} units
              </p>
            </div>
            <div className="matching-project-facts">
              <span><strong>Material</strong>{project.material || "Not specified"}</span>
              <span><strong>Process</strong>{project.process || "Not specified"}</span>
              <span><strong>Status</strong>{project.status}</span>
            </div>
          </section>

          <section className="panel matching-panel matching-full-panel">
            <div className="panel-heading">
              <div>
                <h3>Matching Results</h3>
                <p>Verified manufacturers assessed for this project</p>
              </div>
              <span className="overview-icon">◈</span>
            </div>

            <div className="location-match-summary">
              <h4>Geographic preference</h4>
              <p>
                <strong>Preferred location:</strong>{" "}
                {locationPreference?.preferredCountry ||
                  locationPreference?.preferredRegion ||
                  "No geographic restriction"}
              </p>
              <p><strong>Technically compatible:</strong> {technicallyCompatibleCount}</p>
              <p><strong>Matches within preferred location:</strong> {matches.length}</p>
              <p><strong>Excluded by location:</strong> {excluded.length}</p>
              <small>
                Geographic preferences filter technically compatible manufacturers.
                They do not change the manufacturing suitability score.
              </small>
            </div>

            {matches.length > 0 ? (
              <>
                <div className="match-score">
                  <div className="score-number">
                    {bestMatch?.matchScore ?? 0}<span>%</span>
                  </div>
                  <div>
                    <strong>Best compatible match</strong>
                    <p>{bestMatch?.companyName}</p>
                  </div>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${bestMatch?.matchScore ?? 0}%` }}
                  />
                </div>

                <h3 className="matching-section-heading">
                  Compatible manufacturers ({matches.length})
                </h3>

                {matches.map((match) => (
                  <div key={match.manufacturerId}>
                    <div className="match-details">
                      <span>{match.companyName} · {formatLocation(match)}</span>
                      <strong>{match.matchScore}% match</strong>
                    </div>
                    <MatchDetails match={match} />
                  </div>
                ))}
              </>
            ) : (
              <div className="matching-empty-state">
                {technicallyCompatibleCount > 0 && locationPreference?.active ? (
                  <>
                    <strong>No compatible manufacturers match the preferred location</strong>
                    <p>
                      {technicallyCompatibleCount} technically compatible manufacturer(s)
                      were found, but none are in the preferred location:
                      {" "}{locationPreference.preferredCountry || locationPreference.preferredRegion}.
                    </p>
                    <p>Consider reviewing the project&apos;s geographic preference.</p>
                  </>
                ) : (
                  <>
                    <strong>No compatible manufacturers found</strong>
                    <p>
                      No verified manufacturer currently supports both the required
                      material and manufacturing process.
                    </p>
                  </>
                )}
              </div>
            )}

            {excluded.length > 0 && (
              <div className="incompatible-diagnostics">
                <h4>Technically compatible — outside preferred location</h4>
                <p>
                  These manufacturers meet the mandatory technical requirements
                  but were excluded by the geographic preference.
                </p>

                {excluded.map((match) => (
                  <details className="match-diagnostic" key={match.manufacturerId}>
                    <summary>{match.companyName} — {match.matchScore}% technical match</summary>
                    <p><strong>Location:</strong> {formatLocation(match)}</p>
                    <p><strong>Reason:</strong> {match.locationExclusionReason || "Outside preferred location"}</p>
                  </details>
                ))}
              </div>
            )}

            {incompatible.length > 0 && (
              <div className="incompatible-diagnostics">
                <h4>Other verified manufacturers — not eligible</h4>
                <p>
                  These manufacturers failed at least one mandatory material
                  or manufacturing-process requirement.
                </p>

                {incompatible.map((match) => (
                  <details className="match-diagnostic" key={match.manufacturerId}>
                    <summary>{match.companyName} — Not eligible</summary>
                    <p><strong>Location:</strong> {formatLocation(match)}</p>
                    <p><strong>Processes:</strong> {(match.manufacturingProcesses || []).join(", ") || "Not specified"}</p>
                    <p><strong>Materials:</strong> {(match.materials || []).join(", ") || "Not specified"}</p>
                    <strong>Why this manufacturer was excluded</strong>
                    <ul>
                      {(match.missing || []).map((reason, index) => (
                        <li key={index}>{reason}</li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <footer className="matching-page-footer">
        <Link href="/projects">My Projects</Link>
        <Link href="/customer/rfq">RFQ Manager</Link>
        <Link href="/dashboard">Dashboard</Link>
      </footer>
    </main>
  );
}
