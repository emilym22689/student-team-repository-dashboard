import "./repoStyle.css";
import { EditRepoForm } from "./edit";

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
  return (
    <section>
      <button className="material-symbols-outlined back-btn" type="button" onClick={onBack}>
       arrow_back
      </button>
      <div className="repo-head">
        <div className="repo-desc">
          <h1>{repo?.name ?? "Repo Title"}</h1>
          <EditRepoForm
              repo={repo}
              isOwner={isOwner}
              onSave={onSave}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              editActionsRef={editActionsRef}
              onEditStatusChange={onEditStatusChange}
            />
        </div>
      </div>

      <div className="repo-content">
        <div className="repo-demo">
          <h2>Demo</h2>
        </div>
        <div className="repo-info">
          <div className="contribution">
            
          </div>
          <div className="commit">
            <h2>Commits [Recent Activity]</h2>
          </div>
        </div>
        <div className="git-link">
          <h3>Want to see more?</h3>
          <a href={repo?.html_url ?? "https://github.com"} target="_blank" rel="noreferrer">
            Github
          </a>
        </div>
      </div>
    </section>
  );
}

export default RepoPage;