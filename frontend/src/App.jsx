import "./App.css";
import { useState, useEffect, useEffectEvent, useRef } from "react";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Spinner from "react-bootstrap/Spinner";
import mockDatabase from './mockDatabase.json'

//temp repopage
import TempRepoPage from "./TempRepoPage"
import SearchPage from "./SearchPage"

function getUsernameFromPath () {
    const pathname = window.location.pathname;
    const elements = pathname.split("/");
    return elements[1];
  }

const App = () => {
  
  const [avatar, setGitAvatar] = useState(null);
  const [name, setGitName] = useState(null);
  const [input, setInput] = useState("");
  const [createdAt, setCreatedAt] = useState(null);
  const [followers, setFollowers] = useState(null);
  const [publicRepos, setPublicRepos] = useState(null);
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // "search" | "loading" | "profile" | "repoPage"
  // start on "loading" for /<username>, so the search page never flashes
  const [page, setPage] = useState(() =>
    getUsernameFromPath() ? "loading" : "search",
  );

  // identifies the newest search, so slower older ones are ignored
  const latestRequest = useRef(0);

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
  async function loadAccount(username, requestId, refresh = false) {
    const [acc, userRepos] = await Promise.all([
      getGitAccount(username, refresh),
      getGitRepos(username, refresh),
    ]);
    if (!acc || requestId !== latestRequest.current) return false;
    setRepos(userRepos);
    setGitAvatar(acc.avatarUrl);
    setGitName(acc.login);
    setCreatedAt(acc.createdAt);
    setFollowers(acc.followers);
    setPublicRepos(acc.publicRepos);
    return true;
  }

  function clearProfile() {
    setRepos([]);
    setGitAvatar(null);
    setGitName(null);
    setCreatedAt(null);
    setFollowers(null);
    setPublicRepos(null);
  }

  // change the address bar without reloading the page
  function updateUrl(path) {
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path);
    }
  }

  // loadingPage is what to show while waiting for the result
  async function searchUser(searchName, loadingPage = "search") {
    const requestId = ++latestRequest.current;
    clearProfile(); // never show the previous user's data
    setPage(loadingPage);
    setError("");
    setLoading(true);
    try {
      const found = await loadAccount(searchName, requestId);
      if (requestId !== latestRequest.current) return;
      if (found) {
        updateUrl(`/${encodeURIComponent(searchName)}`);
        setPage("profile");
      } else {
        setError(`Could not find GitHub user "${searchName}".`);
        setPage("search");
      }
    } catch {
      if (requestId !== latestRequest.current) return;
      setError("Something went wrong. Please try again.");
      setPage("search");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    searchUser(trimmed);
  }

  function goToSearch() {
    latestRequest.current++; // cancel any search still loading
    setLoading(false);
    clearProfile();
    setInput("");
    setError("");
    setPage("search");
    updateUrl("/");
  }

  // opening /<username> directly loads that profile
  const loadFromUrl = useEffectEvent(() => {
    const urlName = getUsernameFromPath();
    if (urlName) searchUser(urlName, "loading");
  });

  useEffect(() => {
    // intentional: loads the profile once on startup
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFromUrl();
  }, []);

  // Back and Forward buttons: show whatever the URL now says
  const handlePopState = useEffectEvent(() => {
    const urlName = getUsernameFromPath();
    if (!urlName) {
      goToSearch();
    } else if (urlName.toLowerCase() !== name?.toLowerCase()) {
      // same name means only the #hash changed, so there is nothing to load
      searchUser(urlName, "loading");
    }
  });

  useEffect(() => {
    const listener = () => handlePopState();
    window.addEventListener("popstate", listener);
    return () => window.removeEventListener("popstate", listener);
  }, []);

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
  if (page === "loading") {
    return (
      <section className="search-page">
        <Spinner animation="border" role="status" className="search-spinner">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </section>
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
