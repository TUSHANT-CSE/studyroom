import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokens.js';

export function protect(req, res, next) {
  try {
    const authorization = req.headers.authorization || '';
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) throw new ApiError(401, 'Authentication required');
    const payload = verifyAccessToken(match[1]);
    if (!payload.sub) throw new ApiError(401, 'Invalid authentication token');
    req.auth = { userId: payload.sub, role: payload.role };
    next();
  } catch (error) {
    next(error);
  }
}

export async function loadUser(req, res, next) {
  try {
    const user = await User.findById(req.auth.userId);
    if (!user) throw new ApiError(401, 'User no longer exists');
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
