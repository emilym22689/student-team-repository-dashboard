import "./App.css";
import { useState, useEffect } from "react";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import mockDatabase from './mockDatabase.json'

//temp repopage
import TempRepoPage from "./TempRepoPage"
import SearchPage from "./SearchPage"

const App = () => {
  
  const [username, setUsername] = useState(null);
  const [avatar, setGitAvatar] = useState(null);
  const [name, setGitName] = useState(null);
  const [input, setInput] = useState("");
  const [createdAt, setCreatedAt] = useState(null);
  const [followers, setFollowers] = useState(null);
  const [publicRepos, setPublicRepos] = useState(null);
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState("search"); // "search" | "profile" | "repoPage"

  async function getGitRepos(username, refresh = false) {
    const response = await fetch(
      `/api/github/users/${encodeURIComponent(username)}/repos${refresh ? "?refresh=true" : ""}`,
    );
    if (!response.ok) return [];
    return response.json();
  }

  async function getGitAccount(username, refresh = false) {
    const response = await fetch(
      `/api/github/users/${encodeURIComponent(username)}${refresh ? "?refresh=true" : ""}`,
    );
    if (!response.ok) return null;
    const json = await response.json();

    console.log(json);
    return json;
  }

  // pass refresh = true (e.g. from a Refresh button) to bypass the database
  async function loadAccount(username, refresh = false) {
    const [acc, userRepos] = await Promise.all([
      getGitAccount(username, refresh),
      getGitRepos(username, refresh),
    ]);
    if (!acc) return false;
    setRepos(userRepos);
    setGitAvatar(acc.avatarUrl);
    setGitName(acc.login);
    setCreatedAt(acc.createdAt);
    setFollowers(acc.followers);
    setPublicRepos(acc.publicRepos);
    return true;
  }

  function clearProfile() {
    setUsername(null);
    setRepos([]);
    setGitAvatar(null);
    setGitName(null);
    setCreatedAt(null);
    setFollowers(null);
    setPublicRepos(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    clearProfile(); // never show the previous user's data
    setError("");
    setLoading(true);
    setUsername(trimmed);
    try {
      const found = await loadAccount(trimmed);
      if (found) {
        setPage("profile");
      } else {
        setError(`Could not find GitHub user "${trimmed}".`);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function goToSearch() {
    clearProfile();
    setInput("");
    setError("");
    setPage("search");
  }

  /* temp json proof of concept for database */
  useEffect(() => {
    fetch('/mockDatabase.json')
    .then(response => response.json())
    .then(data => console.log(data));
  }, [])
  
  if (page === "repoPage") {
    return (
      <div className="repo-page">
        <TempRepoPage />
        <button className="back-button" onClick={() => setPage("profile")}>
          Back
        </button>
      </div>
    );
  }
  if (page === "search") {
    return (
      <SearchPage
        input={input}
        setInput={setInput}
        onSubmit={handleSubmit}
        loading={loading}
        error={error}
      />
    );
  }
  return (
    <>
      <section>
        <Navbar expand="lg" className="nav-bar">
      <Container>
        <Navbar.Brand className="brand-link" onClick={goToSearch}>
          {name}
        </Navbar.Brand>
          <Nav className="me-auto">
            <Nav.Link href="#home" id="home">Home</Nav.Link>
            <Nav.Link href="#repos">Repos</Nav.Link>
          </Nav>
      </Container>
      </Navbar>

    {/* when signed in show profile info  */}
    {      <div className="repo-page">
        <div className="profile-container">
          <img className="avatar" src={avatar}></img>
          <div className="profile-info">
            <h2 className="name">{name}</h2>
            <p>Created on: {createdAt}</p>
            <p>Followers: {followers}</p>
            <p>Public Repos: {publicRepos}</p>
            <p>Description: {mockDatabase.userDescription} </p> 
            <p>Contact: {mockDatabase.userContact} </p>
            <button className="edit-btn">Edit</button>
          </div>
        </div>  
        <div className="repo-container" id="repos">
          <h1 className="prj-title">Projects</h1>
          <p>Select projects to show.</p>
        <div className="repo-grid">
            <Row xs={1} sm={2} md={3} lg={4} className="g-3">
              {repos.map((repo) => (
                <Col key={repo.name}>
                  <div className="repo-card" onClick={() => setPage("repoPage")}>
                    <h3>{repo.name}</h3>
                    <p>{repo.description}</p>
                  </div>
                </Col>
              ))}
            </Row>
          </div>
        </div>
      </div>
    }
         
      </section>
    </>
  );

};

export default App;
