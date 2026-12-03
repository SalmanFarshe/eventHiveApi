import type { Request, Response } from 'express';
import { parseId } from '../../middleware/validate.middleware.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as bookingService from './booking.service.js';

export const createBooking = async (req: Request, res: Response) => {
  const booking = await bookingService.createBooking(req.user!.id, req.body);
  sendResponse(res, 201, 'Tickets booked successfully', booking);
};

export const getUserBookings = async (req: Request, res: Response) => {
  const bookings = await bookingService.getUserBookings(req.user!.id);
  sendResponse(res, 200, 'Bookings retrieved successfully', bookings);
};

export const cancelBooking = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const booking = await bookingService.cancelBooking(id, req.user!.id);
  sendResponse(res, 200, 'Booking cancelled successfully', booking);
};
