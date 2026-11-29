const express = require('express');
const { list, create, update, remove } = require('../controllers/readingController');
const authenticate = require('../middleware/authMiddleware');

const router = express.Router();

// Every reading route requires a valid JWT
router.use(authenticate);

router.get('/', list);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;