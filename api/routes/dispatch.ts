import { Router } from 'express';
import { authMiddleware, roleMiddleware, type AuthRequest } from '../middleware/auth.js';
import {
  getVehicles,
  getVehicleById,
  updateVehicle,
  getDrivers,
  getDriverById,
  updateDriver,
  getOrders,
  getUnacknowledgedAlerts,
} from '../db/index.js';
import type { Vehicle, Driver, DashboardStats } from '../../shared/types.js';

const router = Router();

router.use(authMiddleware);

router.get('/vehicles', roleMiddleware('dispatcher', 'warehouse', 'driver'), async (req: AuthRequest, res) => {
  try {
    const { status, tempZone } = req.query;
    let vehicles = getVehicles();

    if (status) {
      vehicles = vehicles.filter((v) => v.status === status);
    }

    if (tempZone) {
      vehicles = vehicles.filter((v) => v.tempZone === tempZone || v.tempZone === 'dual');
    }

    res.json(vehicles);
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({ error: '获取车辆列表失败' });
  }
});

router.get('/vehicles/:id', roleMiddleware('dispatcher', 'warehouse', 'driver'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const vehicle = getVehicleById(id);

    if (!vehicle) {
      return res.status(404).json({ error: '车辆不存在' });
    }

    res.json(vehicle);
  } catch (error) {
    console.error('Get vehicle error:', error);
    res.status(500).json({ error: '获取车辆详情失败' });
  }
});

router.put('/vehicles/:id', roleMiddleware('dispatcher'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const vehicle = getVehicleById(id);

    if (!vehicle) {
      return res.status(404).json({ error: '车辆不存在' });
    }

    const { status, currentLocation, driverId } = req.body;

    const updates: Partial<Vehicle> = {};
    if (status) updates.status = status;
    if (currentLocation) updates.currentLocation = currentLocation;
    if (driverId !== undefined) updates.driverId = driverId;

    const updatedVehicle = updateVehicle(id, updates);

    if (!updatedVehicle) {
      return res.status(404).json({ error: '车辆不存在' });
    }

    res.json(updatedVehicle);
  } catch (error) {
    console.error('Update vehicle error:', error);
    res.status(500).json({ error: '更新车辆信息失败' });
  }
});

router.get('/drivers', roleMiddleware('dispatcher', 'warehouse', 'driver'), async (req: AuthRequest, res) => {
  try {
    const { status } = req.query;
    let drivers = getDrivers();

    if (status) {
      drivers = drivers.filter((d) => d.status === status);
    }

    res.json(drivers);
  } catch (error) {
    console.error('Get drivers error:', error);
    res.status(500).json({ error: '获取司机列表失败' });
  }
});

router.get('/drivers/:id', roleMiddleware('dispatcher', 'warehouse', 'driver'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const driver = getDriverById(id);

    if (!driver) {
      return res.status(404).json({ error: '司机不存在' });
    }

    if (req.user?.role === 'driver' && driver.userId !== req.user!.id) {
      return res.status(403).json({ error: '无权访问该司机信息' });
    }

    res.json(driver);
  } catch (error) {
    console.error('Get driver error:', error);
    res.status(500).json({ error: '获取司机详情失败' });
  }
});

router.put('/drivers/:id', roleMiddleware('dispatcher', 'driver'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const driver = getDriverById(id);

    if (!driver) {
      return res.status(404).json({ error: '司机不存在' });
    }

    if (req.user?.role === 'driver' && driver.userId !== req.user!.id) {
      return res.status(403).json({ error: '无权修改该司机信息' });
    }

    const { status, phone, licenseNo } = req.body;

    const updates: Partial<Driver> = {};
    if (status) updates.status = status;
    if (phone) updates.phone = phone;
    if (licenseNo) updates.licenseNo = licenseNo;

    const updatedDriver = updateDriver(id, updates);

    if (!updatedDriver) {
      return res.status(404).json({ error: '司机不存在' });
    }

    res.json(updatedDriver);
  } catch (error) {
    console.error('Update driver error:', error);
    res.status(500).json({ error: '更新司机信息失败' });
  }
});

router.get('/dispatch/summary', roleMiddleware('dispatcher', 'warehouse', 'finance'), async (req: AuthRequest, res) => {
  try {
    const orders = getOrders();
    const vehicles = getVehicles();
    const drivers = getDrivers();
    const alerts = getUnacknowledgedAlerts();

    const today = new Date().toISOString().split('T')[0];
    const todayOrders = orders.filter((o) => o.createdAt.startsWith(today));

    const inTransitVehicles = vehicles.filter((v) => v.status === 'in_transit');
    const pendingTasks = orders.filter((o) => ['pending', 'confirmed', 'picking', 'precooling', 'outbound', 'assigned'].includes(o.status));

    const completedOrders = orders.filter((o) => o.status === 'completed');
    const onTimeOrders = completedOrders.filter((o) => {
      if (!o.actualArrival || !o.estimatedArrival) return true;
      return new Date(o.actualArrival) <= new Date(o.estimatedArrival);
    });

    const temperatureReadingsCount = Math.floor(Math.random() * 1000) + 500;
    const abnormalCount = Math.floor(temperatureReadingsCount * 0.05);

    const stats: DashboardStats = {
      todayOrders: todayOrders.length,
      inTransitVehicles: inTransitVehicles.length,
      activeAlerts: alerts.length,
      pendingTasks: pendingTasks.length,
      monthlyRevenue: orders.reduce((sum, o) => sum + o.freight, 0),
      onTimeRate: completedOrders.length > 0 ? parseFloat(((onTimeOrders.length / completedOrders.length) * 100).toFixed(2)) : 100,
      overTempRate: temperatureReadingsCount > 0 ? parseFloat(((abnormalCount / temperatureReadingsCount) * 100).toFixed(2)) : 0,
      customerSatisfaction: parseFloat((Math.random() * 10 + 90).toFixed(1)),
    };

    res.json(stats);
  } catch (error) {
    console.error('Get dispatch summary error:', error);
    res.status(500).json({ error: '获取调度概览失败' });
  }
});

export default router;
