import { Router } from 'express';
import { authMiddleware, roleMiddleware, type AuthRequest } from '../middleware/auth.js';
import {
  getComplaints,
  getComplaintById,
  getComplaintsByCustomerId,
  addComplaint,
  updateComplaint,
  getOrderById,
  addSettlement,
  addMessage,
} from '../db/index.js';
import { broadcastMessage } from '../websocket/index.js';
import type {
  Complaint,
  ComplaintStatus,
  Responsibility,
} from '../../shared/types.js';

const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const { status, orderId } = req.query;
    let complaints = getComplaints();

    if (req.user?.role === 'customer') {
      complaints = getComplaintsByCustomerId(req.user!.id);
    } else if (orderId) {
      complaints = complaints.filter((c) => c.orderId === Number(orderId));
    }

    if (status) {
      complaints = complaints.filter((c) => c.status === status);
    }

    res.json(complaints);
  } catch (error) {
    console.error('Get complaints error:', error);
    res.status(500).json({ error: '获取投诉列表失败' });
  }
});

router.post('/', roleMiddleware('customer'), async (req: AuthRequest, res) => {
  try {
    const { orderId, description, temperatureScreenshot } = req.body;

    if (!orderId || !description) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    const order = getOrderById(orderId);

    if (!order) {
      return res.status(404).json({ error: '订单不存在' });
    }

    if (order.customerId !== req.user!.id) {
      return res.status(403).json({ error: '无权对该订单提交投诉' });
    }

    const existingComplaints = getComplaints();
    const existingComplaint = existingComplaints.find(
      (c) => c.orderId === orderId && c.status !== 'resolved' && c.status !== 'rejected'
    );

    if (existingComplaint) {
      return res.status(400).json({ error: '该订单已有未处理的投诉' });
    }

    const complaint: Omit<Complaint, 'id' | 'createdAt'> = {
      orderId,
      customerId: req.user!.id,
      description,
      temperatureScreenshot,
      status: 'pending',
      responsibility: null,
      compensationAmount: 0,
    };

    const newComplaint = addComplaint(complaint);

    const dispatcherUsers = [1, 2];
    for (const userId of dispatcherUsers) {
      const message = addMessage({
        userId,
        type: 'complaint_submitted',
        title: '新投诉提交',
        content: `订单 ${order.orderNo} 有新的投诉待处理`,
        relatedType: 'complaint',
        relatedId: newComplaint.id,
        isRead: false,
      });
      broadcastMessage(message);
    }

    res.status(201).json(newComplaint);
  } catch (error) {
    console.error('Create complaint error:', error);
    res.status(500).json({ error: '提交投诉失败' });
  }
});

router.put('/:id', roleMiddleware('customer', 'dispatcher'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const complaint = getComplaintById(id);

    if (!complaint) {
      return res.status(404).json({ error: '投诉不存在' });
    }

    if (req.user?.role === 'customer' && complaint.customerId !== req.user!.id) {
      return res.status(403).json({ error: '无权修改该投诉' });
    }

    const { status, description } = req.body;

    const updates: Partial<Complaint> = {};
    if (status) updates.status = status as ComplaintStatus;
    if (description) updates.description = description;

    const updatedComplaint = updateComplaint(id, updates);

    if (!updatedComplaint) {
      return res.status(404).json({ error: '投诉不存在' });
    }

    res.json(updatedComplaint);
  } catch (error) {
    console.error('Update complaint error:', error);
    res.status(500).json({ error: '更新投诉失败' });
  }
});

router.post('/:id/judge', roleMiddleware('dispatcher', 'finance'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { responsibility, compensationAmount, judgmentReason } = req.body;

    if (!responsibility) {
      return res.status(400).json({ error: '缺少责任判定' });
    }

    const complaint = getComplaintById(id);

    if (!complaint) {
      return res.status(404).json({ error: '投诉不存在' });
    }

    if (complaint.status === 'resolved' || complaint.status === 'rejected') {
      return res.status(400).json({ error: '该投诉已处理完毕' });
    }

    const status: ComplaintStatus = responsibility === 'none' ? 'rejected' : 'resolved';

    const updates: Partial<Complaint> = {
      responsibility: responsibility as Responsibility,
      compensationAmount: compensationAmount || 0,
      judgmentReason,
      status,
    };

    const updatedComplaint = updateComplaint(id, updates);

    if (!updatedComplaint) {
      return res.status(404).json({ error: '投诉不存在' });
    }

    if (compensationAmount && compensationAmount > 0 && responsibility !== 'none') {
      addSettlement({
        orderId: complaint.orderId,
        amount: -compensationAmount,
        status: 'pending',
      });

      const compMessage = addMessage({
        userId: complaint.customerId,
        type: 'compensation_generated',
        title: '赔付已生成',
        content: `您的投诉已处理，赔付金额：${compensationAmount}元`,
        relatedType: 'complaint',
        relatedId: id,
        isRead: false,
      });
      broadcastMessage(compMessage);
    }

    const message = addMessage({
      userId: complaint.customerId,
      type: 'system_notification',
      title: '投诉已处理',
      content: `您的投诉已处理，结果：${responsibility === 'none' ? '不予赔付' : '已赔付'}`,
      relatedType: 'complaint',
      relatedId: id,
      isRead: false,
    });
    broadcastMessage(message);

    res.json(updatedComplaint);
  } catch (error) {
    console.error('Judge complaint error:', error);
    res.status(500).json({ error: '责任判定失败' });
  }
});

export default router;
