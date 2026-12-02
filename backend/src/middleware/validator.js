export const validateEnquiry = (req, res, next) => {
  const { name, email, phone, subject, message } = req.body || {};
  const errors = [];

  // Name validation
  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push({ field: 'name', message: 'Name is required' });
  } else if (name.trim().length > 100) {
    errors.push({ field: 'name', message: 'Name must be 100 characters or fewer' });
  }

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== 'string' || !email.trim()) {
    errors.push({ field: 'email', message: 'Email is required' });
  } else if (!emailRegex.test(email.trim()) || email.trim().length > 255) {
    errors.push({ field: 'email', message: 'Please provide a valid email address' });
  }

  // Phone validation (optional, but if provided must be digits)
  if (phone) {
    const cleanedPhone = String(phone).trim();
    if (!/^\d{10}$/.test(cleanedPhone)) {
      errors.push({ field: 'phone', message: 'Phone must be a valid 10-digit number' });
    }
  }

  // Subject/Event Type validation
  if (subject && typeof subject === 'string' && subject.trim().length > 100) {
    errors.push({ field: 'subject', message: 'Subject must be 100 characters or fewer' });
  }

  // Message validation
  if (!message || typeof message !== 'string' || !message.trim()) {
    errors.push({ field: 'message', message: 'Message is required' });
  } else if (message.trim().length > 3000) {
    errors.push({ field: 'message', message: 'Message must be 3000 characters or fewer' });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  // Attach sanitized fields to req.body
  req.body = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone ? String(phone).trim() : null,
    subject: subject ? subject.trim() : null,
    message: message.trim(),
  };

  next();
};
