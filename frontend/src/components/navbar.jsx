import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import LoginButton from "./LoginButton.jsx";

function NavigationBar({
  name,
  onBrandClick,
  onHomeClick,
  isOwner,
  showHomeLink,
  showEditButton,
  onEditClick,
  isEditing,
  onSaveEdit,
  onCancelEdit,
  canSaveEdit,
  isSavingEdit,
}) {
  return (
    <Navbar expand="lg" className="nav-bar">
      <Container fluid className="nav-container">
        <Navbar.Brand className="brand-link" onClick={onBrandClick}>
          {name || "Github Portfolio"}
        </Navbar.Brand>
        <Nav className="me-auto">
          {showHomeLink && (
            <Nav.Link href="#home" onClick={onHomeClick}>
              Home
            </Nav.Link>
          )}
        </Nav>
        {isOwner && showEditButton && (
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
        )}
        <div className="d-flex justify-content-end p-2">
          <LoginButton/>
        </div>
      </Container>
    </Navbar>
  );
}

export default NavigationBar;
