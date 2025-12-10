import { Request, Response, NextFunction } from 'express';

// Simple XSS sanitization without external dependency
const sanitizeXSS = (value: string): string => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '');
};

// Simple email validation
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Simple UUID validation
const isValidUUID = (uuid: string): boolean => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

// Validation error collector
interface ValidationError {
  field: string;
  message: string;
}

// Middleware to validate auth inputs
export const validateAuth = (req: Request, res: Response, next: NextFunction) => {
  const errors: ValidationError[] = [];
  const { email, password, name } = req.body;

  if (email !== undefined) {
    if (!email || typeof email !== 'string') {
      errors.push({ field: 'email', message: 'Email is required' });
    } else if (!isValidEmail(email)) {
      errors.push({ field: 'email', message: 'Please provide a valid email address' });
    }
  }

  if (password !== undefined) {
    if (!password || typeof password !== 'string') {
      errors.push({ field: 'password', message: 'Password is required' });
    } else if (password.length < 6) {
      errors.push({ field: 'password', message: 'Password must be at least 6 characters' });
    }
  }

  if (name !== undefined && name) {
    if (typeof name !== 'string' || name.length < 2 || name.length > 100) {
      errors.push({ field: 'name', message: 'Name must be between 2 and 100 characters' });
    } else {
      req.body.name = sanitizeXSS(name.trim());
    }
  }

  if (errors.length > 0) {
    res.status(400).json({ error: 'Validation failed', details: errors });
    return;
  }

  next();
};

// Middleware to validate event inputs
export const validateEvent = (req: Request, res: Response, next: NextFunction) => {
  const errors: ValidationError[] = [];
  const { title, description, date, category, location_type, price, capacity } = req.body;

  if (title !== undefined) {
    if (!title || typeof title !== 'string') {
      errors.push({ field: 'title', message: 'Title is required' });
    } else if (title.length < 5 || title.length > 200) {
      errors.push({ field: 'title', message: 'Title must be between 5 and 200 characters' });
    } else {
      req.body.title = sanitizeXSS(title.trim());
    }
  }

  if (description !== undefined) {
    if (!description || typeof description !== 'string') {
      errors.push({ field: 'description', message: 'Description is required' });
    } else if (description.length < 20 || description.length > 10000) {
      errors.push({ field: 'description', message: 'Description must be between 20 and 10000 characters' });
    } else {
      req.body.description = sanitizeXSS(description.trim());
    }
  }

  if (date !== undefined) {
    const eventDate = new Date(date);
    if (isNaN(eventDate.getTime())) {
      errors.push({ field: 'date', message: 'Invalid date format' });
    }
  }

  if (category !== undefined && !['tech', 'social', 'music', 'arts', 'sports', 'business', 'other'].includes(category)) {
    errors.push({ field: 'category', message: 'Invalid category' });
  }

  if (location_type !== undefined && !['physical', 'virtual', 'hybrid'].includes(location_type)) {
    errors.push({ field: 'location_type', message: 'Location type must be physical, virtual, or hybrid' });
  }

  if (price !== undefined) {
    const priceNum = Number(price);
    if (isNaN(priceNum) || priceNum < 0 || priceNum > 1000000) {
      errors.push({ field: 'price', message: 'Price must be between 0 and 1,000,000' });
    }
  }

  if (capacity !== undefined) {
    const capacityNum = Number(capacity);
    if (isNaN(capacityNum) || capacityNum < 1 || capacityNum > 100000) {
      errors.push({ field: 'capacity', message: 'Capacity must be between 1 and 100,000' });
    }
  }

  if (errors.length > 0) {
    res.status(400).json({ error: 'Validation failed', details: errors });
    return;
  }

  next();
};

// Middleware to validate booking inputs
export const validateBooking = (req: Request, res: Response, next: NextFunction) => {
  const errors: ValidationError[] = [];
  const { event_id, ticket_id, quantity } = req.body;

  if (event_id !== undefined && !isValidUUID(event_id)) {
    errors.push({ field: 'event_id', message: 'Invalid event ID' });
  }

  if (ticket_id !== undefined && !isValidUUID(ticket_id)) {
    errors.push({ field: 'ticket_id', message: 'Invalid ticket ID' });
  }

  if (quantity !== undefined) {
    const quantityNum = Number(quantity);
    if (isNaN(quantityNum) || quantityNum < 1 || quantityNum > 10) {
      errors.push({ field: 'quantity', message: 'Quantity must be between 1 and 10' });
    }
  }

  if (errors.length > 0) {
    res.status(400).json({ error: 'Validation failed', details: errors });
    return;
  }

  next();
};

// Middleware to validate review inputs
export const validateReview = (req: Request, res: Response, next: NextFunction) => {
  const errors: ValidationError[] = [];
  const { event_id, rating, title, content } = req.body;

  if (event_id !== undefined && !isValidUUID(event_id)) {
    errors.push({ field: 'event_id', message: 'Invalid event ID' });
  }

  if (rating !== undefined) {
    const ratingNum = Number(rating);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      errors.push({ field: 'rating', message: 'Rating must be between 1 and 5' });
    }
  }

  if (title !== undefined && title) {
    if (typeof title !== 'string' || title.length < 3 || title.length > 100) {
      errors.push({ field: 'title', message: 'Title must be between 3 and 100 characters' });
    } else {
      req.body.title = sanitizeXSS(title.trim());
    }
  }

  if (content !== undefined && content) {
    if (typeof content !== 'string' || content.length < 10 || content.length > 2000) {
      errors.push({ field: 'content', message: 'Content must be between 10 and 2000 characters' });
    } else {
      req.body.content = sanitizeXSS(content.trim());
    }
  }

  if (errors.length > 0) {
    res.status(400).json({ error: 'Validation failed', details: errors });
    return;
  }

  next();
};

// Validate UUID parameter
export const validateUUIDParam = (paramName: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const value = req.params[paramName];
    if (!value || !isValidUUID(value)) {
      res.status(400).json({ error: `Invalid ${paramName}` });
      return;
    }
    next();
  };
};

// Validate pagination params
export const validatePagination = (req: Request, res: Response, next: NextFunction) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;

  if (page < 1) {
    res.status(400).json({ error: 'Page must be a positive integer' });
    return;
  }

  if (limit < 1 || limit > 100) {
    res.status(400).json({ error: 'Limit must be between 1 and 100' });
    return;
  }

  next();
};

// Sanitize object recursively
export const sanitizeObject = (obj: any): any => {
  if (typeof obj === 'string') {
    return sanitizeXSS(obj);
  }
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  if (obj && typeof obj === 'object') {
    const sanitized: any = {};
    for (const key of Object.keys(obj)) {
      sanitized[key] = sanitizeObject(obj[key]);
    }
    return sanitized;
  }
  return obj;
};

// Middleware to sanitize all request body
export const sanitizeBody = (req: Request, res: Response, next: NextFunction) => {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  next();
};
