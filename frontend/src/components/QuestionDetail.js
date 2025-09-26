import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Editor } from 'react-draft-wysiwyg';
import { EditorState, ContentState, convertFromHTML } from 'draft-js';
import 'react-draft-wysiwyg/dist/react-draft-wysiwyg.css';
import { stateToHTML } from 'draft-js-export-html';
import { toast } from 'react-toastify';

const QuestionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [newAnswerEditorState, setNewAnswerEditorState] = useState(EditorState.createEmpty());
  const [questionComments, setQuestionComments] = useState([]);
  const [newQuestionComment, setNewQuestionComment] = useState('');
  const [answerFormErrors, setAnswerFormErrors] = useState({});
  const [questionCommentFormErrors, setQuestionCommentFormErrors] = useState({});
  const [isBookmarked, setIsBookmarked] = useState(false);
  
  // Editing states
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [editingQuestionEditorState, setEditingQuestionEditorState] = useState(EditorState.createEmpty());
  const [editingAnswer, setEditingAnswer] = useState(null);
  const [editingAnswerEditorState, setEditingAnswerEditorState] = useState(EditorState.createEmpty());

  const onAnswerEditorStateChange = (editorState) => {
    setNewAnswerEditorState(editorState);
  };

  const fetchQuestionData = useCallback(async () => {
    try {
      const questionRes = await axios.get(`/api/questions/${id}`);
      setQuestion(questionRes.data);

      const answersRes = await axios.get(`/api/answers/${id}`);
      setAnswers(answersRes.data);

      const commentsRes = await axios.get(`/api/comments/question/${id}`);
      setQuestionComments(commentsRes.data);

      // Check if question is bookmarked
      if (localStorage.getItem('token')) {
        const config = {
          headers: {
            'x-auth-token': localStorage.getItem('token'),
          },
        };
        try {
          const userRes = await axios.get('/api/users/me', config);
          setIsBookmarked(userRes.data.bookmarks?.includes(id) || false);
        } catch (err) {
          console.error('Failed to check bookmark status', err);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load question data.');
    }
  }, [id]); // `id` is a dependency for `fetchQuestionData`

  useEffect(() => {
    fetchQuestionData();
  }, [fetchQuestionData]); // `fetchQuestionData` is now stable due to useCallback

  const handleAnswerSubmit = async (e) => {
    e.preventDefault();
    setAnswerFormErrors({}); // Clear previous errors
    try {
      const answerHTML = stateToHTML(newAnswerEditorState.getCurrentContent());

      const config = {
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token'),
        },
      };
      const res = await axios.post(
        `/api/answers/${id}`,
        { content: answerHTML },
        config
      );
      setAnswers([...answers, res.data]);
      setNewAnswerEditorState(EditorState.createEmpty()); // Clear the editor
      toast.success('Answer posted successfully!');
    } catch (err) {
      if (err.response && err.response.data && err.response.data.errors) {
        const newErrors = {};
        err.response.data.errors.forEach(error => {
          newErrors[error.param] = error.msg;
          toast.error(error.msg);
        });
        setAnswerFormErrors(newErrors);
      } else if (err.response && err.response.data && err.response.data.msg) {
        setAnswerFormErrors({ general: err.response.data.msg });
        toast.error(err.response.data.msg);
      } else {
        setAnswerFormErrors({ general: 'Server error' });
        toast.error('Server error');
      }
      console.error(err.response.data);
    }
  };

  const handleVote = async (answerId, type) => {
    try {
      const config = {
        headers: {
          'x-auth-token': localStorage.getItem('token'),
        },
      };
      await axios.put(`/api/answers/vote/${answerId}/${type}`, {}, config);
      // Refresh answers to show updated votes
      const answersRes = await axios.get(`/api/answers/${id}`);
      setAnswers(answersRes.data);
      toast.success(`Answer ${type}d successfully!`);
    } catch (err) {
      if (err.response && err.response.data && err.response.data.msg) {
        toast.error(err.response.data.msg);
      } else {
        toast.error('Failed to vote.');
      }
      console.error(err.response.data);
    }
  };

  const handleAcceptAnswer = async (answerId) => {
    try {
      const config = {
        headers: {
          'x-auth-token': localStorage.getItem('token'),
        },
      };
      await axios.put(`/api/answers/accept/${answerId}`, {}, config);
      // Refresh answers to show accepted status
      const answersRes = await axios.get(`/api/answers/${id}`);
      setAnswers(answersRes.data);
      toast.success('Answer accepted/unaccepted successfully!');
    } catch (err) {
      if (err.response && err.response.data && err.response.data.msg) {
        toast.error(err.response.data.msg);
      } else {
        toast.error('Failed to accept answer.');
      }
      console.error(err.response.data);
    }
  };

  const handleQuestionCommentSubmit = async (e) => {
    e.preventDefault();
    setQuestionCommentFormErrors({}); // Clear previous errors
    try {
      const config = {
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token'),
        },
      };
      const res = await axios.post(
        `/api/comments/question/${id}`,
        { content: newQuestionComment },
        config
      );
      setQuestionComments([...questionComments, res.data]);
      setNewQuestionComment('');
      toast.success('Comment added successfully!');
    } catch (err) {
      if (err.response && err.response.data && err.response.data.errors) {
        const newErrors = {};
        err.response.data.errors.forEach(error => {
          newErrors[error.param] = error.msg;
          toast.error(error.msg);
        });
        setQuestionCommentFormErrors(newErrors);
      } else if (err.response && err.response.data && err.response.data.msg) {
        setQuestionCommentFormErrors({ general: err.response.data.msg });
        toast.error(err.response.data.msg);
      } else {
        setQuestionCommentFormErrors({ general: 'Server error' });
        toast.error('Server error');
      }
      console.error(err.response.data);
    }
  };

  const handleAnswerCommentSubmit = async (answerId, commentContent, setCommentContent, answerComments, setAnswerComments, setAnswerCommentFormErrors) => {
    try {
      const config = {
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token'),
        },
      };
      const res = await axios.post(
        `/api/comments/answer/${answerId}`,
        { content: commentContent },
        config
      );
      setAnswerComments([...answerComments, res.data]);
      setCommentContent('');
      toast.success('Comment added successfully!');
    } catch (err) {
      if (err.response && err.response.data && err.response.data.errors) {
        const newErrors = {};
        err.response.data.errors.forEach(error => {
          newErrors[error.param] = error.msg;
          toast.error(error.msg);
        });
        setAnswerCommentFormErrors(newErrors);
      } else if (err.response && err.response.data && err.response.data.msg) {
        setAnswerCommentFormErrors({ general: err.response.data.msg });
        toast.error(err.response.data.msg);
      } else {
        setAnswerCommentFormErrors({ general: 'Server error' });
        toast.error('Server error');
      }
      console.error(err.response.data);
    }
  };

  // Toggle bookmark
  const toggleBookmark = async () => {
    if (!localStorage.getItem('token')) {
      toast.error('Please log in to bookmark questions');
      return;
    }

    try {
      const config = {
        headers: {
          'x-auth-token': localStorage.getItem('token'),
        },
      };

      if (isBookmarked) {
        // Remove bookmark
        await axios.delete(`/api/users/bookmark/${id}`, config);
        toast.success('Removed from bookmarks');
      } else {
        // Add bookmark
        await axios.post(`/api/users/bookmark/${id}`, {}, config);
        toast.success('Added to bookmarks');
      }
      
      setIsBookmarked(!isBookmarked);
    } catch (err) {
      if (err.response && err.response.data && err.response.data.msg) {
        toast.error(err.response.data.msg);
      } else {
        toast.error('Failed to update bookmark');
      }
      console.error(err.response.data);
    }
  };

  // Share question
  const shareQuestion = () => {
    const url = `${window.location.origin}/question/${id}`;
    navigator.clipboard.writeText(url);
    toast.success('Question link copied to clipboard!');
  };

  // Start editing a question
  const startEditingQuestion = () => {
    setEditingQuestion(question._id);
    const contentBlock = convertFromHTML(question.description);
    const contentState = ContentState.createFromBlockArray(contentBlock.contentBlocks);
    const editorState = EditorState.createWithContent(contentState);
    setEditingQuestionEditorState(editorState);
  };

  // Save edited question
  const saveEditedQuestion = async () => {
    try {
      const descriptionHTML = stateToHTML(editingQuestionEditorState.getCurrentContent());
      
      const updatedQuestion = {
        title: question.title,
        description: descriptionHTML,
        tags: question.tags.map(tag => tag.name)
      };

      const config = {
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token'),
        },
      };

      const res = await axios.put(`/api/questions/${question._id}`, updatedQuestion, config);
      setQuestion(res.data);
      setEditingQuestion(null);
      toast.success('Question updated successfully!');
    } catch (err) {
      if (err.response && err.response.data && err.response.data.msg) {
        toast.error(err.response.data.msg);
      } else {
        toast.error('Failed to update question.');
      }
      console.error(err.response.data);
    }
  };

  // Cancel editing question
  const cancelEditingQuestion = () => {
    setEditingQuestion(null);
  };

  // Start editing an answer
  const startEditingAnswer = (answer) => {
    setEditingAnswer(answer._id);
    const contentBlock = convertFromHTML(answer.content);
    const contentState = ContentState.createFromBlockArray(contentBlock.contentBlocks);
    const editorState = EditorState.createWithContent(contentState);
    setEditingAnswerEditorState(editorState);
  };

  // Save edited answer
  const saveEditedAnswer = async (answerId) => {
    try {
      const contentHTML = stateToHTML(editingAnswerEditorState.getCurrentContent());
      
      const config = {
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token'),
        },
      };

      const res = await axios.put(`/api/answers/${answerId}`, { content: contentHTML }, config);
      
      // Update the answer in the state
      setAnswers(answers.map(answer => 
        answer._id === answerId ? { ...answer, content: res.data.content } : answer
      ));
      
      setEditingAnswer(null);
      toast.success('Answer updated successfully!');
    } catch (err) {
      if (err.response && err.response.data && err.response.data.msg) {
        toast.error(err.response.data.msg);
      } else {
        toast.error('Failed to update answer.');
      }
      console.error(err.response.data);
    }
  };

  // Cancel editing answer
  const cancelEditingAnswer = () => {
    setEditingAnswer(null);
  };

  // Delete question
  const deleteQuestion = async () => {
    if (window.confirm('Are you sure you want to delete this question? This action cannot be undone.')) {
      try {
        const config = {
          headers: {
            'x-auth-token': localStorage.getItem('token'),
          },
        };
        await axios.delete(`/api/questions/${question._id}`, config);
        toast.success('Question deleted successfully!');
        navigate('/'); // Redirect to home page
      } catch (err) {
        if (err.response && err.response.data && err.response.data.msg) {
          toast.error(err.response.data.msg);
        } else {
          toast.error('Failed to delete question.');
        }
        console.error(err.response.data);
      }
    }
  };

  // Delete answer
  const deleteAnswer = async (answerId) => {
    if (window.confirm('Are you sure you want to delete this answer? This action cannot be undone.')) {
      try {
        const config = {
          headers: {
            'x-auth-token': localStorage.getItem('token'),
          },
        };
        await axios.delete(`/api/answers/${answerId}`, config);
        
        // Remove the answer from the state
        setAnswers(answers.filter(answer => answer._id !== answerId));
        toast.success('Answer deleted successfully!');
      } catch (err) {
        if (err.response && err.response.data && err.response.data.msg) {
          toast.error(err.response.data.msg);
        } else {
          toast.error('Failed to delete answer.');
        }
        console.error(err.response.data);
      }
    }
  };

  if (!question) {
    return <div className="text-center mt-5">Loading question...</div>;
  }

  const isQuestionAuthor = question.author._id === localStorage.getItem('userId');
  const canEditQuestion = isQuestionAuthor;

  return (
    <div className="container mt-4">
      <div className="card shadow-sm mb-4">
        <div className="card-body">
          {editingQuestion ? (
            <>
              <input
                type="text"
                className="form-control mb-3"
                value={question.title}
                onChange={(e) => setQuestion({...question, title: e.target.value})}
              />
              <Editor
                editorState={editingQuestionEditorState}
                wrapperClassName="demo-wrapper"
                editorClassName="demo-editor form-control"
                onEditorStateChange={setEditingQuestionEditorState}
                toolbar={{
                  options: ['inline', 'list', 'link', 'image', 'history', 'textAlign'],
                  inline: { options: ['bold', 'italic', 'strikethrough'] },
                  list: { options: ['unordered', 'ordered'] },
                  textAlign: { options: ['left', 'center', 'right'] },
                }}
              />
              <div className="mt-3">
                <button className="btn btn-success me-2" onClick={saveEditedQuestion}>Save</button>
                <button className="btn btn-secondary" onClick={cancelEditingQuestion}>Cancel</button>
              </div>
            </>
          ) : (
            <>
              <div className="question-meta">
                <h1 className="card-title text-primary">{question.title}</h1>
                <div>
                  {canEditQuestion && (
                    <>
                      <button className="btn btn-sm btn-outline-primary me-2" onClick={startEditingQuestion}>
                        <i className="fas fa-edit"></i> Edit
                      </button>
                      <button className="btn btn-sm btn-outline-danger me-2" onClick={deleteQuestion}>
                        <i className="fas fa-trash"></i> Delete
                      </button>
                    </>
                  )}
                  <button 
                    className={`btn btn-sm ${isBookmarked ? 'btn-warning' : 'btn-outline-secondary'} me-2`}
                    onClick={toggleBookmark}
                    title={isBookmarked ? "Remove from bookmarks" : "Add to bookmarks"}
                  >
                    <i className={`fas ${isBookmarked ? 'fa-bookmark' : 'fa-bookmark'}`}></i>
                  </button>
                  <button 
                    className="btn btn-sm btn-outline-primary"
                    onClick={shareQuestion}
                    title="Share question"
                  >
                    <i className="fas fa-share-alt"></i>
                  </button>
                </div>
              </div>
              <div className="d-flex align-items-center mb-3">
                <div className="author-avatar">
                  {question.author.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="mb-0">
                    Asked by <Link to={`/profile/${question.author._id}`}>{question.author.username}</Link> (<span className="badge bg-info">{question.author.reputation}</span>) on {new Date(question.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="card-text" dangerouslySetInnerHTML={{ __html: question.description }} />
              <p className="card-text">
                <span className="badge bg-info text-dark me-1">Tags:</span>
                {question.tags.map(tag => (
                  <span key={tag._id} className="badge bg-secondary me-1">{tag.name}</span>
                ))}
              </p>
            </>
          )}

          {/* Question Comments */}
          <div className="mt-4">
            <h5 className="mb-2">Comments</h5>
            {questionComments.length > 0 ? (
              questionComments.map(comment => (
                <div key={comment._id} className="card card-body bg-light mb-2">
                  <p className="mb-1">{comment.content}</p>
                  <small className="text-muted">By <Link to={`/profile/${comment.author._id}`}>{comment.author.username}</Link> on {new Date(comment.createdAt).toLocaleDateString()}</small>
                </div>
              ))
            ) : (
              <p className="text-muted">No comments yet.</p>
            )}
            <form onSubmit={handleQuestionCommentSubmit} className="mt-3">
              <div className="mb-2">
                <textarea
                  className={`form-control ${questionCommentFormErrors.content ? 'is-invalid' : ''}`}
                  rows="2"
                  placeholder="Add a comment..."
                  value={newQuestionComment}
                  onChange={(e) => setNewQuestionComment(e.target.value)}
                ></textarea>
                {questionCommentFormErrors.content && <div className="invalid-feedback">{questionCommentFormErrors.content}</div>}
              </div>
              {questionCommentFormErrors.general && <div className="alert alert-danger">{questionCommentFormErrors.general}</div>}
              <button type="submit" className="btn btn-sm btn-outline-primary">Add Comment</button>
            </form>
          </div>
        </div>
      </div>

      <h2 className="mb-3">Answers</h2>
      {answers.length > 0 ? (
        answers.map((answer) => (
          <AnswerItem
            key={answer._id}
            answer={answer}
            questionAuthorId={question.author._id}
            handleVote={handleVote}
            handleAcceptAnswer={handleAcceptAnswer}
            handleAnswerCommentSubmit={handleAnswerCommentSubmit}
            editingAnswer={editingAnswer}
            editingAnswerEditorState={editingAnswerEditorState}
            setEditingAnswerEditorState={setEditingAnswerEditorState}
            startEditingAnswer={startEditingAnswer}
            saveEditedAnswer={saveEditedAnswer}
            cancelEditingAnswer={cancelEditingAnswer}
            deleteAnswer={deleteAnswer}
            isEditing={editingAnswer === answer._id}
            shareAnswer={shareQuestion} // For now, we'll share the question link for answers too
          />
        ))
      ) : (
        <p className="text-center text-muted">No answers yet. Be the first to answer!</p>
      )}

      <h2 className="mb-3 mt-4">Your Answer</h2>
      <div className="card shadow-sm p-4 mb-5">
        <form onSubmit={handleAnswerSubmit}>
          <div className="mb-3">
            <Editor
              editorState={newAnswerEditorState}
              wrapperClassName="demo-wrapper"
              editorClassName={`demo-editor form-control ${answerFormErrors.content ? 'is-invalid' : ''}`}
              onEditorStateChange={onAnswerEditorStateChange}
              placeholder="Write your answer..."
              toolbar={{ // Customize toolbar options
                options: ['inline', 'list', 'link', 'image', 'history', 'textAlign'],
                inline: { options: ['bold', 'italic', 'strikethrough'] },
                list: { options: ['unordered', 'ordered'] },
                textAlign: { options: ['left', 'center', 'right'] },
              }}
            />
            {answerFormErrors.content && <div className="invalid-feedback">{answerFormErrors.content}</div>}
          </div>
          {answerFormErrors.general && <div className="alert alert-danger">{answerFormErrors.general}</div>}
          <button type="submit" className="btn btn-primary">Post Your Answer</button>
        </form>
      </div>
    </div>
  );
};

// New component for individual answers to handle comments within them
const AnswerItem = ({ 
  answer, 
  questionAuthorId, 
  handleVote, 
  handleAcceptAnswer, 
  handleAnswerCommentSubmit,
  editingAnswer,
  editingAnswerEditorState,
  setEditingAnswerEditorState,
  startEditingAnswer,
  saveEditedAnswer,
  cancelEditingAnswer,
  deleteAnswer,
  isEditing,
  shareAnswer
}) => {
  const [answerComments, setAnswerComments] = useState([]);
  const [newAnswerComment, setNewAnswerComment] = useState('');
  const [answerCommentFormErrors, setAnswerCommentFormErrors] = useState({});

  useEffect(() => {
    const fetchAnswerComments = async () => {
      try {
        const res = await axios.get(`/api/comments/answer/${answer._id}`);
        setAnswerComments(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load comments for answer.');
      }
    };
    fetchAnswerComments();
  }, [answer._id]);

  const isAnswerAuthor = answer.author._id === localStorage.getItem('userId');
  const canEditAnswer = isAnswerAuthor;

  // Share answer
  const handleShareAnswer = () => {
    // In a real implementation, we might want to link to a specific answer
    // For now, we'll just share the question link
    shareAnswer();
    toast.success('Answer link copied to clipboard!');
  };

  return (
    <div className="card mb-3 shadow-sm answer-item">
      <div className="card-body">
        {isEditing ? (
          <>
            <Editor
              editorState={editingAnswerEditorState}
              wrapperClassName="demo-wrapper"
              editorClassName="demo-editor form-control"
              onEditorStateChange={setEditingAnswerEditorState}
              toolbar={{
                options: ['inline', 'list', 'link', 'image', 'history', 'textAlign'],
                inline: { options: ['bold', 'italic', 'strikethrough'] },
                list: { options: ['unordered', 'ordered'] },
                textAlign: { options: ['left', 'center', 'right'] },
              }}
            />
            <div className="mt-3">
              <button className="btn btn-success me-2" onClick={() => saveEditedAnswer(answer._id)}>Save</button>
              <button className="btn btn-secondary" onClick={cancelEditingAnswer}>Cancel</button>
            </div>
          </>
        ) : (
          <>
            <div className="answer-meta">
              <div className="d-flex align-items-center">
                <div className="author-avatar">
                  {answer.author.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="mb-0">
                    Answered by <Link to={`/profile/${answer.author._id}`}>{answer.author.username}</Link> (<span className="badge bg-info">{answer.author.reputation}</span>) on {new Date(answer.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div>
                {canEditAnswer && (
                  <>
                    <button className="btn btn-sm btn-outline-primary me-2" onClick={() => startEditingAnswer(answer)}>
                      <i className="fas fa-edit"></i> Edit
                    </button>
                    <button className="btn btn-sm btn-outline-danger me-2" onClick={() => deleteAnswer(answer._id)}>
                      <i className="fas fa-trash"></i> Delete
                    </button>
                  </>
                )}
                <button 
                  className="btn btn-sm btn-outline-primary"
                  onClick={handleShareAnswer}
                  title="Share answer"
                >
                  <i className="fas fa-share-alt"></i>
                </button>
              </div>
            </div>
            <div className="card-text" dangerouslySetInnerHTML={{ __html: answer.content }} />
            <div className="d-flex align-items-center mt-3">
              <div className="vote-section">
                <button className="vote-btn upvote" onClick={() => handleVote(answer._id, 'up')}>
                  <i className="fas fa-arrow-up"></i>
                </button>
                <div className="vote-count">{answer.upvotes - answer.downvotes}</div>
                <button className="vote-btn downvote" onClick={() => handleVote(answer._id, 'down')}>
                  <i className="fas fa-arrow-down"></i>
                </button>
              </div>
              {answer.isAccepted ? (
                <span className="badge bg-success ms-auto"><i className="fas fa-check-circle"></i> Accepted Answer</span>
              ) : (
                questionAuthorId === localStorage.getItem('userId') && (
                  <button className="btn btn-info btn-sm ms-auto" onClick={() => handleAcceptAnswer(answer._id)}>
                    Accept Answer
                  </button>
                )
              )}
            </div>
          </>
        )}

        {/* Answer Comments */}
        <div className="mt-4">
          <h6 className="mb-2">Comments</h6>
          {answerComments.length > 0 ? (
            answerComments.map(comment => (
              <div key={comment._id} className="card card-body bg-light mb-2">
                <p className="mb-1">{comment.content}</p>
                <small className="text-muted">By <Link to={`/profile/${comment.author._id}`}>{comment.author.username}</Link> on {new Date(comment.createdAt).toLocaleDateString()}</small>
              </div>
            ))
          ) : (
            <p className="text-muted">No comments yet.</p>
          )}
          <form onSubmit={(e) => { e.preventDefault(); handleAnswerCommentSubmit(answer._id, newAnswerComment, setNewAnswerComment, answerComments, setAnswerComments, setAnswerCommentFormErrors); }} className="mt-3">
            <div className="mb-2">
              <textarea
                className={`form-control ${answerCommentFormErrors.content ? 'is-invalid' : ''}`}
                rows="2"
                placeholder="Add a comment..."
                value={newAnswerComment}
                onChange={(e) => setNewAnswerComment(e.target.value)}
              ></textarea>
              {answerCommentFormErrors.content && <div className="invalid-feedback">{answerCommentFormErrors.content}</div>}
            </div>
            {answerCommentFormErrors.general && <div className="alert alert-danger">{answerCommentFormErrors.general}</div>}
            <button type="submit" className="btn btn-sm btn-outline-primary">Add Comment</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default QuestionDetail;