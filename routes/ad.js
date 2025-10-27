// ad.js 路由文件
// routes/ad.js
import express from 'express';
import { db } from '../db.js';
import { authMiddleware, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const sanitizeText = (value = '') => value.trim();
const normalizeLink = (value) => {
  const trimmed = sanitizeText(value);
  return trimmed.length > 0 ? trimmed : null;
};

// 获取广告列表
router.get('/', (req, res) => {
  db.all('SELECT * FROM ads ORDER BY id ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// 添加广告
router.post('/', authMiddleware, requireAdmin, (req, res) => {
  const image = sanitizeText(req.body.image || '');
  const link = normalizeLink(req.body.link);

  if (!image) {
    return res.status(400).json({ error: '图片地址不能为空' });
  }

  db.run('INSERT INTO ads (image, link) VALUES (?, ?)', [image, link], function (err) {
    if (err) return res.status(400).json({ error: err.message });
    res.json({ id: this.lastID, message: '广告添加成功' });
  });
});

// 更新广告
router.put('/:id', authMiddleware, requireAdmin, (req, res) => {
  const adId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(adId) || adId <= 0) {
    return res.status(400).json({ error: '无效的广告ID' });
  }

  const image = sanitizeText(req.body.image || '');
  const link = normalizeLink(req.body.link);

  if (!image) {
    return res.status(400).json({ error: '图片地址不能为空' });
  }

  db.run('UPDATE ads SET image = ?, link = ? WHERE id = ?', [image, link, adId], function (err) {
    if (err) return res.status(400).json({ error: err.message });
    if (this.changes === 0) {
      return res.status(404).json({ error: '广告不存在' });
    }
    res.json({ message: '广告更新成功' });
  });
});

// 删除广告
router.delete('/:id', authMiddleware, requireAdmin, (req, res) => {
  const adId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(adId) || adId <= 0) {
    return res.status(400).json({ error: '无效的广告ID' });
  }

  db.run('DELETE FROM ads WHERE id = ?', [adId], function (err) {
    if (err) return res.status(400).json({ error: err.message });
    if (this.changes === 0) {
      return res.status(404).json({ error: '广告不存在' });
    }
    res.json({ message: '广告删除成功' });
  });
});

export default router;
