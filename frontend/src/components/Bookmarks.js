import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

const Bookmarks = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookmarks = async () => {
      try {
        const config = {
          headers: {
            'x-auth-token': localStorage.getItem('token'),
          },
        };
        const res = await axios.get('/api/users/bookmarks', config);
        setBookmarks(res.data);
        setLoading(false);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load bookmarks');
        setLoading(false);
      }
    };

    fetchBookmarks();
  }, []);

  if (loading) {
    return <div className="text-center mt-5">Loading bookmarks...</div>;
  }

  return (
    <div className="container mt-4">
      <h1 className="mb-4 text-center">Your Bookmarks</h1>
      
      {bookmarks.length > 0 ? (
        bookmarks.map((question) => (
          <div key={question._id} className="card mb-3 shadow-sm question-item">
            <div className="card-body">
              <Link to={`/question/${question._id}`} className="text-decoration-none">
                <h2 className="card-title text-primary">{question.title}</h2>
              </Link>
              <p className="card-text text-muted mb-1">
                Asked by <Link to={`/profile/${question.author._id}`}>{question.author.username}</Link> (<span className="badge bg-info">{question.author.reputation}</span>) on {new Date(question.createdAt).toLocaleDateString()}
              </p>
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
        <div className="text-center">
          <p className="text-muted">You haven't bookmarked any questions yet.</p>
          <Link to="/" className="btn btn-primary">Browse Questions</Link>
        </div>
      )}
    </div>
  );
};

export default Bookmarks;