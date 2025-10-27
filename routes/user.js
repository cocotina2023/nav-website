// routes/user.js
import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { authMiddleware, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const sanitizeUsername = (value = '') => value.trim();
const sanitizeRole = (value = '') => String(value).trim().toLowerCase();

const VALID_ROLES = new Set(['admin', 'user']);

const parseUserId = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
};

const ensureRemainingAdmin = (targetUserId, onSuccess, onFailure) => {
  db.get('SELECT role FROM users WHERE id = ?', [targetUserId], (err, user) => {
    if (err) {
      onFailure(err, 500, '无法校验用户角色');
      return;
    }

    if (!user) {
      onFailure(null, 404, '用户不存在');
      return;
    }

    if (user.role !== 'admin') {
      onSuccess(user);
      return;
    }

    db.get('SELECT COUNT(*) AS adminCount FROM users WHERE role = ?', ['admin'], (countErr, row) => {
      if (countErr) {
        onFailure(countErr, 500, '无法校验管理员数量');
        return;
      }

      const adminCount = row?.adminCount ?? 0;
      if (adminCount <= 1) {
        onFailure(null, 400, '系统至少需要保留一名管理员');
        return;
      }

      onSuccess(user);
    });
  });
};

// 获取所有用户
router.get('/', authMiddleware, requireAdmin, (req, res) => {
  db.all('SELECT id, username, role FROM users ORDER BY id ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// 创建用户（管理员）
router.post('/', authMiddleware, requireAdmin, (req, res) => {
  const username = sanitizeUsername(req.body.username || '');
  const password = req.body.password || '';
  const role = sanitizeRole(req.body.role || 'user');

  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  if (username.length < 3 || username.length > 50) {
    return res.status(400).json({ error: '用户名长度必须在3-50个字符之间' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: '密码长度至少为6个字符' });
  }

  if (!VALID_ROLES.has(role)) {
    return res.status(400).json({ error: '角色类型无效' });
  }

  const hashed = bcrypt.hashSync(password, 10);

  db.run(
    'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
    [username, hashed, role],
    function (err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: this.lastID, username, role, message: '用户创建成功' });
    }
  );
});

// 修改密码（管理员或本人）
router.put('/:id/password', authMiddleware, (req, res) => {
  const userId = parseUserId(req.params.id);
  const password = req.body.password || '';

  if (!userId) {
    return res.status(400).json({ error: '无效的用户ID' });
  }

  if (!password || password.length < 6) {
    return res.status(400).json({ error: '密码长度至少为6个字符' });
  }

  if (req.user.role !== 'admin' && req.user.id !== userId) {
    return res.status(403).json({ error: '没有权限修改该用户密码' });
  }

  const hashed = bcrypt.hashSync(password, 10);

  db.run('UPDATE users SET password = ? WHERE id = ?', [hashed, userId], function (err) {
    if (err) return res.status(400).json({ error: err.message });
    if (this.changes === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    res.json({ message: '密码更新成功' });
  });
});

// 修改用户角色（管理员）
router.put('/:id/role', authMiddleware, requireAdmin, (req, res) => {
  const userId = parseUserId(req.params.id);
  const targetRole = sanitizeRole(req.body.role || 'user');

  if (!userId) {
    return res.status(400).json({ error: '无效的用户ID' });
  }

  if (!VALID_ROLES.has(targetRole)) {
    return res.status(400).json({ error: '角色类型无效' });
  }

  if (req.user.id === userId && targetRole !== 'admin') {
    return res.status(400).json({ error: '不能修改自己的管理员身份' });
  }

  ensureRemainingAdmin(
    userId,
    (user) => {
      if (user.role === targetRole) {
        return res.json({ message: '角色已保持不变', role: user.role });
      }

      db.run('UPDATE users SET role = ? WHERE id = ?', [targetRole, userId], function (err) {
        if (err) {
          return res.status(400).json({ error: err.message });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: '用户不存在' });
        }
        res.json({ message: '角色更新成功', role: targetRole });
      });
    },
    (err, statusCode = 400, message = '角色更新失败') => {
      if (err) {
        console.error('❌ 角色更新校验失败:', err.message);
      }
      res.status(statusCode).json({ error: message });
    }
  );
});

// 删除用户（管理员）
router.delete('/:id', authMiddleware, requireAdmin, (req, res) => {
  const userId = parseUserId(req.params.id);

  if (!userId) {
    return res.status(400).json({ error: '无效的用户ID' });
  }

  if (req.user.id === userId) {
    return res.status(400).json({ error: '不能删除当前登录的管理员账号' });
  }

  ensureRemainingAdmin(
    userId,
    () => {
      db.run('DELETE FROM users WHERE id = ?', [userId], function (err) {
        if (err) {
          return res.status(400).json({ error: err.message });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: '用户不存在' });
        }
        res.json({ message: '用户删除成功' });
      });
    },
    (err, statusCode = 400, message = '用户删除失败') => {
      if (err) {
        console.error('❌ 用户删除校验失败:', err.message);
      }
      res.status(statusCode).json({ error: message });
    }
  );
});

export default router;
// user.js 路由文件
