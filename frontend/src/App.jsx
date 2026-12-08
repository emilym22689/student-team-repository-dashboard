import "./App.css";
import { useState, useEffect, useRef } from "react";
import mockDatabase from "./mockDatabase.json";

import Profile from "./components/profile";
import Repos from "./components/Repos";
import RepoPage from "./components/RepoPage";
import NavigationBar from "./components/navbar";
import SearchPage from "./SearchPage";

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

  const [page, setPage] = useState("search"); 
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [isRepoEditing, setIsRepoEditing] = useState(false);
  const [editStatus, setEditStatus] = useState({ canSave: false, saving: false });
  const latestRequest = useRef(0);
  const editActionsRef = useRef(null);

  const isOwner = page !== "search"; // Temporary until authentication is added.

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
    setIsRepoEditing(false);
    setPage("search");
    updateUrl("/");
  }

  function handleRepoSave(repoId, updates) {
    setRepos((currentRepos) =>
      currentRepos.map((repo) =>
        repo.id === repoId ? { ...repo, ...updates } : repo,
      ),
    );
    setSelectedRepo((currentRepo) =>
      currentRepo?.id === repoId ? { ...currentRepo, ...updates } : currentRepo,
    );
  }

  /* temp json proof of concept for database */
  useEffect(() => {
    fetch('/mockDatabase.json')
    .then(response => response.json())
    .then(data => console.log(data));
  }, [])
  
  return (
    <main>
      <NavigationBar
        name={name}
        onBrandClick={goToSearch}
        onHomeClick={() => {
          setIsRepoEditing(false);
          setPage("profile");
        }}
        isOwner={isOwner}
        showHomeLink={page !== "search"}
        showEditButton={page === "repoPage"}
        onEditClick={() => setIsRepoEditing(true)}
        isEditing={isRepoEditing}
        onSaveEdit={() => editActionsRef.current?.save()}
        onCancelEdit={() => editActionsRef.current?.cancel()}
        canSaveEdit={editStatus.canSave}
        isSavingEdit={editStatus.saving}
      />
      {page === "search" ? (
        <SearchPage
          input={input}
          setInput={setInput}
          onSubmit={handleSubmit}
          loading={loading}
          error={error}
        />
      ) : page === "repoPage" ? (
        <div className="repo-page">
          <RepoPage
            repo={selectedRepo}
            onBack={() => {
              setIsRepoEditing(false);
              setPage("profile");
            }}
            isOwner={isOwner}
            onSave={handleRepoSave}
            isEditing={isRepoEditing}
            setIsEditing={setIsRepoEditing}
            editActionsRef={editActionsRef}
            onEditStatusChange={setEditStatus}
          />
        </div>
      ) : (
        <div className="home">
          <Profile
            profile={{ avatar, name, createdAt, followers, publicRepos }}
            description={mockDatabase.userDescription}
            contact={mockDatabase.userContact}
          />
          <Repos
            repos={repos}
            onSelectRepo={(repo) => {
              setSelectedRepo(repo);
              setIsRepoEditing(false);
              setPage("repoPage");
            }}
          />
        </div>
      )}
    </main>
  );

};

export default App;
