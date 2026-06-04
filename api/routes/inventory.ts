import { Router } from 'express';
import { authMiddleware, roleMiddleware, type AuthRequest } from '../middleware/auth.js';
import {
  getInventory,
  getInventoryById,
  updateInventory,
  addMessage,
} from '../db/index.js';
import { broadcastMessage } from '../websocket/index.js';
import type { Inventory, InventoryReport, TemperatureType } from '../../shared/types.js';

const router = Router();

router.use(authMiddleware);

router.get('/', roleMiddleware('warehouse', 'dispatcher', 'finance'), async (req: AuthRequest, res) => {
  try {
    const { temperatureZone, location, lowStock } = req.query;
    let inventory = getInventory();

    if (temperatureZone) {
      inventory = inventory.filter((i) => i.temperatureZone === temperatureZone);
    }

    if (location) {
      inventory = inventory.filter((i) => i.location === location);
    }

    if (lowStock === 'true') {
      inventory = inventory.filter((i) => i.quantity < 100);
    }

    res.json(inventory);
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({ error: '获取库存列表失败' });
  }
});

router.get('/report', roleMiddleware('warehouse', 'dispatcher', 'finance'), async (req: AuthRequest, res) => {
  try {
    const inventory = getInventory();

    const totalValue = inventory.reduce((sum, item) => sum + item.quantity * 10, 0);
    const inboundQuantity = Math.floor(Math.random() * 5000) + 1000;
    const outboundQuantity = Math.floor(Math.random() * 4000) + 800;
    const lowStockItems = inventory.filter((i) => i.quantity < 100).length;

    const report: InventoryReport = {
      date: new Date().toISOString().split('T')[0],
      turnoverRate: parseFloat(((outboundQuantity / (inventory.reduce((sum, i) => sum + i.quantity, 0) || 1)) * 100).toFixed(2)),
      inboundQuantity,
      outboundQuantity,
      totalValue,
      lowStockItems,
    };

    res.json(report);
  } catch (error) {
    console.error('Get inventory report error:', error);
    res.status(500).json({ error: '获取库存日报失败' });
  }
});

router.get('/:id', roleMiddleware('warehouse', 'dispatcher', 'finance'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const item = getInventoryById(id);

    if (!item) {
      return res.status(404).json({ error: '库存不存在' });
    }

    res.json(item);
  } catch (error) {
    console.error('Get inventory item error:', error);
    res.status(500).json({ error: '获取库存详情失败' });
  }
});

router.put('/:id', roleMiddleware('warehouse'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const item = getInventoryById(id);

    if (!item) {
      return res.status(404).json({ error: '库存不存在' });
    }

    const { quantity, location, temperatureZone } = req.body;

    if (quantity !== undefined && quantity < 0) {
      return res.status(400).json({ error: '库存数量不能为负数' });
    }

    const updates: Partial<Inventory> = {};
    if (quantity !== undefined) updates.quantity = quantity;
    if (location) updates.location = location;
    if (temperatureZone) updates.temperatureZone = temperatureZone as TemperatureType;

    const updatedItem = updateInventory(id, updates);

    if (!updatedItem) {
      return res.status(404).json({ error: '库存不存在' });
    }

    if (updatedItem.quantity < 50) {
      const warehouseUsers = [1, 2];
      for (const userId of warehouseUsers) {
        const message = addMessage({
          userId,
          type: 'system_notification',
          title: '库存预警',
          content: `商品 ${updatedItem.productName} 库存不足，当前数量：${updatedItem.quantity}`,
          relatedType: 'inventory',
          relatedId: id,
          isRead: false,
        });
        broadcastMessage(message);
      }
    }

    res.json(updatedItem);
  } catch (error) {
    console.error('Update inventory error:', error);
    res.status(500).json({ error: '更新库存失败' });
  }
});

export default router;
