// routes/card.js
import express from 'express';
import { db } from '../db.js';
import { authMiddleware, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const sanitizeText = (value = '') => value.trim();
const normalizeIcon = (value) => {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
};
const parseMenuId = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
};

const ensureMenuExists = (menuId, res, onSuccess) => {
  db.get('SELECT id FROM menus WHERE id = ?', [menuId], (err, row) => {
    if (err) {
      res.status(500).json({ error: '菜单校验失败' });
      return;
    }

    if (!row) {
      res.status(404).json({ error: '指定的菜单不存在' });
      return;
    }

    onSuccess();
  });
};

// 获取所有卡片（可选按菜单分类）
router.get('/', (req, res) => {
  const { menu_id: menuIdParam } = req.query;
  const menuId = parseMenuId(menuIdParam);

  let sql = 'SELECT * FROM cards';
  const params = [];

  if (menuId) {
    sql += ' WHERE menu_id = ?';
    params.push(menuId);
  }

  sql += ' ORDER BY id ASC';

  db.all(sql, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// 新增卡片
router.post('/', authMiddleware, requireAdmin, (req, res) => {
  const title = sanitizeText(req.body.title || '');
  const url = sanitizeText(req.body.url || '');
  const icon = normalizeIcon(req.body.icon);
  const menuId = parseMenuId(req.body.menu_id);

  if (!title) {
    return res.status(400).json({ error: '卡片标题不能为空' });
  }

  if (!url) {
    return res.status(400).json({ error: '卡片链接不能为空' });
  }

  if (!menuId) {
    return res.status(400).json({ error: '必须指定有效的菜单' });
  }

  const insertCard = () => {
    db.run(
      'INSERT INTO cards (title, url, icon, menu_id) VALUES (?, ?, ?, ?)',
      [title, url, icon, menuId],
      function (err) {
        if (err) {
          return res.status(400).json({ error: err.message });
        }
        res.json({ id: this.lastID, message: '卡片创建成功' });
      }
    );
  };

  ensureMenuExists(menuId, res, insertCard);
});

// 更新卡片
router.put('/:id', authMiddleware, requireAdmin, (req, res) => {
  const cardId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(cardId) || cardId <= 0) {
    return res.status(400).json({ error: '无效的卡片ID' });
  }

  const title = sanitizeText(req.body.title || '');
  const url = sanitizeText(req.body.url || '');
  const icon = normalizeIcon(req.body.icon);
  const menuId = parseMenuId(req.body.menu_id);

  if (!title) {
    return res.status(400).json({ error: '卡片标题不能为空' });
  }

  if (!url) {
    return res.status(400).json({ error: '卡片链接不能为空' });
  }

  if (!menuId) {
    return res.status(400).json({ error: '必须指定有效的菜单' });
  }

  const updateCard = () => {
    db.run(
      'UPDATE cards SET title = ?, url = ?, icon = ?, menu_id = ? WHERE id = ?',
      [title, url, icon, menuId, cardId],
      function (err) {
        if (err) {
          return res.status(400).json({ error: err.message });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: '卡片不存在' });
        }
        res.json({ message: '卡片更新成功' });
      }
    );
  };

  ensureMenuExists(menuId, res, updateCard);
});

// 删除卡片
router.delete('/:id', authMiddleware, requireAdmin, (req, res) => {
  const cardId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(cardId) || cardId <= 0) {
    return res.status(400).json({ error: '无效的卡片ID' });
  }

  db.run('DELETE FROM cards WHERE id = ?', [cardId], function (err) {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '卡片不存在' });
    }
    res.json({ message: '卡片删除成功' });
  });
});

export default router;
// card.js 路由文件
