import { ZodError } from 'zod';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { isDatabaseReady } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res, next) {
  next(new ApiError(404, 'Route not found'));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || 'Internal server error';
  let details;

  if (error instanceof ZodError) {
    statusCode = 400;
    message = error.issues[0]?.message || 'Invalid request';
    details = error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = Object.values(error.errors)[0]?.message || 'Validation failed';
  } else if (error.code === 11000) {
    statusCode = 409;
    const field = Object.keys(error.keyPattern || error.keyValue || {})[0];
    if (field === 'projectId') message = 'Project ID is already registered';
    else if (field === 'code') message = 'Room code already exists';
    else if (field === 'clientId') message = 'Message already exists';
    else message = 'A record with these details already exists';
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${error.path}`;
  } else if (error instanceof jwt.TokenExpiredError) {
    statusCode = 401;
    message = 'Token has expired';
  } else if (error instanceof jwt.JsonWebTokenError) {
    statusCode = 401;
    message = 'Invalid authentication token';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON request body';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  } else if (
    error.name === 'MongoNotConnectedError' ||
    error.name === 'MongoServerSelectionError' ||
    (statusCode === 500 && !isDatabaseReady())
  ) {
    statusCode = 503;
    message = 'Database is not ready';
  } else if (!(error instanceof ApiError) && statusCode === 500) {
    message = 'Internal server error';
  }

  if (statusCode >= 500) {
    console.error('Request failed:', error.name || 'Error', error.message || message);
  }

  const payload = { success: false, message };
  if (details && !envProduction()) payload.details = details;
  res.status(statusCode).json(payload);
}

function envProduction() {
  return process.env.NODE_ENV === 'production';
}
