import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import * as bookingController from './booking.controller.js';
import { createBookingSchema } from './booking.validation.js';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorizeRoles('attendee', 'organizer'),
  validateBody(createBookingSchema),
  bookingController.createBooking
);

router.get(
  '/',
  authorizeRoles('attendee', 'organizer'),
  bookingController.getUserBookings
);

router.patch(
  '/:id/cancel',
  authorizeRoles('attendee', 'organizer'),
  bookingController.cancelBooking
);

export default router;
