import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "../App.css";
import { EditRepo } from "./editRepo";

const LANGUAGE_COLORS = {
  javascript: "#f1e05a",
  typescript: "#3178c6",
  python: "#3572A5",
  java: "#b07219",
  html: "#e34c26",
  css: "#663399",
  go: "#00ADD8",
  ruby: "#701516",
  rust: "#dea584",
  c: "#555555",
  "c++": "#f34b7d",
  "c#": "#178600",
  php: "#4F5D95",
  shell: "#89e051",
  kotlin: "#A97BFF",
  swift: "#F05138",
  dart: "#00B4AB",
  vue: "#41b883",
  svelte: "#ff3e00",
  elixir: "#6e4a7e",
  scala: "#c22d40",
  dockerfile: "#384d54",
  "objective-c": "#438eff",
};

const getLanguageColor = (name) =>
  LANGUAGE_COLORS[name.toLowerCase()] ?? "#636E9C";

function RepoPage({
  repo,
  onBack,
  isOwner,
  onSave,
  isEditing,
  setIsEditing,
  editActionsRef,
  onEditStatusChange,
}) {
  const [details, setDetails] = useState(null);
  const [detailsError, setDetailsError] = useState("");

  // repo.url is https://github.com/<owner>/<name>
  const repoUrl = repo?.url ?? repo?.html_url ?? "https://github.com";
  const [owner] = repoUrl.replace("https://github.com/", "").split("/");

  useEffect(() => {
    if (!repo?.name) return;
    let cancelled = false;
    fetch(`/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/details`)
      .then((r) => {
        if (!r.ok) throw new Error(`status ${r.status}`);
        return r.json();
      })
      .then((data) => !cancelled && setDetails(data))
      .catch(() => !cancelled && setDetailsError("Could not load repo info from GitHub."));
    return () => {
      cancelled = true;
    };
  }, [owner, repo?.name]);

  return (
    <section>
      <button className="material-symbols-outlined back-btn" type="button" onClick={onBack}>
       arrow_back
      </button>
      <div className="repo-head">
        <div className="repo-desc">
          <h1>{repo?.name ?? "Repo Title"}</h1>
          <EditRepo
              repo={repo}
              isOwner={isOwner}
              onSave={onSave}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              editActionsRef={editActionsRef}
              onEditStatusChange={onEditStatusChange}
            />
          <div className="repo-languages">
            <h2>Languages</h2>
            {!details && !detailsError && <p>Loading…</p>}
            {detailsError && <p>{detailsError}</p>}
            {details?.languages.length === 0 && <p>No language data.</p>}
            {details?.languages.map((l) => (
              <div key={l.name} className="lang-row">
                <span>{l.name}</span>
                <div className="lang-bar">
                  <div
                    style={{
                      width: `${l.percent}%`,
                      backgroundColor: getLanguageColor(l.name),
                    }}
                  />
                </div>
                <span>{l.percent}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="repo-content">
        
        <div className="repo-info">
          <div className="repo-readme">
            <h2>README</h2>
            {!details && !detailsError && <p>Loading…</p>}
            {details && (details.readme
              ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{details.readme}</ReactMarkdown>
              : <p>No README found.</p>)}
          </div>
          <div className="commit">
            <h2>Recent Commits</h2>
            {details?.commits.length === 0 && <p>No commits.</p>}
            {details?.commits.map((c) => (
              <p key={c.sha} className="commit-entry">
                <a href={c.url} target="_blank" rel="noreferrer">{c.message}</a>
                <small>{c.author} · {new Date(c.date).toLocaleDateString()}</small>
              </p>
            ))}
          </div>
        </div>
        <div className="git-link">
          <h3>Want to see more?</h3>
          <a href={repoUrl} target="_blank" rel="noreferrer">
            Github
          </a>
        </div>
      </div>
    </section>
  );
}

export default RepoPage;