// routes/menu.js
import express from 'express';
import { db } from '../db.js';
import { authMiddleware, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const sanitizeName = (value = '') => value.trim();
const normalizeIcon = (value) => {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
};
const parseOrderIndex = (value, fallback = null) => {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) {
    return fallback;
  }
  return Math.max(parsed, 0);
};

// 获取所有菜单
router.get('/', (req, res) => {
  db.all('SELECT * FROM menus ORDER BY order_index ASC, id ASC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// 新建菜单
router.post('/', authMiddleware, requireAdmin, (req, res) => {
  const name = sanitizeName(req.body.name || '');
  if (!name) {
    return res.status(400).json({ error: '菜单名称不能为空' });
  }

  const icon = normalizeIcon(req.body.icon);
  const incomingOrder = parseOrderIndex(req.body.order_index, null);

  const insertMenu = (orderIndex) => {
    db.run(
      'INSERT INTO menus (name, icon, order_index) VALUES (?, ?, ?)',
      [name, icon, orderIndex],
      function (err) {
        if (err) {
          return res.status(400).json({ error: err.message });
        }
        res.json({ id: this.lastID, message: '菜单创建成功' });
      }
    );
  };

  if (incomingOrder === null) {
    db.get('SELECT COALESCE(MAX(order_index), -1) AS maxOrder FROM menus', (err, row) => {
      if (err) {
        return res.status(500).json({ error: '无法计算排序值' });
      }
      const nextOrder = Number.isInteger(row?.maxOrder) ? row.maxOrder + 1 : 0;
      insertMenu(nextOrder);
    });
    return;
  }

  insertMenu(incomingOrder);
});

// 更新菜单
router.put('/:id', authMiddleware, requireAdmin, (req, res) => {
  const menuId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(menuId)) {
    return res.status(400).json({ error: '无效的菜单ID' });
  }

  const name = sanitizeName(req.body.name || '');
  if (!name) {
    return res.status(400).json({ error: '菜单名称不能为空' });
  }

  const icon = normalizeIcon(req.body.icon);
  const orderIndex = parseOrderIndex(req.body.order_index, null);
  if (orderIndex === null) {
    return res.status(400).json({ error: '排序值无效' });
  }

  db.run(
    'UPDATE menus SET name = ?, icon = ?, order_index = ? WHERE id = ?',
    [name, icon, orderIndex, menuId],
    function (err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '菜单不存在' });
      }
      res.json({ message: '菜单更新成功' });
    }
  );
});

// 批量重排序
router.patch('/reorder', authMiddleware, requireAdmin, (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order) || order.length === 0) {
    return res.status(400).json({ error: '排序数据格式无效' });
  }

  const ids = order.map((value) => Number.parseInt(value, 10));
  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    return res.status(400).json({ error: '排序数据包含无效ID' });
  }

  const uniqueIds = new Set(ids);
  if (uniqueIds.size !== ids.length) {
    return res.status(400).json({ error: '排序数据包含重复ID' });
  }

  db.all('SELECT id FROM menus', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: '排序校验失败' });
    }

    const existingIds = rows.map((row) => row.id);
    if (existingIds.length !== ids.length) {
      return res.status(400).json({ error: '排序数据与菜单数量不匹配' });
    }

    const existingIdSet = new Set(existingIds);
    const hasInvalid = ids.some((id) => !existingIdSet.has(id));
    if (hasInvalid) {
      return res.status(400).json({ error: '存在无效的菜单ID' });
    }

    db.serialize(() => {
      db.run('BEGIN TRANSACTION', (beginErr) => {
        if (beginErr) {
          console.error('❌ 无法开启菜单排序事务:', beginErr.message);
          return res.status(500).json({ error: '排序更新失败' });
        }

        const stmt = db.prepare('UPDATE menus SET order_index = ? WHERE id = ?');

        const rollbackAndRespond = (message) => {
          stmt.finalize((stmtErr) => {
            if (stmtErr) {
              console.error('⚠️ 结束排序语句失败:', stmtErr.message);
            }
            db.run('ROLLBACK', (rollbackErr) => {
              if (rollbackErr) {
                console.error('⚠️ 回滚菜单排序事务失败:', rollbackErr.message);
              }
              res.status(500).json({ error: message });
            });
          });
        };

        const updateNext = (position) => {
          if (position >= ids.length) {
            stmt.finalize((finalizeErr) => {
              if (finalizeErr) {
                console.error('⚠️ 菜单排序更新提交失败:', finalizeErr.message);
                return db.run('ROLLBACK', (rollbackErr) => {
                  if (rollbackErr) {
                    console.error('⚠️ 回滚菜单排序事务失败:', rollbackErr.message);
                  }
                  res.status(500).json({ error: '排序更新失败' });
                });
              }

              db.run('COMMIT', (commitErr) => {
                if (commitErr) {
                  console.error('⚠️ 菜单排序提交失败:', commitErr.message);
                  return db.run('ROLLBACK', (rollbackErr) => {
                    if (rollbackErr) {
                      console.error('⚠️ 回滚菜单排序事务失败:', rollbackErr.message);
                    }
                    res.status(500).json({ error: '排序更新失败' });
                  });
                }

                res.json({ message: '排序已更新', order: ids });
              });
            });
            return;
          }

          const menuId = ids[position];
          stmt.run([position, menuId], (runErr) => {
            if (runErr) {
              console.error('❌ 更新菜单排序失败:', runErr.message);
              rollbackAndRespond('排序更新失败');
              return;
            }

            updateNext(position + 1);
          });
        };

        updateNext(0);
      });
    });
  });
});

// 删除菜单
router.delete('/:id', authMiddleware, requireAdmin, (req, res) => {
  const menuId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(menuId)) {
    return res.status(400).json({ error: '无效的菜单ID' });
  }

  db.run('DELETE FROM menus WHERE id = ?', [menuId], function (err) {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '菜单不存在' });
    }
    res.json({ message: '菜单删除成功' });
  });
});

export default router;
// menu.js 路由文件
