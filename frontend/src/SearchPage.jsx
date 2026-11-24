import Spinner from "react-bootstrap/Spinner";

function SearchPage({ input, setInput, onSubmit, loading, error }) {
  return (
    <section className="search-page">
      <h1 className="search-title">Github Portfolio</h1>
      <p>Search for a GitHub username to view their portfolio.</p>
      <form className="signin" onSubmit={onSubmit}>
        <input
          className="signin-txt"
          type="text"
          placeholder="GitHub username"
          value={input}
          disabled={loading}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="signin-btn" type="submit" disabled={loading}>
          Search
        </button>
      </form>
      {loading && (
        <Spinner animation="border" role="status" className="search-spinner">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      )}
      {error && !loading && <p className="search-error">{error}</p>}
    </section>
  );
}

export default SearchPage;
