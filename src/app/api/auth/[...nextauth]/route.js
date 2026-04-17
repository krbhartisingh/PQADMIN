import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { connectDB } from '../../../../lib/mongodb.js'
import { User } from '../../../../models/index.js'
import { OTPService } from '../../../../lib/auth-server.js'

// Environment variables will be validated at runtime

export const authOptions = {
  providers: [
    CredentialsProvider({
      id: "phone-otp",
      name: "Phone OTP",
      credentials: {
        phone: { label: "Phone", type: "tel" },
        otp: { label: "OTP", type: "text" }
      },
      async authorize(credentials) {
        try {
          // Check if required environment variables are set
          if (!process.env.JWT_SECRET || !process.env.NEXTAUTH_SECRET) {
            return null;
          }

          const { phone, otp } = credentials;

          if (!phone || !otp) {
            throw new Error('Phone number and OTP are required');
          }

          await connectDB();

          // Verify OTP
          try {
            await OTPService.verifyOTP(phone, otp, 'login');
          } catch (error) {
            throw new Error(error.message);
          }

          // Check if user exists, is verified, and is admin
          const user = await User.findOne({ 
            phone: phone, 
            isActive: true,
            accountStatus: 'active',
            phoneVerified: true,
            role: 'admin' // Only allow admin users for admin login
          });
          
          if (!user) {
            throw new Error('Admin user not found or not verified. Please contact system administrator.');
          }

          // Update last login
          await User.findByIdAndUpdate(user._id, {
            'stats.lastActive': new Date(),
            lastLogin: new Date()
          });

          // Return user object for NextAuth
          return {
            id: user._id.toString(),
            name: user.name,
            phone: user.phone,
            role: user.role || 'user',
            adminLevel: user.adminLevel,
            permissions: user.permissions || [],
            walletId: user.walletId,
            referralCode: user.referralCode
          };

        } catch (error) {
          // Return null instead of throwing to prevent HTML error pages
          return null;
        }
      }
    })
  ],
  
  pages: {
    signIn: '/login',
    error: '/login'
  },
  
  events: {
    async signIn({ user, account, profile, isNewUser }) {
      // Log successful sign-ins
    },
    async signOut({ session, token }) {
      // Log sign-outs
    }
  },
  
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  
  callbacks: {
    async jwt({ token, user }) {
      // Persist user data to token
      console.log('JWT callback - user:', user);
      if (user) {
        console.log('JWT callback - user:', user);
        token.id = user.id;
        token.role = user.role;
        token.phone = user.phone;
        token.adminLevel = user.adminLevel;
        token.permissions = user.permissions;
        token.walletId = user.walletId;
        token.referralCode = user.referralCode;
      }
      console.log('JWT callback - token:', token);
      return token;
    },
    
    async session({ session, token }) {
      // Send properties to the client
      console.log('Session callback - token:', token);
      console.log('Session callback - session before:', session);
      
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.phone = token.phone;
      session.user.adminLevel = token.adminLevel;
      session.user.permissions = token.permissions;
      session.user.walletId = token.walletId;
      session.user.referralCode = token.referralCode;
      
      console.log('Session callback - session after:', session);
      return session;
    },

    async redirect({ url, baseUrl }) {
      // Redirect to admin after login
      if (url === `${baseUrl}/login`) {
        return `${baseUrl}/admin`;
      }
      return url.startsWith(baseUrl) ? url : baseUrl + '/admin';
    }
  },
  
  secret: process.env.NEXTAUTH_SECRET,
  
  debug: process.env.NODE_ENV === 'development'
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST } 