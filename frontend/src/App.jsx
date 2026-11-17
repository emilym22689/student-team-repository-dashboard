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

const App = () => {
  
  const [username, setUsername] = useState(null);
  const [avatar, setGitAvatar] = useState(null);
  const [name, setGitName] = useState(null);
  const [input, setInput] = useState("");
  const [createdAt, setCreatedAt] = useState(null);
  const [followers, setFollowers] = useState(null);
  const [publicRepos, setPublicRepos] = useState(null);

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
    const acc = await getGitAccount(username, refresh);
    if (!acc) return;
    setGitAvatar(acc.avatarUrl);
    setGitName(acc.login);
    setCreatedAt(acc.createdAt);
    setFollowers(acc.followers);
    setPublicRepos(acc.publicRepos);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setUsername(trimmed);
    loadAccount(trimmed);
  }

  /* temp json proof of concept for database */
  useEffect(() => {
    fetch('/mockDatabase.json')
    .then(response => response.json())
    .then(data => console.log(data));
  }, [])
  
  const [page, setPage] = useState("home");
  if (page === "repoPage") {
    return (
      <div className="repo-page">
        <TempRepoPage />
        <button className="back-button" onClick={() => setPage("home")}>
          Back
        </button>
      </div>
    );
  }
  return (
    <>
      <section>
        <Navbar expand="lg" className="nav-bar">
      <Container>
        <Navbar.Brand href="#home">Github Portfolio</Navbar.Brand>
          <Nav className="me-auto">
            <Nav.Link href="#home" id="home">Home</Nav.Link>
            <Nav.Link href="#repos">Repos</Nav.Link>
          </Nav>
      </Container>
        <form className="signin" id ='articleForm' onSubmit={handleSubmit}>
           <input className="signin-txt" id="textInput" type="text" value={input}
           onChange={(e) => setInput(e.target.value)}
            ></input>
        <button className="signin-btn" type="submit">Sign In</button>
        </form>
      </Navbar>

    {/* when signed in show profile info  */}
    {name ? (
      <div className="repo-page">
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
              {/* temporary repo cards */}
              <Col>
                <div className="repo-card" onClick={() => setPage("repoPage")}>
                    <h3>Repo 1</h3>
                  <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Nulla, error!</p>

                </div>
              </Col>
              <Col>
                <div className="repo-card" onClick={() => setPage("repoPage")}>
                  <h3>Repo 2</h3>
                  <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Nihil, laudantium!</p>
                </div>
              </Col>
              <Col>
                <div className="repo-card" onClick={() => setPage("repoPage")}>
                  <h3>Repo 3</h3>
                  <p>Lorem ipsum dolor sit amet, consectetur adipisicing elit. Nam, veniam.</p>
                </div>
              </Col>
            </Row>
          </div>
        </div>
      </div>
      
    ) : (
      //text for when not signed in
      <h1 className="signin-blnk">Sign In to View Github Portfolio</h1> 
    )
     
    }
         
      </section>
    </>
  );

};

export default App;
