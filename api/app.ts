/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import ordersRoutes from './routes/orders.js'
import temperatureRoutes from './routes/temperature.js'
import alertsRoutes from './routes/alerts.js'
import inventoryRoutes from './routes/inventory.js'
import dispatchRoutes from './routes/dispatch.js'
import complaintsRoutes from './routes/complaints.js'
import financeRoutes from './routes/finance.js'
import messagesRoutes from './routes/messages.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/orders', ordersRoutes)
app.use('/api/orders', temperatureRoutes)
app.use('/api/alerts', alertsRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api', dispatchRoutes)
app.use('/api/complaints', complaintsRoutes)
app.use('/api/finance', financeRoutes)
app.use('/api/messages', messagesRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
