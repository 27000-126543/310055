import { Router } from 'express';
import { authMiddleware, roleMiddleware, type AuthRequest } from '../middleware/auth.js';
import {
  getOrders,
  getOrderById,
  getOrdersByCustomerId,
  addOrder,
  updateOrder,
  addSignature,
  getSignatureByOrderId,
  addMessage,
  getDrivers,
  getVehicles,
} from '../db/index.js';
import { broadcastOrderStatusUpdate, broadcastMessage } from '../websocket/index.js';
import type {
  Order,
  OrderStatus,
  TransportRecommend,
  Signature,
  MessageType,
} from '../../shared/types.js';

const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const { status, customerId } = req.query;
    let orders = getOrders();

    if (req.user?.role === 'customer') {
      orders = orders.filter((o) => o.customerId === req.user!.id);
    } else if (req.user?.role === 'driver') {
      orders = orders.filter((o) => o.driverId === req.user!.id);
    } else if (customerId) {
      orders = orders.filter((o) => o.customerId === Number(customerId));
    }

    if (status) {
      orders = orders.filter((o) => o.status === status);
    }

    res.json(orders);
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: '获取订单列表失败' });
  }
});

router.get('/:id', async (req: AuthRequest, res) => {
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

    res.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: '获取订单详情失败' });
  }
});

router.post('/', roleMiddleware('customer', 'dispatcher'), async (req: AuthRequest, res) => {
  try {
    const {
      productType,
      productName,
      weight,
      volume,
      quantity,
      origin,
      destination,
      temperatureRequirement,
      transportType,
      freight,
    } = req.body;

    if (!productType || !productName || !origin || !destination || !temperatureRequirement) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    const orderNo = `ORD${Date.now()}`;
    const customerId = req.user?.role === 'customer' ? req.user!.id : req.body.customerId;

    if (!customerId) {
      return res.status(400).json({ error: '缺少客户ID' });
    }

    const order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'> = {
      orderNo,
      customerId,
      productType,
      productName,
      weight: weight || 0,
      volume: volume || 0,
      quantity: quantity || 0,
      origin,
      destination,
      temperatureRequirement,
      transportType: transportType || null,
      freight: freight || 0,
      status: 'pending',
      driverId: null,
      vehicleId: null,
      estimatedArrival: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      actualArrival: null,
    };

    const newOrder = addOrder(order);

    const message = addMessage({
      userId: customerId,
      type: 'order_created',
      title: '订单已创建',
      content: `您的订单 ${newOrder.orderNo} 已创建成功，等待确认。`,
      relatedType: 'order',
      relatedId: newOrder.id,
      isRead: false,
    });

    broadcastMessage(message);

    res.status(201).json(newOrder);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: '创建订单失败' });
  }
});

router.put('/:id', roleMiddleware('dispatcher', 'customer'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const order = getOrderById(id);

    if (!order) {
      return res.status(404).json({ error: '订单不存在' });
    }

    if (req.user?.role === 'customer' && order.customerId !== req.user!.id) {
      return res.status(403).json({ error: '无权修改该订单' });
    }

    const updates = req.body;
    delete updates.id;
    delete updates.orderNo;
    delete updates.createdAt;
    delete updates.updatedAt;

    const updatedOrder = updateOrder(id, updates);

    if (!updatedOrder) {
      return res.status(404).json({ error: '订单不存在' });
    }

    res.json(updatedOrder);
  } catch (error) {
    console.error('Update order error:', error);
    res.status(500).json({ error: '更新订单失败' });
  }
});

router.put('/:id/status', roleMiddleware('dispatcher', 'warehouse', 'driver'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: '缺少状态字段' });
    }

    const order = getOrderById(id);

    if (!order) {
      return res.status(404).json({ error: '订单不存在' });
    }

    if (req.user?.role === 'driver' && order.driverId !== req.user!.id) {
      return res.status(403).json({ error: '无权修改该订单状态' });
    }

    const updatedOrder = updateOrder(id, { status: status as OrderStatus });

    if (!updatedOrder) {
      return res.status(404).json({ error: '订单不存在' });
    }

    broadcastOrderStatusUpdate(id, status);

    const messageTypeMap: Record<string, MessageType> = {
      assigned: 'order_assigned',
      outbound: 'outbound_completed',
      arrived: 'delivery_arrived',
      signed: 'signature_completed',
    };

    const messageType = messageTypeMap[status];
    if (messageType) {
      const message = addMessage({
        userId: order.customerId,
        type: messageType,
        title: '订单状态更新',
        content: `订单 ${order.orderNo} 状态已更新为 ${status}。`,
        relatedType: 'order',
        relatedId: order.id,
        isRead: false,
      });
      broadcastMessage(message);
    }

    res.json(updatedOrder);
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: '更新订单状态失败' });
  }
});

router.post('/recommend', roleMiddleware('customer', 'dispatcher'), async (req: AuthRequest, res) => {
  try {
    const { weight, volume, origin, destination, temperatureRequirement } = req.body;

    if (!origin || !destination || !temperatureRequirement) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    const distance = Math.floor(Math.random() * 1000) + 100;
    const durationHours = Math.floor(distance / 60) + 2;

    const recommendations: TransportRecommend[] = [];

    const truckRecommend: TransportRecommend = {
      transportType: 'refrigerated_truck',
      transportName: '冷藏车运输',
      estimatedCost: Math.floor(distance * 5 + (weight || 0) * 10),
      estimatedDuration: `${durationHours}小时`,
      capacityMatch: 90,
      tempControlAvailable: temperatureRequirement.type !== 'normal',
      recommendationScore: 85,
      description: '适合中短途运输，温控精确，灵活性高',
    };
    recommendations.push(truckRecommend);

    const containerRecommend: TransportRecommend = {
      transportType: 'container',
      transportName: '冷链集装箱',
      estimatedCost: Math.floor(distance * 3 + (volume || 0) * 20),
      estimatedDuration: `${Math.floor(durationHours * 1.2)}小时`,
      capacityMatch: 95,
      tempControlAvailable: true,
      recommendationScore: 88,
      description: '适合大批量长途运输，保温效果好',
    };
    recommendations.push(containerRecommend);

    recommendations.sort((a, b) => b.recommendationScore - a.recommendationScore);

    res.json(recommendations);
  } catch (error) {
    console.error('Recommend transport error:', error);
    res.status(500).json({ error: '获取推荐方案失败' });
  }
});

router.put('/:id/assign', roleMiddleware('dispatcher'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { driverId, vehicleId } = req.body;

    if (!driverId || !vehicleId) {
      return res.status(400).json({ error: '缺少司机ID或车辆ID' });
    }

    const order = getOrderById(id);

    if (!order) {
      return res.status(404).json({ error: '订单不存在' });
    }

    const drivers = getDrivers();
    const vehicles = getVehicles();

    const driver = drivers.find((d) => d.id === driverId);
    const vehicle = vehicles.find((v) => v.id === vehicleId);

    if (!driver) {
      return res.status(400).json({ error: '司机不存在' });
    }

    if (!vehicle) {
      return res.status(400).json({ error: '车辆不存在' });
    }

    const updatedOrder = updateOrder(id, {
      driverId,
      vehicleId,
      status: 'assigned',
    });

    if (!updatedOrder) {
      return res.status(404).json({ error: '订单不存在' });
    }

    broadcastOrderStatusUpdate(id, 'assigned');

    const message = addMessage({
      userId: order.customerId,
      type: 'order_assigned',
      title: '订单已分配',
      content: `订单 ${order.orderNo} 已分配给司机 ${driver.name}，车辆 ${vehicle.plateNo}。`,
      relatedType: 'order',
      relatedId: order.id,
      isRead: false,
    });
    broadcastMessage(message);

    const driverMessage = addMessage({
      userId: driver.userId,
      type: 'order_assigned',
      title: '新任务分配',
      content: `您有新的运输任务：订单 ${order.orderNo}，请及时处理。`,
      relatedType: 'order',
      relatedId: order.id,
      isRead: false,
    });
    broadcastMessage(driverMessage);

    res.json(updatedOrder);
  } catch (error) {
    console.error('Assign order error:', error);
    res.status(500).json({ error: '分配订单失败' });
  }
});

router.post('/:id/sign', roleMiddleware('customer', 'driver'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { signatoryName, signatoryPhone, eSignatureUrl, signatureImage } = req.body;

    if (!signatoryName || !signatoryPhone || !eSignatureUrl) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    const order = getOrderById(id);

    if (!order) {
      return res.status(404).json({ error: '订单不存在' });
    }

    if (req.user?.role === 'customer' && order.customerId !== req.user!.id) {
      return res.status(403).json({ error: '无权签收该订单' });
    }

    const existingSignature = getSignatureByOrderId(id);
    if (existingSignature) {
      return res.status(400).json({ error: '该订单已签收' });
    }

    const signature: Omit<Signature, 'id'> = {
      orderId: id,
      signatoryName,
      signatoryPhone,
      signedAt: new Date().toISOString(),
      signatureImage,
      eSignatureUrl,
    };

    const newSignature = addSignature(signature);

    updateOrder(id, {
      status: 'signed',
      actualArrival: new Date().toISOString(),
    });

    broadcastOrderStatusUpdate(id, 'signed');

    const message = addMessage({
      userId: order.customerId,
      type: 'signature_completed',
      title: '订单已签收',
      content: `订单 ${order.orderNo} 已成功签收。`,
      relatedType: 'order',
      relatedId: order.id,
      isRead: false,
    });
    broadcastMessage(message);

    res.status(201).json(newSignature);
  } catch (error) {
    console.error('Sign order error:', error);
    res.status(500).json({ error: '签收订单失败' });
  }
});

router.get('/:id/signature', async (req: AuthRequest, res) => {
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

    const signature = getSignatureByOrderId(id);

    if (!signature) {
      return res.status(404).json({ error: '该订单尚未签收' });
    }

    res.json(signature);
  } catch (error) {
    console.error('Get signature error:', error);
    res.status(500).json({ error: '获取签收信息失败' });
  }
});

export default router;
