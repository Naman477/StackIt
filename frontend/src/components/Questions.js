import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const Questions = () => {
  const [questions, setQuestions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [filterTags, setFilterTags] = useState('');
  const [filterAuthor, setFilterAuthor] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const limit = 10; // Number of questions per page
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const searchQuery = params.get('q');
        const pageParam = params.get('page') || 1;
        const sortByParam = params.get('sortBy') || 'createdAt';
        const orderParam = params.get('order') || 'desc';
        const tagsParam = params.get('tags') || '';
        const authorParam = params.get('author') || '';
        const dateFromParam = params.get('dateFrom') || '';
        const dateToParam = params.get('dateTo') || '';

        setCurrentPage(parseInt(pageParam, 10));
        setSortBy(sortByParam);
        setOrder(orderParam);
        setFilterTags(tagsParam);
        setFilterAuthor(authorParam);
        setFilterDateFrom(dateFromParam);
        setFilterDateTo(dateToParam);
        
        let url = `/api/questions?page=${pageParam}&limit=${limit}&sortBy=${sortByParam}&order=${orderParam}`;
        if (searchQuery) {
          url += `&q=${searchQuery}`;
        }
        if (tagsParam) {
          url += `&tags=${tagsParam}`;
        }
        if (authorParam) {
          url += `&author=${authorParam}`;
        }
        if (dateFromParam) {
          url += `&dateFrom=${dateFromParam}`;
        }
        if (dateToParam) {
          url += `&dateTo=${dateToParam}`;
        }

        const res = await axios.get(url);
        setQuestions(res.data && res.data.docs ? res.data.docs : []);
        setTotalPages(res.data && res.data.totalPages ? res.data.totalPages : 1);
      } catch (err) {
        console.error(err);
        setQuestions([]); // Ensure questions is an empty array on error
        setTotalPages(1); // Reset total pages on error
      }
    };
    fetchQuestions();
  }, [location.search]); // Re-fetch questions when URL search params change

  const handlePageChange = (pageNumber) => {
    const params = new URLSearchParams(location.search);
    params.set('page', pageNumber);
    navigate(`?${params.toString()}`);
  };

  const handleSortChange = (e) => {
    const newSortBy = e.target.value;
    const params = new URLSearchParams(location.search);
    params.set('sortBy', newSortBy);
    params.set('page', 1); // Reset to first page on sort change
    navigate(`?${params.toString()}`);
  };

  const handleOrderChange = (e) => {
    const newOrder = e.target.value;
    const params = new URLSearchParams(location.search);
    params.set('order', newOrder);
    params.set('page', 1); // Reset to first page on order change
    navigate(`?${params.toString()}`);
  };

  const handleFilterTagsChange = (e) => {
    setFilterTags(e.target.value);
  };

  const handleFilterAuthorChange = (e) => {
    setFilterAuthor(e.target.value);
  };

  const handleFilterDateFromChange = (e) => {
    setFilterDateFrom(e.target.value);
  };

  const handleFilterDateToChange = (e) => {
    setFilterDateTo(e.target.value);
  };

  const applyFilters = () => {
    const params = new URLSearchParams(location.search);
    
    if (filterTags.trim()) {
      params.set('tags', filterTags.trim());
    } else {
      params.delete('tags');
    }
    
    if (filterAuthor.trim()) {
      params.set('author', filterAuthor.trim());
    } else {
      params.delete('author');
    }
    
    if (filterDateFrom) {
      params.set('dateFrom', filterDateFrom);
    } else {
      params.delete('dateFrom');
    }
    
    if (filterDateTo) {
      params.set('dateTo', filterDateTo);
    } else {
      params.delete('dateTo');
    }
    
    params.set('page', 1); // Reset to first page on filter change
    navigate(`?${params.toString()}`);
  };

  const clearFilters = () => {
    setFilterTags('');
    setFilterAuthor('');
    setFilterDateFrom('');
    setFilterDateTo('');
    
    const params = new URLSearchParams(location.search);
    params.delete('tags');
    params.delete('author');
    params.delete('dateFrom');
    params.delete('dateTo');
    params.set('page', 1);
    navigate(`?${params.toString()}`);
  };

  // Share question
  const shareQuestion = (questionId) => {
    const url = `${window.location.origin}/question/${questionId}`;
    navigator.clipboard.writeText(url);
    toast.success('Question link copied to clipboard!');
  };

  return (
    <div className="container mt-4">
      <h1 className="mb-4 text-center">All Questions</h1>

      {/* Sorting Controls */}
      <div className="row mb-3">
        <div className="col-md-4">
          <label htmlFor="sortBy" className="form-label">Sort By:</label>
          <select id="sortBy" className="form-select" value={sortBy} onChange={handleSortChange}>
            <option value="createdAt">Date Created</option>
            <option value="answersCount">Number of Answers</option>
            <option value="upvotes">Most Upvoted</option>
          </select>
        </div>
        <div className="col-md-4">
          <label htmlFor="order" className="form-label">Order:</label>
          <select id="order" className="form-select" value={order} onChange={handleOrderChange}>
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label">&nbsp;</label>
          <div>
            <button className="btn btn-outline-secondary w-100" onClick={() => setShowFilters(!showFilters)}>
              {showFilters ? 'Hide Filters' : 'Show Advanced Filters'}
            </button>
          </div>
        </div>
      </div>

      {/* Advanced Filters */}
      {showFilters && (
        <div className="card mb-4">
          <div className="card-body">
            <h5 className="card-title">Advanced Filters</h5>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label htmlFor="filterTags" className="form-label">Filter by Tags (comma separated):</label>
                <input
                  type="text"
                  id="filterTags"
                  className="form-control"
                  value={filterTags}
                  onChange={handleFilterTagsChange}
                  placeholder="e.g., react, javascript"
                />
              </div>
              <div className="col-md-6 mb-3">
                <label htmlFor="filterAuthor" className="form-label">Filter by Author:</label>
                <input
                  type="text"
                  id="filterAuthor"
                  className="form-control"
                  value={filterAuthor}
                  onChange={handleFilterAuthorChange}
                  placeholder="Author username"
                />
              </div>
              <div className="col-md-6 mb-3">
                <label htmlFor="filterDateFrom" className="form-label">Date From:</label>
                <input
                  type="date"
                  id="filterDateFrom"
                  className="form-control"
                  value={filterDateFrom}
                  onChange={handleFilterDateFromChange}
                />
              </div>
              <div className="col-md-6 mb-3">
                <label htmlFor="filterDateTo" className="form-label">Date To:</label>
                <input
                  type="date"
                  id="filterDateTo"
                  className="form-control"
                  value={filterDateTo}
                  onChange={handleFilterDateToChange}
                />
              </div>
            </div>
            <div className="d-flex justify-content-end">
              <button className="btn btn-outline-secondary me-2" onClick={clearFilters}>Clear Filters</button>
              <button className="btn btn-primary" onClick={applyFilters}>Apply Filters</button>
            </div>
          </div>
        </div>
      )}

      {questions && questions.length > 0 ? (
        questions.map((question) => (
          <div key={question._id} className="card mb-3 shadow-sm question-item">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <Link to={`/question/${question._id}`} className="text-decoration-none">
                  <h2 className="card-title text-primary">{question.title}</h2>
                </Link>
                <button 
                  className="btn btn-sm btn-outline-primary share-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    shareQuestion(question._id);
                  }}
                  title="Share question"
                >
                  <i className="fas fa-share-alt"></i>
                </button>
              </div>
              <div className="d-flex align-items-center mb-2">
                <div className="author-avatar me-2">
                  {question.author.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="card-text text-muted mb-0">
                    Asked by <Link to={`/profile/${question.author._id}`}>{question.author.username}</Link> (<span className="badge bg-info">{question.author.reputation}</span>) on {new Date(question.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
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
        <p className="text-center text-muted">No questions found. Be the first to ask!</p>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <nav aria-label="Page navigation example" className="mt-4">
          <ul className="pagination justify-content-center">
            <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
              <button className="page-link" onClick={() => handlePageChange(currentPage - 1)}>Previous</button>
            </li>
            {[...Array(totalPages)].map((_, index) => (
              <li key={index} className={`page-item ${currentPage === index + 1 ? 'active' : ''}`}>
                <button className="page-link" onClick={() => handlePageChange(index + 1)}>{index + 1}</button>
              </li>
            ))}
            <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
              <button className="page-link" onClick={() => handlePageChange(currentPage + 1)}>Next</button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
};

export default Questions;