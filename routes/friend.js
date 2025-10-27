// routes/friend.js
import express from 'express';
import { db } from '../db.js';
import { authMiddleware, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const sanitizeText = (value = '') => value.trim();
const normalizeLogo = (value) => {
  const trimmed = sanitizeText(value);
  return trimmed.length > 0 ? trimmed : null;
};

// 获取友情链接
router.get('/', (req, res) => {
  db.all('SELECT * FROM friend_links ORDER BY order_index ASC, id ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// 添加友链
router.post('/', authMiddleware, requireAdmin, (req, res) => {
  const name = sanitizeText(req.body.name || '');
  const url = sanitizeText(req.body.url || '');
  const logo = normalizeLogo(req.body.logo);

  if (!name) {
    return res.status(400).json({ error: '名称不能为空' });
  }

  if (!url) {
    return res.status(400).json({ error: '链接地址不能为空' });
  }

  db.run('INSERT INTO friend_links (name, url, logo) VALUES (?, ?, ?)', [name, url, logo], function (err) {
    if (err) return res.status(400).json({ error: err.message });
    res.json({ id: this.lastID, message: '友链添加成功' });
  });
});

// 更新友链
router.put('/:id', authMiddleware, requireAdmin, (req, res) => {
  const linkId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(linkId) || linkId <= 0) {
    return res.status(400).json({ error: '无效的友链ID' });
  }

  const name = sanitizeText(req.body.name || '');
  const url = sanitizeText(req.body.url || '');
  const logo = normalizeLogo(req.body.logo);

  if (!name) {
    return res.status(400).json({ error: '名称不能为空' });
  }

  if (!url) {
    return res.status(400).json({ error: '链接地址不能为空' });
  }

  db.run('UPDATE friend_links SET name = ?, url = ?, logo = ? WHERE id = ?', [name, url, logo, linkId], function (err) {
    if (err) return res.status(400).json({ error: err.message });
    if (this.changes === 0) {
      return res.status(404).json({ error: '友链不存在' });
    }
    res.json({ message: '友链更新成功' });
  });
});

// 删除友链
router.delete('/:id', authMiddleware, requireAdmin, (req, res) => {
  const linkId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(linkId) || linkId <= 0) {
    return res.status(400).json({ error: '无效的友链ID' });
  }

  db.run('DELETE FROM friend_links WHERE id = ?', [linkId], function (err) {
    if (err) return res.status(400).json({ error: err.message });
    if (this.changes === 0) {
      return res.status(404).json({ error: '友链不存在' });
    }
    res.json({ message: '友链删除成功' });
  });
});

export default router;
// friend.js 路由文件
