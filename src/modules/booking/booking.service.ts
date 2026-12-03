import { pool } from '../../config/db.js';
import { AppError } from '../../utils/appError.js';
import type { CreateBookingInput } from './booking.validation.js';

interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
  updated_at: Date;
}

interface BookingWithEventRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

export const createBooking = async (
  attendeeId: number,
  data: CreateBookingInput
) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query<{
      id: number;
      organizer_id: number;
      date: Date;
      available_seats: number;
      price: string;
    }>(
      `SELECT id, organizer_id, date, available_seats, price
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [data.event_id]
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.organizer_id === attendeeId) {
      throw new AppError(403, 'Organizers cannot book tickets for their own events');
    }

    if (new Date(event.date) <= new Date()) {
      throw new AppError(400, 'Cannot book tickets for an event that has already passed');
    }

    if (event.available_seats < data.tickets_booked) {
      throw new AppError(400, 'Insufficient available seats for this event');
    }

    const totalPrice = (Number(event.price) * data.tickets_booked).toFixed(2);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [data.tickets_booked, event.id]
    );

    const bookingResult = await client.query<BookingRow>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [event.id, attendeeId, data.tickets_booked, totalPrice]
    );

    await client.query('COMMIT');
    return bookingResult.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const getUserBookings = async (userId: number) => {
  const result = await pool.query<BookingWithEventRow>(
    `SELECT
       b.id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       e.id AS event_id,
       e.title AS event_title,
       e.date AS event_date,
       e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

export const cancelBooking = async (bookingId: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bookingResult = await client.query<BookingRow>(
      `SELECT id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId]
    );

    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    if (booking.attendee_id !== userId) {
      throw new AppError(403, 'You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new AppError(409, 'Booking is already cancelled');
    }

    const eventResult = await client.query<{ date: Date }>(
      'SELECT date FROM events WHERE id = $1 FOR UPDATE',
      [booking.event_id]
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (new Date(event.date) <= new Date()) {
      throw new AppError(400, 'Cannot cancel booking for an event that has already passed');
    }

    const updatedBooking = await client.query<BookingRow>(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [booking.id]
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );

    await client.query('COMMIT');
    return updatedBooking.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};
