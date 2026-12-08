import {useEffect, useImperativeHandle, useState} from "react";
import "./editStyle.css";

function PenButton({onClick}) {
    return (
        <button type="button" className="edit-btn"
        onClick={onClick}
        aria-label="Edit this project"
        title="Edit">
            <span className="material-symbols-outlined" aria-hidden="true">edit</span>
        </button>
    )
}

function toForm(repo) {
    return {
        role: repo.role ?? "",
        description: repo.description ?? "",
        visbility: Boolean(repo.visbility),
        tags: (repo.tags ?? []).join(", "),
        status: repo.status ?? "In progress",
    };
}

export function EditRepoForm({
    repo,
    isOwner,
    onSave,
    isEditing,
    setIsEditing,
    editActionsRef,
    onEditStatusChange,
}) {
    const saved = toForm(repo);
    const [draft, setDraft] = useState(saved);
    const [saving, setSaving] = useState(false);
    const[error, setError] = useState("");

    //changes were made to the form, but not yet saved
    const isDirty = Object.keys(saved).some(key => saved[key] !== draft[key]);

    const setField = (name, value) => setDraft((current) => ({...current, [name]: value}));

    useEffect(() => {
        if(!isEditing || !isDirty) return;
        const warn = (event) => {
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [isEditing, isDirty]);

    function handleCancel() {
        //if changes were made
        if(isDirty && !window.confirm("Discard your changes?")) return;
        setDraft(saved);
        setError("");
        setIsEditing(false);
    }

    async function handleSave() {
        setSaving(true);
        setError("");
        try {
            await onSave(repo.id, {
                role: draft.role,
                description: draft.description,
                status: draft.status,
                visibility: draft. visibility,
                tags: draft.tags.split(",").map((tag) => tag.trim()).filter(Boolean)
            });
            setIsEditing(false);
        } catch {
            setError("Could not save. Try again.");
        } finally {
            setSaving(false);
        }
    }

    useImperativeHandle(editActionsRef, () => ({
        save: handleSave,
        cancel: handleCancel,
    }), [handleSave, handleCancel]);

    useEffect(() => {
        onEditStatusChange({ canSave: isDirty && !saving, saving });
    }, [isDirty, saving, onEditStatusChange]);

    //read-only 
    if(!isEditing) {
        return (
            <div>
                <div className="repo-desc">      

                    <h2>About this project</h2>
                    <p>{repo.description || "No description yet."}</p>

                    <h3>My role</h3>
                    <p>{repo.role || "No role added yet."}</p>

                    <p><b>Status:</b> {repo.status || "Not set"} </p>

                    {repo.tags?.length > 0 && (
                        <ul className="list-inline">
                            {repo.tags.map((tag) => (
                                <li key={tag} className="list-inline-item badge">
                                    {tag}
                                </li>
                            ))}
                        </ul>
                    )}

                    {/* {isOwner && !repo.visible && (
                        <p className="text-muted"> <i>Hidden from visitors.</i></p>
                    )} */}
                </div>
            </div>
        );
    }

    //edit view
    return (
        <div>
            <form onSubmit={(event) => {
                event.preventDefault();
                handleSave();
            }}>
                <div className="d-flex justify-content-between align-items-start mb-3">
                    <h2>Editing</h2>
                </div>
        <div className="repo-desc">
        <div className="mb-3">
          <label htmlFor={`description-${repo.id}`} className="form-label">
            About this project
          </label>
          <textarea
            id={`description-${repo.id}`}
            className="form-control"
            rows={3}
            value={draft.description}
            onChange={(e) => setField("description", e.target.value)}
          />
        </div>

        <div className="mb-3">
          <label htmlFor={`role-${repo.id}`} className="form-label">
            My role
          </label>
          <textarea
            id={`role-${repo.id}`}
            className="form-control"
            rows={2}
            value={draft.role}
            onChange={(e) => setField("role", e.target.value)}
          />
        </div>

        <div className="mb-3">
          <label htmlFor={`status-${repo.id}`} className="form-label">
            Status
          </label>
          <select
            id={`status-${repo.id}`}
            className="form-select"
            value={draft.status}
            onChange={(e) => setField("status", e.target.value)}
          >
            <option>Completed</option>
            <option>In progress</option>
            <option>Archived</option>
          </select>
        </div>

        <div className="mb-3">
          <label htmlFor={`tags-${repo.id}`} className="form-label">
            Tags (separate with commas)
          </label>
          <input
            id={`tags-${repo.id}`}
            className="form-control"
            type="text"
            value={draft.tags}
            onChange={(e) => setField("tags", e.target.value)}
          />
        </div>

        <div className="form-check mb-3">
          <input
            id={`visible-${repo.id}`}
            className="form-check-input"
            type="checkbox"
            checked={draft.visible}
            onChange={(e) => setField("visible", e.target.checked)}
          />
          <label htmlFor={`visible-${repo.id}`} className="form-check-label">
            Show on my page
          </label>
        </div>
        </div>
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        </form>
        </div>
    )
}

