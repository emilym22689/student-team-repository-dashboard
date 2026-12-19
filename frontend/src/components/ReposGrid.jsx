import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Col from "react-bootstrap/Col";
import Row from "react-bootstrap/Row";

const maxRepos = 8;
const statusOptions = ["Completed", "In progress"];

function createDraft(repo) {
  return {
    description: repo.description ?? "",
    status: repo.status ?? "",
    visibility: Boolean(repo.visibility),
  };
}

function statusStyle(status) {
  if (status === "Completed") return "completed";
  if (status === "In progress") return "in-progress";
  return "unset";
}

function RepoCard({ repo, isOwner, isEditing, onOpenRepo, onSaveRepo }) {
  const [draft, setDraft] = useState(() => createDraft(repo));
  const [saveError, setSaveError] = useState("");
  const [savingFields, setSavingFields] = useState({});
  const [visibleTagCount, setVisibleTagCount] = useState(repo.tags?.length ?? 0);
  const tagListRef = useRef(null);
  const editing = isOwner && isEditing;
  const saving = Object.values(savingFields).some(Boolean);

  useLayoutEffect(() => {
    const tagList = tagListRef.current;
    if (!tagList) return undefined;

    const updateVisibleTags = () => {
      const rightEdge = tagList.getBoundingClientRect().right;
      let count = 0;

      for (const tag of tagList.children) {
        if (tag.getBoundingClientRect().right > rightEdge + 0.5) break;
        count += 1;
      }

      setVisibleTagCount((current) => (current === count ? current : count));
    };

    updateVisibleTags();
    const observer = new ResizeObserver(updateVisibleTags);
    observer.observe(tagList);
    for (const tag of tagList.children) {
      observer.observe(tag);
    }

    return () => observer.disconnect();
  }, [repo.tags]);

  // Keep other in-progress fields intact when one autosaved field updates repo props.
  useEffect(() => {
    setDraft(createDraft(repo));
    setSaveError("");
  }, [editing, repo.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveFields(updates) {
    const field = Object.keys(updates)[0];
    setSavingFields((current) => ({ ...current, [field]: true }));
    setSaveError("");
    try {
      await onSaveRepo(repo.id, updates);
    } catch (error) {
      console.error(`Could not save repository ${repo.name}:`, error);
      setSaveError("Could not save changes. Try again.");
      setDraft((current) => ({
        ...current,
        ...("visibility" in updates ? { visibility: Boolean(repo.visibility) } : {}),
        ...("status" in updates ? { status: repo.status ?? "" } : {}),
      }));
    } finally {
      setSavingFields((current) => ({ ...current, [field]: false }));
    }
  }

  function saveDescription() {
    if (draft.description !== (repo.description ?? "")) {
      void saveFields({ description: draft.description });
    }
  }

  function changeVisibility(event) {
    const visibility = event.target.checked;
    setDraft((current) => ({ ...current, visibility }));
    void saveFields({ visibility });
  }

  function changeStatus(event) {
    const status = event.target.value;
    setDraft((current) => ({ ...current, status }));
    void saveFields({ status });
  }

  return (
    <div
      className="repo-card-container"
      onClick={() => !editing && onOpenRepo(repo.id)}
      style={{ cursor: editing ? "default" : "pointer" }}
    >
      <div
        className={[
          "repo-card",
          "position-relative",
          isOwner && !repo.visibility && !editing && "opacity-50",
          editing && "is-editing",
        ].filter(Boolean).join(" ")}
      >
        <div className={`repo-card-heading-row${editing ? " is-editing" : ""}`}>
          {editing && (
            <label className="repo-card-visibility">
              <input
                className="form-check-input"
                type="checkbox"
                checked={draft.visibility}
                disabled={savingFields.visibility}
                onClick={(event) => event.stopPropagation()}
                onChange={changeVisibility}
              />
              
            </label>
          )}
          <h3 className="repo-card-heading">
            {editing ? repo.name : (
              <button
                type="button"
                className="repo-card-title btn btn-link text-reset text-decoration-none stretched-link w-100 px-0"
                style={{ font: "inherit", textAlign: "left" }}
              >
                {repo.name}
              </button>
            )}
          </h3>
          {editing ? (
            <label className="repo-card-status-control">
              <span
                className={`repo-card-status-dot is-${statusStyle(draft.status)}`}
                aria-hidden="true"
              />
              <span className="visually-hidden">Project status</span>
              <select
                className="form-select form-select-sm"
                value={draft.status}
                disabled={savingFields.status}
                onClick={(event) => event.stopPropagation()}
                onChange={changeStatus}
              >
                <option value="">Not set</option>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>
          ) : (
            <span
              className="repo-card-status"
              aria-label={`Status: ${repo.status || "Not set"}`}
            >
              <span
                className={`repo-card-status-dot is-${statusStyle(repo.status)}`}
                aria-hidden="true"
              />
              {repo.status || "Not set"}
            </span>
          )}
        </div>

        {editing ? (
          <div className="repo-card-editor">
            <label className="repo-card-field">
              <span>Description</span>
              <textarea
                className="form-control form-control-sm"
                rows={2}
                value={draft.description}
                disabled={savingFields.description}
                onClick={(event) => event.stopPropagation()}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, description: event.target.value }))
                }
                onBlur={saveDescription}
              />
            </label>
            {saving && <p className="repo-card-save-status" role="status">Saving…</p>}
            {saveError && <p className="repo-card-save-error" role="alert">{saveError}</p>}
          </div>
        ) : (
          <>
            {(isOwner || repo.description) && (
              <p className="repo-card-description">
                {repo.description || "No description yet."}
              </p>
            )}
          </>
        )}
        {repo.tags?.length > 0 && (
          <div className="repo-card-tags">
            <ul ref={tagListRef} className="list-inline repo-card-tag-list" aria-label="Project tags">
              {repo.tags.map((tag, index) => (
                <li
                  key={tag}
                  className="list-inline-item badge"
                  aria-hidden={index >= visibleTagCount}
                  style={{ visibility: index < visibleTagCount ? "visible" : "hidden" }}
                >
                  {tag}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="repo-card-view-btn">
        <p>{editing ? "Edit project details" : "View"}</p>
        {!editing && (
          <span className="material-symbols-outlined" aria-hidden="true">arrow_right_alt</span>
        )}
      </div>
    </div>
  );
}

export default function ReposGrid({
  repos,
  isOwner,
  isEditing,
  onRefresh,
  refreshing,
  refreshError,
  onSaveRepo,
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
            className="refresh-btn btn btn-outline-secondary btn-sm"
            onClick={onRefresh}
            disabled={refreshing}
            aria-busy={refreshing}
          >
            <span className="material-symbols-outlined" aria-hidden="true">refresh</span>
            <span>{refreshing ? "Refreshing..." : "Refresh from GitHub"}</span>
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
          Visitors can't see any projects yet. Enter edit mode and mark the projects you want
          to publish as visible. Changes save automatically.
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
            <RepoCard
              repo={repo}
              isOwner={isOwner}
              isEditing={isEditing}
              onOpenRepo={onOpenRepo}
              onSaveRepo={onSaveRepo}
            />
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
