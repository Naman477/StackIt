import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';

const Profile = () => {
  const { id } = useParams(); // Get user ID from URL if viewing another user's profile
  const [profileUser, setProfileUser] = useState(null);
  const [userQuestions, setUserQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState([]);
  const currentUserId = localStorage.getItem('userId');

  const userIdToFetch = id || currentUserId; // Use ID from URL or current user's ID

  useEffect(() => {
    const fetchProfileData = async () => {
      if (!userIdToFetch) return; // Don't fetch if no user ID is available

      try {
        // Fetch user details
        const userRes = await axios.get(`/api/users/${userIdToFetch}`);
        setProfileUser(userRes.data);

        // Fetch user's questions
        const questionsRes = await axios.get(`/api/users/${userIdToFetch}/questions`);
        setUserQuestions(questionsRes.data);

        // Fetch user's answers
        const answersRes = await axios.get(`/api/users/${userIdToFetch}/answers`);
        setUserAnswers(answersRes.data);

      } catch (err) {
        console.error(err);
      }
    };
    fetchProfileData();
  }, [userIdToFetch]);

  // Function to determine badges based on user achievements
  const getUserBadges = (user, questions, answers) => {
    const badges = [];
    const reputation = user.reputation || 0;
    const questionCount = questions.length;
    const answerCount = answers.length;
    
    // Reputation badges
    if (reputation >= 1000) badges.push({ name: 'Expert', description: '1000+ reputation', icon: '👑' });
    else if (reputation >= 500) badges.push({ name: 'Advanced', description: '500+ reputation', icon: '🏆' });
    else if (reputation >= 100) badges.push({ name: 'Intermediate', description: '100+ reputation', icon: '⭐' });
    
    // Question badges
    if (questionCount >= 50) badges.push({ name: 'Questioner', description: '50+ questions asked', icon: '❓' });
    else if (questionCount >= 10) badges.push({ name: 'Curious', description: '10+ questions asked', icon: '🔍' });
    
    // Answer badges
    if (answerCount >= 100) badges.push({ name: 'Helper', description: '100+ answers provided', icon: '🦸' });
    else if (answerCount >= 25) badges.push({ name: 'Supporter', description: '25+ answers provided', icon: '🤝' });
    
    // Participation badges
    if (questionCount + answerCount >= 200) badges.push({ name: 'Active Member', description: '200+ total contributions', icon: '🔥' });
    
    // Accepted answer badge
    const acceptedAnswers = answers.filter(answer => answer.isAccepted).length;
    if (acceptedAnswers >= 10) badges.push({ name: 'Reliable', description: '10+ accepted answers', icon: '✅' });
    else if (acceptedAnswers >= 1) badges.push({ name: 'Helpful', description: 'First accepted answer', icon: '👍' });
    
    return badges;
  };

  if (!profileUser) {
    return <div className="text-center mt-5">Loading profile...</div>;
  }

  const badges = getUserBadges(profileUser, userQuestions, userAnswers);

  return (
    <div className="container mt-4">
      <div className="card shadow-sm p-4 mb-4">
        <div className="row">
          <div className="col-md-8">
            <h1 className="mb-3 text-primary">{profileUser.username}'s Profile</h1>
            <p className="text-muted">Email: {profileUser.email}</p>
            <p className="text-muted">Role: {profileUser.role}</p>
            <p className="text-muted">Reputation: <span className="badge bg-primary fs-6">{profileUser.reputation}</span></p>
            <p className="text-muted">Joined: {new Date(profileUser.createdAt).toLocaleDateString()}</p>
          </div>
          <div className="col-md-4 text-center">
            <div className="profile-avatar bg-light rounded-circle d-flex align-items-center justify-content-center mx-auto" 
                 style={{ width: '120px', height: '120px', fontSize: '48px' }}>
              {profileUser.username.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
        
        {/* Badges Section */}
        {badges.length > 0 && (
          <div className="mt-4">
            <h3 className="mb-3">Achievements</h3>
            <div className="d-flex flex-wrap gap-2">
              {badges.map((badge, index) => (
                <div key={index} className="badge bg-warning text-dark d-flex align-items-center" 
                     title={badge.description} style={{ fontSize: '1rem', padding: '0.75rem' }}>
                  <span className="me-2" style={{ fontSize: '1.2rem' }}>{badge.icon}</span>
                  <span>{badge.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <h2 className="mb-3">Questions by {profileUser.username}</h2>
      {userQuestions.length > 0 ? (
        userQuestions.map((question) => (
          <div key={question._id} className="card mb-3 shadow-sm question-item">
            <div className="card-body">
              <Link to={`/question/${question._id}`} className="text-decoration-none">
                <h5 className="card-title text-primary">{question.title}</h5>
              </Link>
              <p className="card-text text-muted mb-1">Asked on {new Date(question.createdAt).toLocaleDateString()}</p>
              <p className="card-text">
                <span className="badge bg-info text-dark me-1">Tags:</span>
                {question.tags.map(tag => (
                  <span key={tag._id} className="badge bg-secondary me-1">{tag.name}</span>
                ))}
              </p>
              <p className="card-text">
                <span className="badge bg-success">Answers: {question.answersCount}</span>
              </p>
            </div>
          </div>
        ))
      ) : (
        <p className="text-muted">No questions asked by this user yet.</p>
      )}

      <h2 className="mb-3 mt-4">Answers by {profileUser.username}</h2>
      {userAnswers.length > 0 ? (
        userAnswers.map((answer) => (
          <div key={answer._id} className="card mb-3 shadow-sm answer-item">
            <div className="card-body">
              <p className="card-text">Answer to: <Link to={`/question/${answer.question._id}`}>{answer.question.title}</Link></p>
              <div className="card-text" dangerouslySetInnerHTML={{ __html: answer.content }} />
              <p className="card-text text-muted mb-1">Answered on {new Date(answer.createdAt).toLocaleDateString()}</p>
              <p className="card-text">
                <span className="badge bg-success">Votes: {answer.upvotes - answer.downvotes}</span>
                {answer.isAccepted && <span className="badge bg-success ms-2"><i className="fas fa-check-circle"></i> Accepted</span>}
              </p>
            </div>
          </div>
        ))
      ) : (
        <p className="text-muted">No answers provided by this user yet.</p>
      )}
    </div>
  );
};

export default Profile;