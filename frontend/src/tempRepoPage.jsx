import "./App.css";
import "./temp.css";
import { useState, useEffect } from "react";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";

function TempRepoPage({ input, setInput }) {
  return (
    <>
      <section>
        <Navbar expand="lg" className="nav-bar">
          <Container fluid>
            <Navbar.Brand href="#home">Github Portfolio</Navbar.Brand>
            <Nav className="me-auto">
              <Nav.Link href="#home" id="home">Home</Nav.Link>
              <Nav.Link href="#repos">Repos</Nav.Link>
            </Nav>
          </Container>
        </Navbar>

        <div className="repo-desc">
            <h1>Repo Title</h1>
            <h3>Description: </h3>
            <p>Your role: </p>
        </div>

        <div className="repo-demo">
            {/* img or video demo */}
            <h2>Demo</h2>
            
        </div>

        <div className="repo-info">
            <div className="contribution">
                <h2>Contribution</h2>
            </div>
            <div className="commit">
                <h2>Commits [Recent Activity]</h2>
            </div>
        </div>
        <div className="git-link">
            <h3>Want to see more?</h3>
            <button href="github.com">Github</button>
        </div>
      </section>
    </>
  );
}

export default TempRepoPage;