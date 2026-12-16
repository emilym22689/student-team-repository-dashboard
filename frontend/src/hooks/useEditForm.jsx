import { useEffect, useImperativeHandle, useState } from "react";

export const splitTags = (text) =>
  text.split(",").map((tag) => tag.trim()).filter(Boolean);
export const joinTags = (tags) => (tags ?? []).join(", ");

export default function useEditForm({
  saved,
  editing,
  onSave,
  onDone,
  editActionsRef,
  onEditStatusChange,
}) {
  const [draft, setDraft] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // "dirty" = something was typed that is not saved yet (only counts while editing)
  const isDirty = editing && Object.keys(saved).some((key) => saved[key] !== draft[key]);

  const setField = (field, value) =>
    setDraft((current) => ({ ...current, [field]: value }));

  // every time edit mode starts, begin from what is saved
  useEffect(() => {
    if (editing) {
      setDraft(saved);
      setError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  // warn if the tab is closed or reloaded with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  function handleCancel() {
    if (isDirty && !window.confirm("Discard your changes?")) return;
    setDraft(saved);
    setError("");
    onDone();
  }

  async function handleSave() {
    if (!isDirty || saving) return;
    setSaving(true);
    setError("");
    try {
      await onSave(draft);
      onDone();
    } catch {
      setError("Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  useImperativeHandle(editActionsRef, () => ({
    save: handleSave,
    cancel: handleCancel,
  }));

  useEffect(() => {
    onEditStatusChange?.({ canSave: isDirty && !saving, saving });
  }, [isDirty, saving, onEditStatusChange]);

  return { draft, setField, isDirty, saving, error, handleSave };
}