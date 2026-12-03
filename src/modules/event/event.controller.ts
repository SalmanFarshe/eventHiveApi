import type { Request, Response } from 'express';
import { parseId } from '../../middleware/validate.middleware.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as eventService from './event.service.js';

export const createEvent = async (req: Request, res: Response) => {
  const event = await eventService.createEvent(req.user!.id, req.body);
  sendResponse(res, 201, 'Event created successfully', event);
};

export const getAllEvents = async (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const events = await eventService.getAllEvents(search);
  sendResponse(res, 200, 'Events retrieved successfully', events);
};

export const getEventById = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const event = await eventService.getEventById(id);
  sendResponse(res, 200, 'Event retrieved successfully', event);
};

export const updateEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const event = await eventService.updateEvent(id, req.user!.id, req.body);
  sendResponse(res, 200, 'Event updated successfully', event);
};

export const deleteEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  await eventService.deleteEvent(id, req.user!.id);
  sendResponse(res, 200, 'Event deleted successfully', null);
};
