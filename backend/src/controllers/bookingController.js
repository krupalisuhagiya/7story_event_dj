import * as bookingService from '../services/bookingService.js';

export const listBookings = async (req, res, next) => {
  try {
    const { startDate, endDate, status, search } = req.query;
    const bookings = await bookingService.getBookings({ startDate, endDate, status, search });
    res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    next(error);
  }
};

export const checkConflicts = async (req, res, next) => {
  try {
    const { date, excludeId } = req.query;
    if (!date) {
      return res.status(400).json({ success: false, message: 'Date parameter is required' });
    }
    const result = await bookingService.checkDateConflicts(date, excludeId);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const createBooking = async (req, res, next) => {
  try {
    const { client_name, client_phone, event_title, event_type, event_date } = req.body;
    if (!client_name || !client_phone || !event_title || !event_date) {
      return res.status(400).json({
        success: false,
        message: 'Client name, phone, event title, and event date are required.',
      });
    }

    const booking = await bookingService.createBooking(req.body);
    res.status(201).json({ success: true, message: 'Booking created successfully', data: booking });
  } catch (error) {
    next(error);
  }
};

export const updateBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const booking = await bookingService.updateBooking(id, req.body);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    res.status(200).json({ success: true, message: 'Booking updated successfully', data: booking });
  } catch (error) {
    next(error);
  }
};

export const deleteBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await bookingService.deleteBooking(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    res.status(200).json({ success: true, message: 'Booking deleted successfully' });
  } catch (error) {
    next(error);
  }
};
