function Profile({ profile, description, contact, tags = [] }) {
  return (
    <div className="profile-container" id="home">
      <div className="profile-head">
        {profile.avatar && (
        <img className="avatar" src={profile.avatar} alt={`${profile.name}'s avatar`} />
        )}
        <div className="profile-info">
          <h2 className="name">{profile.name}</h2>
          <p>Created on: {profile.createdAt}</p>
          <p>Followers: {profile.followers}</p>
          <p>Public Repos: {profile.publicRepos}</p>
         
        </div>
      </div>
      
      <div className="profile-description">
        <p>Description: {description || "User has not set a description."}</p>
        <p>Contact: {contact || "User has not set up their contact information"}</p>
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
