const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const User = require('../models/User');
const Question = require('../models/Question');
const Answer = require('../models/Answer');

// @route   GET api/users/me
// @desc    Get current user's profile
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/users/:id
// @desc    Get user by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ msg: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'User not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   GET api/users/:id/questions
// @desc    Get all questions by a specific user
// @access  Public
router.get('/:id/questions', async (req, res) => {
  try {
    const questions = await Question.find({ author: req.params.id })
      .populate('author', ['username'])
      .populate('tags', ['name'])
      .sort({ createdAt: -1 });
    res.json(questions);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/users/:id/answers
// @desc    Get all answers by a specific user
// @access  Public
router.get('/:id/answers', async (req, res) => {
  try {
    const answers = await Answer.find({ author: req.params.id })
      .populate('author', ['username'])
      .populate('question', ['title'])
      .sort({ createdAt: -1 });
    res.json(answers);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/users/bookmark/:questionId
// @desc    Add a question to bookmarks
// @access  Private
router.post('/bookmark/:questionId', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const question = await Question.findById(req.params.questionId);

    if (!question) {
      return res.status(404).json({ msg: 'Question not found' });
    }

    // Check if question is already bookmarked
    if (user.bookmarks.includes(req.params.questionId)) {
      return res.status(400).json({ msg: 'Question already bookmarked' });
    }

    user.bookmarks.push(req.params.questionId);
    await user.save();

    res.json({ msg: 'Question bookmarked successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE api/users/bookmark/:questionId
// @desc    Remove a question from bookmarks
// @access  Private
router.delete('/bookmark/:questionId', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    // Check if question is bookmarked
    if (!user.bookmarks.includes(req.params.questionId)) {
      return res.status(400).json({ msg: 'Question not bookmarked' });
    }

    user.bookmarks = user.bookmarks.filter(
      (bookmark) => bookmark.toString() !== req.params.questionId
    );
    await user.save();

    res.json({ msg: 'Question removed from bookmarks' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/users/bookmarks
// @desc    Get all bookmarked questions for the user
// @access  Private
router.get('/bookmarks', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: 'bookmarks',
      populate: [
        { path: 'author', select: 'username reputation' },
        { path: 'tags', select: 'name' }
      ]
    });

    res.json(user.bookmarks);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;