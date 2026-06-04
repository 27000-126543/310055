import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { authMiddleware, generateToken, type AuthRequest } from '../middleware/auth.js';
import { getUsersWithPassword, addUser, getUserByUsername } from '../db/index.js';
import type { LoginRequest, LoginResponse } from '../../shared/types.js';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password }: LoginRequest = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' });
    }
    
    const users = getUsersWithPassword();
    const user = users.find((u) => u.username === username);
    
    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }
    
    const isValid = await bcrypt.compare(password, user.passwordHash);
    
    if (!isValid) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }
    
    const token = generateToken(user.id, user.username, user.role);
    
    const { passwordHash: _, ...userWithoutPassword } = user;
    
    const response: LoginResponse = {
      token,
      user: userWithoutPassword,
    };
    
    res.json(response);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: '登录失败，请稍后重试' });
  }
});

router.post('/logout', authMiddleware, (_req, res) => {
  res.json({ message: '已成功登出' });
});

router.get('/profile', authMiddleware, (req: AuthRequest, res) => {
  if (!req.user) {
    return res.status(401).json({ error: '用户未认证' });
  }
  
  const user = getUsersWithPassword().find((u) => u.id === req.user!.id);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }
  
  const { passwordHash: _, ...userWithoutPassword } = user;
  res.json(userWithoutPassword);
});

router.post('/register', async (req, res) => {
  try {
    const { username, password, name, role, phone, email } = req.body;
    
    if (!username || !password || !name || !role) {
      return res.status(400).json({ error: '请填写必填信息' });
    }
    
    const existingUser = getUserByUsername(username);
    if (existingUser) {
      return res.status(400).json({ error: '用户名已存在' });
    }
    
    const passwordHash = await bcrypt.hash(password, 10);
    
    const user = addUser({
      username,
      passwordHash,
      name,
      role,
      phone: phone || '',
      email: email || '',
    });
    
    const token = generateToken(user.id, user.username, user.role);
    
    const { passwordHash: _, ...userWithoutPassword } = user;
    
    res.status(201).json({
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: '注册失败，请稍后重试' });
  }
});

export default router;
