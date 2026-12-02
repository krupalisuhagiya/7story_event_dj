import * as enquiryService from '../services/enquiryService.js';

export const submitEnquiry = async (req, res, next) => {
  try {
    const enquiry = await enquiryService.createEnquiry(req.body);
    return res.status(201).json({
      success: true,
      message: 'Enquiry submitted successfully! We will get back to you soon.',
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};

export const listEnquiries = async (req, res, next) => {
  try {
    const { limit, offset, status } = req.query;
    const result = await enquiryService.getAllEnquiries({ limit, offset, status });
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getEnquiry = async (req, res, next) => {
  try {
    const { id } = req.params;
    const enquiry = await enquiryService.getEnquiryById(id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found',
      });
    }
    return res.status(200).json({
      success: true,
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};
