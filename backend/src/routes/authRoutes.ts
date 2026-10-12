import express from 'express';
import { check } from 'express-validator';
import { register, login, getMe, logout } from '../controllers/authController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.post(
  '/register',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
      .matches(/[a-z]/).withMessage('Password must contain at least one lowercase letter')
      .matches(/[0-9]/).withMessage('Password must contain at least one number')
      .matches(/[^A-Za-z0-9]/).withMessage('Password must contain at least one special character')
      .custom((value) => {
        const weakPasswords = ['123456', '12345678', '12345', 'password', 'Password123', 'qwerty'];
        if (weakPasswords.includes(value.toLowerCase())) {
          throw new Error('Password is too common or weak');
        }
        return true;
      }),
  ],
  register
);

router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/logout', logout);

export default router;
