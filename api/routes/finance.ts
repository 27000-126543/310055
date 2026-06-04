import { Router } from 'express';
import { authMiddleware, roleMiddleware, type AuthRequest } from '../middleware/auth.js';
import {
  getSettlements,
  getComplaints,
  getMonthlyReports,
  getOrders,
  addMessage,
} from '../db/index.js';
import { broadcastMessage } from '../websocket/index.js';
import type { Settlement, MonthlyReport } from '../../shared/types.js';

const router = Router();

router.use(authMiddleware);
router.use(roleMiddleware('finance', 'dispatcher'));

router.get('/settlements', async (req: AuthRequest, res) => {
  try {
    const { status, orderId, startDate, endDate } = req.query;
    let settlements = getSettlements();

    if (orderId) {
      settlements = settlements.filter((s) => s.orderId === Number(orderId));
    }

    if (status) {
      settlements = settlements.filter((s) => s.status === status);
    }

    if (startDate) {
      settlements = settlements.filter((s) => s.settledAt && s.settledAt >= startDate);
    }

    if (endDate) {
      settlements = settlements.filter((s) => s.settledAt && s.settledAt <= endDate);
    }

    res.json(settlements);
  } catch (error) {
    console.error('Get settlements error:', error);
    res.status(500).json({ error: '获取结算列表失败' });
  }
});

router.get('/compensations', async (req: AuthRequest, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    let complaints = getComplaints();

    complaints = complaints.filter((c) => c.compensationAmount > 0);

    if (status) {
      complaints = complaints.filter((c) => c.status === status);
    }

    if (startDate) {
      complaints = complaints.filter((c) => c.createdAt >= startDate);
    }

    if (endDate) {
      complaints = complaints.filter((c) => c.createdAt <= endDate);
    }

    const compensations = complaints.map((c) => ({
      id: c.id,
      orderId: c.orderId,
      orderNo: c.orderNo,
      customerId: c.customerId,
      customerName: c.customerName,
      amount: c.compensationAmount,
      responsibility: c.responsibility,
      status: c.status,
      createdAt: c.createdAt,
    }));

    res.json(compensations);
  } catch (error) {
    console.error('Get compensations error:', error);
    res.status(500).json({ error: '获取赔付列表失败' });
  }
});

router.get('/reports', async (req: AuthRequest, res) => {
  try {
    const { year, month } = req.query;
    let reports = getMonthlyReports();

    if (year) {
      reports = reports.filter((r) => r.year === Number(year));
    }

    if (month) {
      reports = reports.filter((r) => r.month === Number(month));
    }

    reports.sort((a, b) => b.year - a.year || b.month - a.month);

    res.json(reports);
  } catch (error) {
    console.error('Get financial reports error:', error);
    res.status(500).json({ error: '获取财务报表失败' });
  }
});

router.get('/monthly', async (req: AuthRequest, res) => {
  try {
    const { year, month } = req.query;
    const currentDate = new Date();
    const targetYear = year ? Number(year) : currentDate.getFullYear();
    const targetMonth = month ? Number(month) : currentDate.getMonth() + 1;

    const orders = getOrders();
    const settlements = getSettlements();
    const complaints = getComplaints();

    const filteredOrders = orders.filter((o) => {
      const orderDate = new Date(o.createdAt);
      return orderDate.getFullYear() === targetYear && orderDate.getMonth() + 1 === targetMonth;
    });

    const filteredSettlements = settlements.filter((s) => {
      if (!s.settledAt) return false;
      const settledDate = new Date(s.settledAt);
      return settledDate.getFullYear() === targetYear && settledDate.getMonth() + 1 === targetMonth;
    });

    const filteredComplaints = complaints.filter((c) => {
      const complaintDate = new Date(c.createdAt);
      return complaintDate.getFullYear() === targetYear && complaintDate.getMonth() + 1 === targetMonth;
    });

    const totalRevenue = filteredOrders.reduce((sum, o) => sum + o.freight, 0);
    const totalCompensation = filteredComplaints.reduce((sum, c) => sum + c.compensationAmount, 0);
    const paidSettlements = filteredSettlements.filter((s) => s.status === 'paid');
    const totalPaid = paidSettlements.reduce((sum, s) => sum + s.amount, 0);
    const pendingSettlements = filteredSettlements.filter((s) => s.status === 'pending');
    const totalPending = pendingSettlements.reduce((sum, s) => sum + s.amount, 0);

    const completedOrders = filteredOrders.filter((o) => o.status === 'completed');
    const onTimeOrders = completedOrders.filter((o) => {
      if (!o.actualArrival || !o.estimatedArrival) return true;
      return new Date(o.actualArrival) <= new Date(o.estimatedArrival);
    });

    const monthlyData = {
      year: targetYear,
      month: targetMonth,
      totalOrders: filteredOrders.length,
      completedOrders: completedOrders.length,
      totalRevenue,
      totalCompensation,
      totalPaid,
      totalPending,
      netProfit: totalRevenue - totalCompensation,
      onTimeRate: completedOrders.length > 0 ? parseFloat(((onTimeOrders.length / completedOrders.length) * 100).toFixed(2)) : 100,
      complaintCount: filteredComplaints.length,
      averageOrderValue: filteredOrders.length > 0 ? parseFloat((totalRevenue / filteredOrders.length).toFixed(2)) : 0,
    };

    res.json(monthlyData);
  } catch (error) {
    console.error('Get monthly stats error:', error);
    res.status(500).json({ error: '获取月度统计数据失败' });
  }
});

export default router;
