import { Router } from 'express';
import { authMiddleware, roleMiddleware, type AuthRequest } from '../middleware/auth.js';
import {
  getTemperatureReadingsByOrderId,
  addTemperatureReading,
  getOrderById,
  addAlert,
  addMessage,
} from '../db/index.js';
import { broadcastTemperatureReading, broadcastAlert, broadcastMessage } from '../websocket/index.js';
import type { TemperatureReading, AlertType, AlertSeverity } from '../../shared/types.js';

const router = Router();

router.use(authMiddleware);

router.get('/:id/temperature', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const order = getOrderById(id);

    if (!order) {
      return res.status(404).json({ error: '订单不存在' });
    }

    if (req.user?.role === 'customer' && order.customerId !== req.user!.id) {
      return res.status(403).json({ error: '无权访问该订单' });
    }

    if (req.user?.role === 'driver' && order.driverId !== req.user!.id) {
      return res.status(403).json({ error: '无权访问该订单' });
    }

    const readings = getTemperatureReadingsByOrderId(id);
    res.json(readings);
  } catch (error) {
    console.error('Get temperature readings error:', error);
    res.status(500).json({ error: '获取温度数据失败' });
  }
});

router.post('/:id/temperature', roleMiddleware('driver'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { sensorId, temperature, location } = req.body;

    if (!sensorId || temperature === undefined || !location) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    const order = getOrderById(id);

    if (!order) {
      return res.status(404).json({ error: '订单不存在' });
    }

    if (order.driverId !== req.user!.id) {
      return res.status(403).json({ error: '无权上报该订单的温度数据' });
    }

    const { minTemp, maxTemp } = order.temperatureRequirement;
    const isNormal = temperature >= minTemp && temperature <= maxTemp;

    const reading: Omit<TemperatureReading, 'id'> = {
      orderId: id,
      sensorId,
      temperature,
      location,
      timestamp: new Date().toISOString(),
      isNormal,
    };

    const newReading = addTemperatureReading(reading);
    broadcastTemperatureReading(newReading);

    if (!isNormal) {
      const alertType: AlertType = temperature > maxTemp ? 'temperature_high' : 'temperature_low';
      const severity: AlertSeverity = Math.abs(temperature - (minTemp + maxTemp) / 2) > 5 ? 'danger' : 'warning';
      const threshold = temperature > maxTemp ? maxTemp : minTemp;

      const alert = addAlert({
        orderId: id,
        type: alertType,
        severity,
        message: `订单 ${order.orderNo} 温度${temperature > maxTemp ? '过高' : '过低'}：${temperature}°C，阈值：${threshold}°C`,
        temperature,
        threshold,
        location,
        acknowledged: false,
      });

      const targetUserIds = [order.customerId];
      broadcastAlert(alert, targetUserIds);

      const message = addMessage({
        userId: order.customerId,
        type: 'temperature_alert',
        title: '温度异常告警',
        content: `订单 ${order.orderNo} 温度异常：${temperature}°C，请及时关注。`,
        relatedType: 'order',
        relatedId: id,
        isRead: false,
      });
      broadcastMessage(message);
    }

    res.status(201).json(newReading);
  } catch (error) {
    console.error('Add temperature reading error:', error);
    res.status(500).json({ error: '上报温度数据失败' });
  }
});

export default router;
