import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import LoginButton from "./LoginButton.jsx";

function EditControls({isEditing, onEdit, onSave, onCancel, canSave, saving}) {
  if(!isEditing) {
    return (
      <button
        type="button"
        className="edit-btn"
        onClick={onEdit}
        aria-label="Edit this page"
        title="Edit"
      >
        <span className="material-symbols-outlined" aria-hidden="true">edit</span>
      </button>
    );
  }

  return (
    <div className="d-flex gap-2">
      <button
        type="button"
        className="btn btn-primary btn-sm save-btn"
        onClick={onSave}
        disabled={!canSave || saving}
      >
        {saving ? "Saving..." : "Save"}
      </button>
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm cancel-btn"
        onClick={onCancel}
        disabled={saving}
      >
        Cancel
      </button>
    </div>
  );
}

export default function NavigationBar({
  name,
  user,
  onSignIn,
  onSignOut,
  onMyPortfolio,
  onBrandClick,
  onHomeClick,
  showHomeLink,
  canEditHere,
  isEditing,
  onEditClick,
  onSaveEdit,
  onCancelEdit,
  canSaveEdit,
  isSavingEdit,
}) {
  return (
    <Navbar expand="lg" className="nav-bar">
      <Container fluid className="nav-container">
        <Navbar.Brand className="brand-link" href="/" onClick={onBrandClick}>Github Portfolio
        </Navbar.Brand>
        <Nav className="me-auto">
          {showHomeLink && (
            <Nav.Link href="#home" onClick={onHomeClick}>
              Home
            </Nav.Link>
          )}
          {user && (
            <Nav.Link onClick={onMyPortfolio}>
              My portfolio
            </Nav.Link>
          )}
        </Nav>
        {/* {isOwner && showEditButton && (
          isEditing ? (
            <div className="nav-edit-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onSaveEdit}
                disabled={!canSaveEdit || isSavingEdit}
              >
                {isSavingEdit ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                className="btn btn-outline-light btn-sm"
                onClick={onCancelEdit}
                disabled={isSavingEdit}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="nav-edit-btn"
              onClick={onEditClick}
              aria-label="Edit this project"
              title="Edit"
            >
              <span className="material-symbols-outlined" aria-hidden="true">edit</span>
            </button>
          )
        )} */}
        {canEditHere && (
            <EditControls
              isEditing={isEditing}
              onEdit={onEditClick}
              onSave={onSaveEdit}
              onCancel={onCancelEdit}
              canSave={canSaveEdit}
              saving={isSavingEdit}
            />
        )}
        
        <div className="d-flex justify-content-end p-2">
          <LoginButton onSignIn={onSignIn} onSignOut={onSignOut} />
        </div>
      </Container>
    </Navbar>
  );
}

