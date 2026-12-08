function Profile({ profile, description, contact }) {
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
        <p>Description: {description}</p>
        <p>Contact: {contact}</p>
      </div>
    </div>
  );
}

export default Profile;
