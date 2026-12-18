import { useState, useEffect } from "react";
import "./App.css";
import ComicListDesktop from "./components/ComicListDesktop";
import AppHeader from "./components/AppHeader/AppHeader";
import Timeline from "./components/Timeline/Timeline";
import ReadingLog from "./components/ReadingLog/ReadingLog";
import Characters from "./components/Characters/Characters";
import useHashRoute from "./hooks/useHashRoute";

const isTokenExpired = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
};

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const { page, comicId, character, navigate } = useHashRoute();

  // Switching screens starts at the top. Only `page` is a dependency: a comic
  // deep-link (#/comic/<id>) scrolls itself, and clearing that hash afterwards
  // must not yank the page back up.
  useEffect(() => {
    if (!comicId) window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, character]);

  useEffect(() => {
    const savedToken = localStorage.getItem("mct_token");
    const savedUser = localStorage.getItem("mct_user");
    if (savedToken && savedUser && !isTokenExpired(savedToken)) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    } else {
      localStorage.removeItem("mct_token");
      localStorage.removeItem("mct_user");
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.message || "Login failed");
        return;
      }
      const userData = { name: data.username || email };
      localStorage.setItem("mct_token", data.token);
      localStorage.setItem("mct_user", JSON.stringify(userData));
      setToken(data.token);
      setUser(userData);
      setShowLogin(false);
      setEmail("");
      setPassword("");
    } catch {
      setLoginError("Connection error — is the server running?");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("mct_token");
    localStorage.removeItem("mct_user");
    setToken(null);
    setUser(null);
  };

  return (
    <div className="App">
      <AppHeader
        title="Marvel Trackr"
        user={user}
        onLogin={() => setShowLogin(true)}
        onLogout={handleLogout}
        page={page}
      />
      {page === "timeline" ? (
        <Timeline onFindInCollection={(comic) => navigate(`#/comic/${comic._id}`)} />
      ) : page === "characters" ? (
        <Characters
          name={character}
          onFindInCollection={(comic) => navigate(`#/comic/${comic._id}`)}
        />
      ) : page === "reading" ? (
        <ReadingLog onFindInCollection={(comic) => navigate(`#/comic/${comic._id}`)} />
      ) : (
        <ComicListDesktop
          isOwner={!!user}
          token={token}
          focusComicId={comicId}
          onFocusHandled={() => navigate("#/", { replace: true })}
        />
      )}

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span className="app-footer-brand display">Marvel Trackr</span>
          <span className="app-footer-note">
            A reading log by Isaac N. Fan project, not affiliated with Marvel.
          </span>
        </div>
      </footer>

      {showLogin && (
        <div className="login-overlay" onClick={() => setShowLogin(false)}>
          <div
            className="login-modal"
            role="dialog"
            aria-labelledby="login-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="login-head">
              <h2 id="login-title" className="login-title display">Sign in</h2>
              <button
                className="icon-btn"
                onClick={() => setShowLogin(false)}
                aria-label="Close"
                type="button"
              >
                ✕
              </button>
            </div>
            <form className="login-form" onSubmit={handleLogin}>
              <label className="field">
                <span className="field-label">Email</span>
                <input
                  className="field-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </label>
              <label className="field">
                <span className="field-label">Password</span>
                <input
                  className="field-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
              {loginError && <p className="login-error">{loginError}</p>}
              <button
                className="btn btn--red btn--block"
                type="submit"
                disabled={isLoggingIn}
              >
                {isLoggingIn ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
