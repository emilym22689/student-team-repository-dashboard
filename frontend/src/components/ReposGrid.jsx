import { useState} from "react";
import Col from "react-bootstrap/Col";
import Row from "react-bootstrap/Row";

const maxRepos = 8;

export default function ReposGrid({
  repos,
  isOwner,
  onRefresh,
  refreshing,
  refreshError,
  onToggleVisibility,
  onOpenRepo,
}) {
  const [visibleCount, setVisibleCount] = useState(maxRepos);
  const shown = isOwner ? repos : repos.filter((repo) => repo.visibility);
  const nothingPublished = repos.every((repo) => !repo.visibility);

  const cards = shown.slice(0, visibleCount);
  const hiddenCount = shown.length - cards.length;

  return (
    <section id="repos" className="repo-container">
      <div className="projects-header">
        <h2 className="prj-title">Projects</h2>
        {isOwner && (
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={onRefresh}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh from GitHub"}
          </button>
        )}
      </div>
      {refreshError && (
        <p className="text-danger mb-2" role="alert">
          {refreshError}
        </p>
      )}

      {isOwner && repos.length > 0 && nothingPublished && (
        <div className="alert alert-info" role="status">
          Visitors can't see any projects yet. Tick "Show to visitors" on the ones you want
          to publish. Changes save automatically.
        </div>
      )}

      {isOwner && repos.length === 0 && (
        <p>No public repositories were found on GitHub for this account.</p>
      )}
      {!isOwner && shown.length === 0 && (
        <p>No projects to show yet. This portfolio hasn't been set up.</p>
      )}

      <Row xs={1} sm={2} md={3} lg={4} className="g-3">
        {cards.map((repo) => (
          <Col key={repo.id}>
            <div
              className={
                isOwner && !repo.visibility
                  ? "repo-card position-relative opacity-50"
                  : "repo-card position-relative"
              }
              style={{ cursor: "pointer" }}
              onClick={() => onOpenRepo(repo.id)}
            >

              {isOwner && (
                <input
                  type="checkbox"
                  className="form-check-input"
                  aria-label={`Show ${repo.name} to visitors`}
                  title="Show to visitors"
                  checked={repo.visibility}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onToggleVisibility(repo.id, e.target.checked)}
                  style={{ position: "absolute", top: 10, left: 10, zIndex: 2 }}
                />
              )}

             <h3 style={isOwner ? { padding: "0 28px" } : undefined}>
                <button
                  type="button"
                  className="btn btn-link text-reset text-decoration-none stretched-link w-100 px-0"
                  style={{ font: "inherit", textAlign: "center" }}
                >
                  {repo.name}
                </button>
              </h3>

              {(isOwner || repo.description) && (
                <p>{repo.description || "No description yet."}</p>
              )}
            </div>
          </Col>
        ))}
      </Row>
      {hiddenCount > 0 && (
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm mt-3"
          onClick={() => setVisibleCount((current) => current + maxRepos)}
        >
          Show more ({hiddenCount} more)
        </button>
      )}
    </section>
  );
}