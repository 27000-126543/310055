import { Router } from 'express';
import { authMiddleware, roleMiddleware, type AuthRequest } from '../middleware/auth.js';
import {
  getMessagesByUserId,
  getUnreadMessagesByUserId,
  updateMessage,
  addMessage,
  getUserById,
} from '../db/index.js';
import { broadcastMessage } from '../websocket/index.js';
import type { Message, MessageType } from '../../shared/types.js';

const router = Router();

router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: '用户未认证' });
    }

    const { isRead, type, unreadFirst } = req.query;
    let messages = getMessagesByUserId(req.user.id);

    if (isRead !== undefined) {
      messages = messages.filter((m) => m.isRead === (isRead === 'true'));
    }

    if (type) {
      messages = messages.filter((m) => m.type === type);
    }

    if (unreadFirst === 'true') {
      messages.sort((a, b) => {
        if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    } else {
      messages.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const unreadCount = getUnreadMessagesByUserId(req.user.id).length;

    res.json({
      messages,
      unreadCount,
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: '获取消息列表失败' });
  }
});

router.put('/:id/read', async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: '用户未认证' });
    }

    const id = Number(req.params.id);
    const messages = getMessagesByUserId(req.user.id);
    const message = messages.find((m) => m.id === id);

    if (!message) {
      return res.status(404).json({ error: '消息不存在' });
    }

    const updatedMessage = updateMessage(id, { isRead: true });

    if (!updatedMessage) {
      return res.status(404).json({ error: '消息不存在' });
    }

    res.json(updatedMessage);
  } catch (error) {
    console.error('Mark message read error:', error);
    res.status(500).json({ error: '标记消息已读失败' });
  }
});

router.post('/', roleMiddleware('dispatcher', 'warehouse', 'finance'), async (req: AuthRequest, res) => {
  try {
    const { userId, type, title, content, relatedType, relatedId } = req.body;

    if (!userId || !type || !title || !content) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    const user = getUserById(userId);
    if (!user) {
      return res.status(404).json({ error: '接收用户不存在' });
    }

    const message: Omit<Message, 'id' | 'createdAt'> = {
      userId,
      type: type as MessageType,
      title,
      content,
      relatedType,
      relatedId,
      isRead: false,
    };

    const newMessage = addMessage(message);
    broadcastMessage(newMessage);

    res.status(201).json(newMessage);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: '发送消息失败' });
  }
});

export default router;
