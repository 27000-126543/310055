import { Router } from 'express';
import { authMiddleware, roleMiddleware, type AuthRequest } from '../middleware/auth.js';
import {
  getAlerts,
  getAlertById,
  updateAlert,
  getOrderById,
  getOrdersByCustomerId,
} from '../db/index.js';
import type { Alert } from '../../shared/types.js';

const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const { acknowledged, orderId, type } = req.query;
    let alerts = getAlerts();

    if (req.user?.role === 'customer') {
      const customerOrders = getOrdersByCustomerId(req.user!.id);
      const customerOrderIds = customerOrders.map((o) => o.id);
      alerts = alerts.filter((a) => customerOrderIds.includes(a.orderId));
    } else if (orderId) {
      alerts = alerts.filter((a) => a.orderId === Number(orderId));
    }

    if (acknowledged !== undefined) {
      alerts = alerts.filter((a) => a.acknowledged === (acknowledged === 'true'));
    }

    if (type) {
      alerts = alerts.filter((a) => a.type === type);
    }

    res.json(alerts);
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: '获取告警列表失败' });
  }
});

router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const alert = getAlertById(id);

    if (!alert) {
      return res.status(404).json({ error: '告警不存在' });
    }

    if (req.user?.role === 'customer') {
      const order = getOrderById(alert.orderId);
      if (!order || order.customerId !== req.user!.id) {
        return res.status(403).json({ error: '无权访问该告警' });
      }
    }

    res.json(alert);
  } catch (error) {
    console.error('Get alert error:', error);
    res.status(500).json({ error: '获取告警详情失败' });
  }
});

router.put('/:id/acknowledge', roleMiddleware('dispatcher', 'warehouse', 'driver'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const alert = getAlertById(id);

    if (!alert) {
      return res.status(404).json({ error: '告警不存在' });
    }

    if (req.user?.role === 'driver') {
      const order = getOrderById(alert.orderId);
      if (!order || order.driverId !== req.user!.id) {
        return res.status(403).json({ error: '无权确认该告警' });
      }
    }

    const updatedAlert = updateAlert(id, {
      acknowledged: true,
      acknowledgedBy: req.user!.id,
      acknowledgedAt: new Date().toISOString(),
    });

    if (!updatedAlert) {
      return res.status(404).json({ error: '告警不存在' });
    }

    res.json(updatedAlert);
  } catch (error) {
    console.error('Acknowledge alert error:', error);
    res.status(500).json({ error: '确认告警失败' });
  }
});

router.post('/:id/photo', roleMiddleware('driver'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { photoUrl } = req.body;

    if (!photoUrl) {
      return res.status(400).json({ error: '缺少照片URL' });
    }

    const alert = getAlertById(id);

    if (!alert) {
      return res.status(404).json({ error: '告警不存在' });
    }

    const order = getOrderById(alert.orderId);
    if (!order || order.driverId !== req.user!.id) {
      return res.status(403).json({ error: '无权上传该告警的照片' });
    }

    const updatedAlert = updateAlert(id, { photoUrl });

    if (!updatedAlert) {
      return res.status(404).json({ error: '告警不存在' });
    }

    res.json(updatedAlert);
  } catch (error) {
    console.error('Upload alert photo error:', error);
    res.status(500).json({ error: '上传异常照片失败' });
  }
});

export default router;
