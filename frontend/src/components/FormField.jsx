export default function FormField({
  id,
  label,
  hint,
  type = "text",
  rows = 3,
  value,
  onChange,
  options = [],
}) {
  const hintId = hint ? `${id}-hint` : undefined;

  if (type === "checkbox") {
    return (
      <div className="form-check mb-3">
        <input
          id={id}
          className="form-check-input"
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
          aria-describedby={hintId}
        />
        <label className="form-check-label" htmlFor={id}>
          {label}
        </label>
        {hint && (
          <div id={hintId} className="form-text">
            {hint}
          </div>
        )}
      </div>
    );
  }

  const controlProps = {
    id,
    className: "form-control",
    value: value ?? "",
    onChange: (event) => onChange(event.target.value),
    "aria-describedby": hintId,
  };

  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      {type === "textarea" ? (
        <textarea {...controlProps} rows={rows} />
      ) : type === "select" ? (
        <select {...controlProps}>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input {...controlProps} type={type} />
      )}
      {hint && (
        <div id={hintId} className="form-text">
          {hint}
        </div>
      )}
    </div>
  );
}