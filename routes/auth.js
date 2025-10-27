// routes/auth.js
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db.js';
import { JWT_SECRET } from '../config.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

const sanitizeUsername = (value = '') => value.trim();

// 注册
router.post('/register', (req, res) => {
  const username = sanitizeUsername(req.body.username || '');
  const password = req.body.password || '';

  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  if (username.length < 3 || username.length > 50) {
    return res.status(400).json({ error: '用户名长度必须在3-50个字符之间' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: '密码长度至少为6个字符' });
  }

  const hashed = bcrypt.hashSync(password, 10);

  db.run(
    'INSERT INTO users (username, password) VALUES (?, ?)',
    [username, hashed],
    function (err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ message: '注册成功', id: this.lastID });
    }
  );
});

// 登录
router.post('/login', (req, res) => {
  const username = sanitizeUsername(req.body.username || '');
  const password = req.body.password || '';

  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  db.get('SELECT id, username, password, role FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: '登录失败，请稍后再试' });
    }

    if (!user) {
      return res.status(401).json({ error: '用户不存在' });
    }

    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: '密码错误' });
    }

    const userPayload = { id: user.id, username: user.username, role: user.role };
    const token = jwt.sign(userPayload, JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({ message: '登录成功', token, user: userPayload });
  });
});

// 获取当前登录用户信息
router.get('/profile', authMiddleware, (req, res) => {
  res.json({ id: req.user.id, username: req.user.username, role: req.user.role });
});

export default router;
// auth.js 路由文件
