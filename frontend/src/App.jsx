import "./App.css";
import { useState, useEffect, useRef } from "react";

import NavigationBar from "./components/navbar";
import EditProfile from "./components/EditProfile";
import ReposGrid from "./components/ReposGrid";
import RepoPage from "./components/RepoPage";
import SearchPage from "./SearchPage";
import { useAuth, useCanEdit, authHeader } from "./components/Auth"

//temp test
//hides repos for accounts that havent been created before
// const HIDE_NEW_ACCOUNT_REPOS = import.meta.env.VITE_HIDE_NEW_ACCOUNT_REPOS !== "false";
const HIDE_NEW_ACCOUNT_REPOS = import.meta.env.VITE_HIDE_NEW_ACCOUNT_REPOS === "true";

const callBackend = (username, suffix = "") =>
  fetch(`/api/github/users/${encodeURIComponent(username)}${suffix}`);

async function getGitAccount(username, refresh = false) {
    const response = await fetch(
      `/api/github/users/${encodeURIComponent(username)}${refresh ? "?refresh=true" : ""}`,
    );
    if(response.status === 404) return null;
    if([502, 503, 504].includes(response.status)) {
      throw new Error(
        "The backend can't be reach."
      )
    }
    if (!response.ok) return null;
    const json = await response.json();

    console.log(json);
    return json;
  }

  async function getGitRepos(username, refresh = false) {
    const response = await callBackend(
      username,
      `/repos${refresh ? "?refresh=true" : ""}`,
    );
    if (!response.ok) {
      const message = `Repos request failed with status ${response.status}`;
      console.warn(message);
      if (refresh) throw new Error(message);
      return [];
    }
    return response.json();
}

  // PUT the owner's edits; the backend checks the signed-in user owns the page
  async function saveToBackend(url, body) {
    const response = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`Save failed with status ${response.status}`);
  }

  const repoKey = (repo) =>
  repo.id ?? repo.githubRepoId ?? repo.github_repo_id ?? repo.repoId ?? repo.name;

  const getUsernameFromPath = () => window.location.pathname.split("/")[1];

  // change the address bar without reloading the page
  function updateUrl(path) {
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path);
    }
  }

const App = () => {
  //profile data
  const [profile, setProfile] = useState(null);
  const [repos,setRepos] = useState([]);
  const [refreshingRepos, setRefreshingRepos] = useState(false);
  const [repoRefreshError, setRepoRefreshError] = useState("");

  //edits
  const [repoEdits, setRepoEdits] = useState({});
  const [profileEdits, setProfileEdits] = useState({});

  //screen state
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState("search");
  const [selectedRepoId, setSelectedRepoId] = useState(null);

  //edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [editStatus, setEditStatus] = useState({canSave: false, saving: false});
  const editActionsRef = useRef(null);

  const latestRequest = useRef(0);
  const startedFromUrl = useRef(false)

  const [cameFromSignIn] = useState(() =>
    new URLSearchParams(window.location.hash.slice(1)).has("token"),
  );
  const signInHandled = useRef(false);

  //who is signed in
  const {user, login, logout} = useAuth();
  const name = profile?.name ?? null;
  const canEdit = useCanEdit(name);

  //temp test
  const isOwner = canEdit;

  //what screen shows
  // repos the owner never chose for (visibility null) fall back to the default;
  // an explicit false from the database stays hidden
  const defaultVisible = !HIDE_NEW_ACCOUNT_REPOS;
  const allRepos = repos.map((repo) => ({
    ...repo,
    visibility: repo.visibility ?? defaultVisible,
    ...repoEdits[repo.id],
  }));

  const selectedRepo = allRepos.find((repo) => repo.id === selectedRepoId) ?? null;
  const extras = {
    description: "",
    contact: "",
    tags: [],
    avatarUrl: "",
    ...profileEdits[name],
  };
  //unsaved changes
  const hasUnsavedChanges = isEditing && isOwner && editStatus.canSave;

  function confirmLeave() {
    return !hasUnsavedChanges || window.confirm("You have unsaved changes. Leave and discard them?");
  }

  // go to a page and always end edit mode
  function goTo(nextPage) {
    setIsEditing(false);
    setPage(nextPage);
  }

  // pass refresh = true (rom a Refresh button) to bypass the database
  async function loadAccount(username, requestId, refresh = false) {
    const [acc, userRepos] = await Promise.all([
      getGitAccount(username, refresh),
      getGitRepos(username, refresh),
    ]);
    if (!acc || requestId !== latestRequest.current) return false;
    setRepos(userRepos.map((repo) => ({ ...repo, id: repoKey(repo)})));
    // everything saved comes from the database now, so drop any local overrides
    setRepoEdits({});
    setProfileEdits((current) => ({ ...current, [acc.login]: acc.extras ?? {} }));
    setProfile({
      avatar: acc.avatarUrl,
      name: acc.login,
      createdAt: acc.createdAt?.split("T")[0],
      followers: acc.followers,
      publicRepos: acc.publicRepos,
    });
    return true;
  }

  function clearProfile() {
    setProfile(null);
    setRepos([]);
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
      }
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      console.error(err); 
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
    goTo("search");
    updateUrl("/");
  }

  //sign in and out
  function handleSignIn() {
    sessionStorage.setItem("signInReturn", window.location.pathname);
    login();
  }

  function handleSignOut() {
    if(
      hasUnsavedChanges && !window.confirm("You have unsaved changes. Singing out will discard them. Sign out anyways?")
    ) {
      return;
    }
    setIsRepoEditing(false)
    logout();
  }

  //portfolio shortcut when logged in
  function openMyPortfolio() {
    if (user && confirmLeave()) searchUser(user.login);
  }

  function handleCancelEdit() {
    if (editActionsRef.current) editActionsRef.current.cancel();
    else setIsEditing(false);
  }

  // saves to the database first; throws if it fails so the edit form can show its error
  async function handleRepoSave(repoId, updates) {
    const repo = repos.find((r) => r.id === repoId);
    if (!repo) throw new Error("Repo not found");
    // always store the visibility the owner currently sees, so saving any other
    // field doesn't create a row that silently hides the repo
    const shown = allRepos.find((r) => r.id === repoId)?.visibility;
    await saveToBackend(
      `/api/portfolio/repos/${encodeURIComponent(name)}/${encodeURIComponent(repo.name)}`,
      { visibility: shown, ...updates },
    );
    setRepoEdits((current) => ({ ...current, [repoId]: { ...current[repoId], ...updates } }));
  }

  // the visibility checkbox has no form to show an error in
  async function handleToggleVisibility(repoId, visibility) {
    setRepoRefreshError("");
    try {
      await handleRepoSave(repoId, { visibility });
    } catch (err) {
      console.error("Could not save visibility:", err);
      setRepoRefreshError("Could not save your change. Please try again.");
    }
  }

  async function refreshRepos() {
    if (!name || refreshingRepos) return;
    setRefreshingRepos(true);
    setRepoRefreshError("");
    try {
      const latestRepos = await getGitRepos(name, true);
      setRepos(latestRepos.map((repo) => ({ ...repo, id: repoKey(repo) })));
      setRepoEdits({}); // the refreshed list already includes the saved edits
    } catch (err) {
      console.error("Could not refresh repositories from GitHub:", err);
      setRepoRefreshError("Could not refresh repositories from GitHub. Please try again.");
    } finally {
      setRefreshingRepos(false);
    }
  }

  async function handleProfileSave(updates) {
    await saveToBackend(`/api/portfolio/users/${encodeURIComponent(name)}`, updates);
    setProfileEdits((current) => ({ ...current, [name]: { ...current[name], ...updates } }));
  }

  //if viewer stops being owner, end edit
  useEffect(() => {
    if(!isOwner) setIsEditing(false);
  }, [isOwner]);

  useEffect(() => {
      if (page === "repoPage" && (!selectedRepo || (!isOwner && !selectedRepo.visibility))) {
        goTo("profile");
      }
    }, [page, isOwner, selectedRepo]);

    useEffect(() => {
    const fromUrl = getUsernameFromPath();
    if (fromUrl) {
      startedFromUrl.current = true;
      searchUser(decodeURIComponent(fromUrl));
    }
  }, []);

  //after signing in, go back to profile you were viewing, or to your own profile if you signed in from search page
   useEffect(() => {
    if (!user || !cameFromSignIn || signInHandled.current) return;
    signInHandled.current = true;
    if (startedFromUrl.current) return;
    const returnTo = sessionStorage.getItem("signInReturn");
    sessionStorage.removeItem("signInReturn");
    const viewedBefore = returnTo && returnTo !== "/" ? decodeURIComponent(returnTo.slice(1)) : null;
    searchUser(viewedBefore ?? user.login);
  }, [user]);
  
  return (
    <main>
      {/* {!HIDE_NEW_ACCOUNT_REPOS && (
        <div style={{ background: "#fff3cd", padding: "4px 12px", fontSize: "0.85rem" }}>
          DEV: new accounts show all their repos (VITE_HIDE_NEW_ACCOUNT_REPOS=false).
        </div>
      )} */}

      <NavigationBar
        name={name}
        user={user}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onMyPortfolio={openMyPortfolio}
        onBrandClick={() => confirmLeave() && goToSearch()}
        onHomeClick={() => confirmLeave() && goTo("search")}
        showHomeLink={page !== "search"}
        canEditHere={isOwner && page !== "search"}
        isEditing={isEditing && isOwner}
        onEditClick={() => isOwner && setIsEditing(true)}
        onSaveEdit={() => editActionsRef.current?.save()}
        onCancelEdit={handleCancelEdit}
        canSaveEdit={editStatus.canSave}
        isSavingEdit={editStatus.saving}
      />

      {page === "search" && (
        <SearchPage
          input={input}
          setInput={setInput}
          onSubmit={handleSubmit}
          loading={loading}
          error={error}
        />
      )}

      {page === "profile" && profile && (
        <div className="home">
          <EditProfile
            profile={profile}
            extras={extras}
            isOwner={isOwner}
            isEditing={isEditing}
            setIsEditing={setIsEditing}
            onSave={handleProfileSave}
            editActionsRef={editActionsRef}
            onEditStatusChange={setEditStatus}
          />
          <ReposGrid
            key={name}
            repos={allRepos}
            isOwner={isOwner}
            onRefresh={refreshRepos}
            refreshing={refreshingRepos}
            refreshError={repoRefreshError}
            onToggleVisibility={handleToggleVisibility}
            onOpenRepo={(repoId) => {
              setSelectedRepoId(repoId);
              goTo("repoPage");
            }}
          />
        </div>
      )}
     {page === "repoPage" && selectedRepo && (
        <div className="repo-page">
          <RepoPage
            repo={selectedRepo}
            onBack={() => confirmLeave() && goTo("profile")}
            isOwner={isOwner}
            onSave={handleRepoSave}
            isEditing={isEditing && isOwner}
            setIsEditing={setIsEditing}
            editActionsRef={editActionsRef}
            onEditStatusChange={setEditStatus}
          />
        </div>
      )}
    </main>
  );

};

export default App;
