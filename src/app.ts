import cors from 'cors';
import express, { type Request, type Response } from 'express';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import authRoutes from './modules/auth/auth.route.js';
import bookingRoutes from './modules/booking/booking.route.js';
import eventRoutes from './modules/event/event.route.js';
import { sendResponse } from './utils/sendResponse.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (_req: Request, res: Response) => {
  sendResponse(res, 200, 'EventHive API is running', null);
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/bookings', bookingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
