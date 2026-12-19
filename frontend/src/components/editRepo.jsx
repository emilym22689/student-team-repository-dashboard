import "../App.css";
import useEditForm, { joinTags, splitTags } from "../hooks/useEditForm";
import FormField from "./FormField";

const statusOptions = ["Not set", "Completed", "In progress"];

const toForm = (repo) => ({
  role: repo.role ?? "",
  description: repo.description ?? "",
  status: repo.status || "Not set",
  visibility: Boolean(repo.visibility),
  tags: joinTags(repo.tags),
});

export function EditRepo({
    repo,
    isOwner,
    onSave,
    isEditing,
    setIsEditing,
    editActionsRef,
    onEditStatusChange,
}) {

    //changes were made to the form, but not yet saved
    const editing = isOwner && isEditing;
    const { draft, setField, error, handleSave } = useEditForm({
    saved: toForm(repo),
    editing,
    onSave: (d) =>
      onSave(repo.id, {
        role: d.role,
        description: d.description,
        status: d.status === "Not set" ? "" : d.status,
        visibility: d.visibility,
        tags: splitTags(d.tags),
      }),
    onDone: () => setIsEditing(false),
    editActionsRef,
    onEditStatusChange,
  });

  //read only
    if (!editing) {
    return (
      <div className="repo-desc">
        {(isOwner || repo.description) && (
          <>
            <h2>About this project</h2>
            <p>{repo.description || "No description yet."}</p>
          </>
        )}

        {(isOwner || repo.role) && (
          <>
            <h3>My role</h3>
            <p>{repo.role || "No role added yet."}</p>
          </>
        )}

        {(isOwner || repo.status) && (
          <p><b>Status:</b> {repo.status || "Not set"}</p>
        )}

        {repo.tags?.length > 0 && (
          <ul className="list-inline">
            {repo.tags.map((tag) => (
              <li key={tag} className="list-inline-item badge">
                {tag}
              </li>
            ))}
          </ul>
        )}

        {isOwner && !repo.visibility && (
          <p className="text-muted"><i>Hidden from visitors.</i></p>
        )}
      </div>
    );
  }

  //edit view
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSave();
      }}
    >
      <h2>Editing Repo</h2>
      <div className="edit-desc">
        <FormField
          id={`description-${repo.id}`}
          label="About this project"
          type="textarea"
          rows={3}
          value={draft.description}
          onChange={(value) => setField("description", value)}
        />
        <FormField
          id={`role-${repo.id}`}
          label="My role"
          type="textarea"
          rows={2}
          value={draft.role}
          onChange={(value) => setField("role", value)}
        />
        <FormField
          id={`status-${repo.id}`}
          label="Status"
          type="select"
          options={statusOptions}
          value={draft.status}
          onChange={(value) => setField("status", value)}
        />
        <FormField
          id={`tags-${repo.id}`}
          label="Tags"
          hint="Separate with commas"
          value={draft.tags}
          onChange={(value) => setField("tags", value)}
        />
        <FormField
          id={`visibility-${repo.id}`}
          label="Show on my page"
          type="checkbox"
          value={draft.visibility}
          onChange={(value) => setField("visibility", value)}
        />
      </div>

      {error && (
        <p className="text-danger" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

