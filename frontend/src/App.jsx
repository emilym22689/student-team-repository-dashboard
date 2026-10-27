import "./App.css";
import { useState, useEffect } from "react";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";

const App = () => {
  
  const [username, setUsername] = useState(null);
  const [avatar, setGitAvatar] = useState(null);
  const [name, setGitName] = useState(null);
  const [input, setInput] = useState("");
  const [createdAt, setCreatedAt] = useState(null);
  const [followers, setFollowers] = useState(null);
  const [publicRepos, setPublicRepos] = useState(null);

  async function getGitAccount(username) {
    const response = await fetch(`https://api.github.com/users/${username}`);
    if (!response.ok) return null;
    const json = await response.json();

    console.log(json);
    return json;
  }

  async function loadAccount(username) {
    const acc = await getGitAccount(username);
    if (!acc) return;
    setGitAvatar(acc.avatar_url);
    setGitName(acc.login);
    setCreatedAt(acc.created_at);
    setFollowers(acc.followers);
    setPublicRepos(acc.public_repos);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setUsername(trimmed);
    loadAccount(trimmed);
  }

  return (
    <>
      <section>
        <Navbar expand="lg" className="bg-body-tertiary">
      <Container>
        <Navbar.Brand href="#home">Github Portfolio</Navbar.Brand>
          <Nav className="me-auto">
            <Nav.Link href="#home" id="signin">Home</Nav.Link>
          </Nav>
      </Container>
        <form id ='articleForm' onSubmit={handleSubmit}>
           <input id="textInput" type="text" value={input}
           onChange={(e) => setInput(e.target.value)}
            ></input>
        <button type="submit">Sign In</button>
        </form>
      </Navbar>
        <div>
        <img src={avatar}></img>
        <h1>{name}</h1>
        <h3>{createdAt}</h3>
        <p>{followers}</p>
        <p>{publicRepos}</p>
        </div>
      </section>
    </>
  );
};

export default App;
