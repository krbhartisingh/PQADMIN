import jwt from 'jsonwebtoken';
import { connectDB } from './mongodb.js';
import { User } from '../models/index.js';

const JWT_SECRET = process.env.JWT_SECRET;

// JWT_SECRET will be validated at runtime in methods

export class APIAuthMiddleware {
  /**
   * Verify JWT token and return user data
   */
  static async verifyToken(token) {
    if (!JWT_SECRET) {
      throw new Error('Authentication service unavailable');
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      return decoded;
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  /**
   * Extract token from request headers
   */
  static extractToken(request) {
    const authHeader = request.headers.get('authorization');
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    
    // Also check cookies as fallback
    const cookies = request.headers.get('cookie');
    if (cookies) {
      const tokenMatch = cookies.match(/token=([^;]+)/);
      if (tokenMatch) {
        return tokenMatch[1];
      }
    }
    
    return null;
  }

  /**
   * Authenticate user and return user data
   */
  static async authenticateUser(request) {
    const token = this.extractToken(request);
    
    if (!token) {
      throw new Error('No authentication token provided');
    }

    // Verify token
    const decoded = await this.verifyToken(token);
    
    // Connect to database and get user
    await connectDB();
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user || !user.isActive || user.accountStatus !== 'active') {
      throw new Error('User not found or inactive');
    }

    return user;
  }

  /**
   * Require authentication middleware
   */
  static requireAuth(handler) {
    return async (request, context) => {
      try {
        const user = await this.authenticateUser(request);
        // Add user to request context
        request.user = user;
        return await handler(request, context);
      } catch (error) {
        return new Response(
          JSON.stringify({
            success: false,
            message: error.message || 'Authentication required'
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }
    };
  }

  /**
   * Require admin role middleware
   */
  static requireAdmin(handler) {
    return this.requireAuth(async (request, context) => {
      const user = request.user;
      
      if (user.role !== 'admin') {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Admin access required'
          }),
          {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }

      return await handler(request, context);
    });
  }

  /**
   * Require specific admin permissions
   */
  static requirePermissions(requiredPermissions) {
    return (handler) => {
      return this.requireAdmin(async (request, context) => {
        const user = request.user;
        
        // Super admins have all permissions
        if (user.adminLevel === 'super') {
          return await handler(request, context);
        }
        
        // Check if user has required permissions
        const userPermissions = user.permissions || [];
        const hasPermission = requiredPermissions.every(permission =>
          userPermissions.includes(permission)
        );
        
        if (!hasPermission) {
          return new Response(
            JSON.stringify({
              success: false,
              message: `Required permissions: ${requiredPermissions.join(', ')}`
            }),
            {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            }
          );
        }

        return await handler(request, context);
      });
    };
  }

  /**
   * Optional authentication - adds user to request if authenticated
   */
  static optionalAuth(handler) {
    return async (request, context) => {
      try {
        const user = await this.authenticateUser(request);
        request.user = user;
      } catch (error) {
        // Continue without user if authentication fails
        request.user = null;
      }
      
      return await handler(request, context);
    };
  }
} 