import { pool } from '../../config/db.js';
import { AppError } from '../../utils/appError.js';
import type { CreateEventInput, UpdateEventInput } from './event.validation.js';

interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

interface EventWithOrganizerRow extends EventRow {
  org_id: number;
  org_name: string;
  org_email: string;
}

export const createEvent = async (
  organizerId: number,
  data: CreateEventInput
) => {
  const result = await pool.query<EventRow>(
    `INSERT INTO events (
       title, description, category, date, location,
       total_seats, available_seats, price, organizer_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING id, title, description, category, date, location,
               total_seats, available_seats, price, organizer_id,
               created_at, updated_at`,
    [
      data.title,
      data.description,
      data.category,
      data.date,
      data.location,
      data.total_seats,
      data.price.toFixed(2),
      organizerId,
    ]
  );

  return result.rows[0];
};

export const getAllEvents = async (search?: string) => {
  const keyword = search?.trim();

  if (keyword) {
    const result = await pool.query<EventRow>(
      `SELECT id, title, description, category, date, location,
              total_seats, available_seats, price, organizer_id,
              created_at, updated_at
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [`%${keyword}%`]
    );
    return result.rows;
  }

  const result = await pool.query<EventRow>(
    `SELECT id, title, description, category, date, location,
            total_seats, available_seats, price, organizer_id,
            created_at, updated_at
     FROM events
     ORDER BY created_at DESC, id DESC`
  );
  return result.rows;
};

export const getEventById = async (eventId: number) => {
  const result = await pool.query<EventWithOrganizerRow>(
    `SELECT
       e.id, e.title, e.description, e.category, e.date, e.location,
       e.total_seats, e.available_seats, e.price, e.organizer_id,
       e.created_at, e.updated_at,
       u.id AS org_id, u.name AS org_name, u.email AS org_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [eventId]
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, 'Event not found');
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.org_id,
      name: row.org_name,
      email: row.org_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

export const updateEvent = async (
  eventId: number,
  userId: number,
  data: UpdateEventInput
) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query<{ id: number; organizer_id: number }>(
      'SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE',
      [eventId]
    );

    const existing = eventResult.rows[0];
    if (!existing) {
      throw new AppError(404, 'Event not found');
    }

    if (existing.organizer_id !== userId) {
      throw new AppError(403, 'You can only update your own events');
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.title !== undefined) {
      values.push(data.title);
      updates.push(`title = $${values.length}`);
    }
    if (data.description !== undefined) {
      values.push(data.description);
      updates.push(`description = $${values.length}`);
    }
    if (data.category !== undefined) {
      values.push(data.category);
      updates.push(`category = $${values.length}`);
    }
    if (data.date !== undefined) {
      values.push(data.date);
      updates.push(`date = $${values.length}`);
    }
    if (data.location !== undefined) {
      values.push(data.location);
      updates.push(`location = $${values.length}`);
    }
    if (data.price !== undefined) {
      values.push(data.price.toFixed(2));
      updates.push(`price = $${values.length}`);
    }

    if (data.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: number }>(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId]
      );

      const soldTickets = soldResult.rows[0]?.sold ?? 0;
      const newAvailableSeats = data.total_seats - soldTickets;

      if (newAvailableSeats < 0) {
        throw new AppError(
          400,
          'Total seats cannot be lower than tickets already sold'
        );
      }

      values.push(data.total_seats);
      updates.push(`total_seats = $${values.length}`);

      values.push(newAvailableSeats);
      updates.push(`available_seats = $${values.length}`);
    }

    updates.push('updated_at = NOW()');
    values.push(eventId);

    const updated = await client.query<EventRow>(
      `UPDATE events
       SET ${updates.join(', ')}
       WHERE id = $${values.length}
       RETURNING id, title, description, category, date, location,
                 total_seats, available_seats, price, organizer_id,
                 created_at, updated_at`,
      values
    );

    await client.query('COMMIT');
    return updated.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const deleteEvent = async (eventId: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query<{ id: number; organizer_id: number }>(
      'SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE',
      [eventId]
    );

    const existing = eventResult.rows[0];
    if (!existing) {
      throw new AppError(404, 'Event not found');
    }

    if (existing.organizer_id !== userId) {
      throw new AppError(403, 'You can only delete your own events');
    }

    const bookingsResult = await client.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );

    if ((bookingsResult.rows[0]?.count ?? 0) > 0) {
      throw new AppError(400, 'Cannot delete event with confirmed bookings');
    }

    await client.query('DELETE FROM events WHERE id = $1', [eventId]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};
