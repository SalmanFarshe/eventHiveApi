import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import * as eventController from './event.controller.js';
import { createEventSchema, updateEventSchema } from './event.validation.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorizeRoles('organizer'),
  validateBody(createEventSchema),
  eventController.createEvent
);

router.get('/', eventController.getAllEvents);
router.get('/:id', eventController.getEventById);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('organizer'),
  validateBody(updateEventSchema),
  eventController.updateEvent
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('organizer'),
  eventController.deleteEvent
);

export default router;
