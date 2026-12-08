import Col from "react-bootstrap/Col";
import Row from "react-bootstrap/Row";

function Repos({ repos, onSelectRepo }) {
  return (
    <div className="repo-container" id="repos">
      <h1 className="prj-title">Projects</h1>
      <p>Select projects to show.</p>
      <div className="repo-grid">
        <Row xs={1} sm={2} md={3} lg={4} className="g-3">
          {repos.map((repo) => (
            <Col key={repo.id ?? repo.name}>
              <button
                className="repo-card"
                type="button"
                onClick={() => onSelectRepo(repo)}
              >
                <h3>{repo.name}</h3>
                <p>{repo.description}</p>
              </button>
            </Col>
          ))}
        </Row>
      </div>
    </div>
  );
}

export default Repos;
