import * as quotationService from '../services/quotationService.js';

export const listQuotations = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const items = await quotationService.getQuotations({ status, search });
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    next(error);
  }
};

export const getNextNumber = async (req, res, next) => {
  try {
    const nextNumber = await quotationService.generateQuotationNumber();
    res.status(200).json({ success: true, quotation_number: nextNumber });
  } catch (error) {
    next(error);
  }
};

export const getQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const quotation = await quotationService.getQuotationById(id);
    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }
    res.status(200).json({ success: true, data: quotation });
  } catch (error) {
    next(error);
  }
};

export const createQuotation = async (req, res, next) => {
  try {
    const { client_name } = req.body;
    if (!client_name || !client_name.trim()) {
      return res.status(400).json({ success: false, message: 'Client name is required' });
    }
    const quotation = await quotationService.createQuotation(req.body);
    res.status(201).json({ success: true, message: 'Quotation created successfully', data: quotation });
  } catch (error) {
    next(error);
  }
};

export const updateQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const quotation = await quotationService.updateQuotation(id, req.body);
    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }
    res.status(200).json({ success: true, message: 'Quotation updated successfully', data: quotation });
  } catch (error) {
    next(error);
  }
};

export const deleteQuotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await quotationService.deleteQuotation(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }
    res.status(200).json({ success: true, message: 'Quotation deleted successfully' });
  } catch (error) {
    next(error);
  }
};
