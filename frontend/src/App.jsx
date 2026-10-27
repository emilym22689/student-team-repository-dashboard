import "./App.css";
import { useState, useEffect } from "react";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";

const App = () => {
  
  const [avatar, setGitAvatar] = useState(null);
  const [name, setGitName] = useState(null);

  useEffect(() => {
    addGitAvatar();
    addGitName();
  } , []);

  async function getGitAccount() {
    const response = await fetch("https://api.github.com/users/stoltzenburg");
    const json = await response.json();

    console.log(json);
    return json;
  }

  async function addGitAvatar() {
    const acc = await getGitAccount();
    setGitAvatar(acc.avatar_url);
  }

  async function addGitName() {
    const acc = await getGitAccount();
    setGitName(acc.login);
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
        <Nav.Link href="#signin" id="signin">Sign In</Nav.Link>
      </Navbar>
        <div>
        <img src={avatar}></img>
        <h1>{name}</h1>
        </div>
      </section>
    </>
  );
};

export default App;
