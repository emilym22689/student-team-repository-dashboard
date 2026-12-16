import Profile from "./profile";
import useEditForm, { joinTags, splitTags } from "../hooks/useEditForm";
import FormField from "./FormField";

const toForm= (extras) => ({
    description: extras.description ?? "",
    contact: extras.contact ?? "",
    tags: joinTags(extras.tags),
    avatarUrl: extras.avatarUrl ?? "",
});

export default function EditProfile({
    profile,
    extras,
    isOwner,
    isEditing,
    setIsEditing,
    onSave,
    editActionsRef,
    onEditStatusChange,
}) {
    const editing = isOwner && isEditing;

    const { draft, setField, error, handleSave } = useEditForm({
        saved: toForm(extras),
        editing,
        onSave: (d) =>
        onSave({
            description: d.description,
            contact: d.contact,
            tags: splitTags(d.tags),
            avatarUrl: d.avatarUrl.trim(),
        }),
        onDone: () => setIsEditing(false),
        editActionsRef,
        onEditStatusChange,
    });

    //read only
    if (!editing) {
    return (
      <div className="profile-side">
        <Profile
          profile={{ ...profile, avatar: extras.avatarUrl || profile.avatar }}
          description={extras.description}
          contact={extras.contact}
          tags={extras.tags}
        />
      </div>
    );
  }

  //edit only
  return (
    <form
      className="profile-side profile-container profile-edit-form"
      onSubmit={(event) => {
        event.preventDefault();
        handleSave();
      }}
    >
      <div className="profile-head profile-edit-header">
        <img
          className="profile-edit-avatar"
          src={draft.avatarUrl.trim() || profile.avatar}
          alt={`${profile.name}'s avatar preview`}
        />
        <div className="profile-info">
          <h2 className="name">{profile.name}</h2>
          <p>Created on: {profile.createdAt}</p>
          <p>Followers: {profile.followers}</p>
          <p>Public Repos: {profile.publicRepos}</p>
        </div>
      </div>

      <h2 className="profile-edit-title">Editing profile</h2>
      <div className="profile-edit-fields">
        <FormField
          id="profile-avatar"
          label="Profile picture link"
          hint="Leave empty to use your GitHub picture."
          value={draft.avatarUrl}
          onChange={(value) => setField("avatarUrl", value)}
        />
        <FormField
          id="profile-description"
          label="Description"
          type="textarea"
          rows={3}
          value={draft.description}
          onChange={(value) => setField("description", value)}
        />
        <FormField
          id="profile-contact"
          label="Contact"
          value={draft.contact}
          onChange={(value) => setField("contact", value)}
        />
        <FormField
          id="profile-tags"
          label="Skills (tags)"
          hint="Separate with commas"
          value={draft.tags}
          onChange={(value) => setField("tags", value)}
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