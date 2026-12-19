import { useLayoutEffect, useRef, useState } from "react";

function Profile({ profile, description, contact, tags = [] }) {
  const usernameRef = useRef(null);
  const [usernameFontSize, setUsernameFontSize] = useState(44);
  const [wrapUsername, setWrapUsername] = useState(false);

  useLayoutEffect(() => {
    const username = usernameRef.current;
    const profileInfo = username?.parentElement;
    if (!username || !profileInfo) return undefined;

    const fitUsername = () => {
      const maxFontSize = 44;
      const minFontSize = 14;
      const originalFontSize = username.style.fontSize;
      const originalWhiteSpace = username.style.whiteSpace;

      username.style.fontSize = `${maxFontSize}px`;
      username.style.whiteSpace = "nowrap";
      const availableWidth = username.clientWidth;
      const textWidth = username.scrollWidth;
      username.style.fontSize = originalFontSize;
      username.style.whiteSpace = originalWhiteSpace;

      const fontSize = textWidth > availableWidth && textWidth > 0
        ? Math.max(minFontSize, Math.floor(maxFontSize * availableWidth / textWidth))
        : maxFontSize;
      const needsWrap = textWidth * fontSize / maxFontSize > availableWidth;

      setUsernameFontSize((current) => current === fontSize ? current : fontSize);
      setWrapUsername((current) => current === needsWrap ? current : needsWrap);
    };

    fitUsername();
    const observer = new ResizeObserver(fitUsername);
    observer.observe(profileInfo);
    return () => observer.disconnect();
  }, [profile.name]);

  return (
    <div className="profile-container" id="home">
      <div className="profile-head">
        {profile.avatar && (
        <img className="avatar" src={profile.avatar} alt={`${profile.name}'s avatar`} />
        )}
        <div className="profile-info">
          <h2
            ref={usernameRef}
            className={`name${wrapUsername ? " is-wrapped" : ""}`}
            style={{ fontSize: `${usernameFontSize}px` }}
          >
            {profile.name}
          </h2>
          <p><b>Created on:</b> {profile.createdAt}</p>
          <p><b>Followers:</b> {profile.followers}</p>
          <p><b>Public Repos:</b> {profile.publicRepos}</p>
         
        </div>
      </div>
      
      <div className="profile-description">
        <p><b>Description:</b> {description || "User has not set a description."}</p>
        <p><b>Contact:</b> {contact || "User has not set up their contact information"}</p>
      </div>
      {tags.length > 0 && (
        <ul className="profile-tags list-inline">
          {tags.map((tag) => (
            <li key={tag} className="list-inline-item badge">
              {tag}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Profile;
