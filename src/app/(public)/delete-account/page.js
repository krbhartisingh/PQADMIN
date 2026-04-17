'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Alert, AlertDescription } from '../../../components/ui/alert';
import { Loader2, Phone, Trash2, AlertTriangle, ArrowLeft, Shield } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../../../components/ui/alert-dialog';
import Link from 'next/link';

export default function DeleteAccountPage() {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [canResend, setCanResend] = useState(true);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const router = useRouter();

  // Timer countdown effect
  useEffect(() => {
    let interval;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Use delete account specific OTP endpoint
      const response = await fetch('/api/user/delete-account/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: phone
        }),
      });

      const data = await response.json();

      if (data.success) {
        setOtpSent(true);
        setSuccess('OTP sent successfully to your WhatsApp for account deletion verification');
        setResendTimer(60);
        setCanResend(false);
      } else {
        setError(data.message || 'Failed to send OTP');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/user/delete-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: phone,
          otp: otp
        }),
      });

      const data = await response.json();

      if (data.success) {
        setShowSuccessDialog(true);
      } else {
        setError(data.message || 'Failed to delete account');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneChange = (e) => {
    let value = e.target.value;
    value = value.replace(/[^\d+]/g, '');
    
    if (value && !value.startsWith('+91') && !value.startsWith('+')) {
      value = '+91 ' + value;
    }
    
    setPhone(value);
  };

  const handleResendOTP = async () => {
    if (!canResend) return;
    
    setLoading(true);
    setError('');
    setOtp('');

    try {
      const response = await fetch('/api/user/delete-account/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: phone
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('OTP resent successfully to your WhatsApp');
        setResendTimer(60);
        setCanResend(false);
      } else {
        setError(data.message || 'Failed to resend OTP');
      }
    } catch (error) {
      setError(error.message || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center items-center space-x-2 mb-4">
            <div className="w-12 h-12 bg-red-600 rounded-lg flex items-center justify-center">
              <Trash2 className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">PadhAQ</h1>
          </div>
          <h2 className="text-xl font-semibold text-gray-800">Delete Account</h2>
          <p className="text-gray-600 mt-1">Permanently delete your account and data</p>
        </div>

        {/* Warning Card */}
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900 mb-1">Warning: This action cannot be undone</p>
                <ul className="text-xs text-red-700 space-y-1">
                  <li>• All your personal data will be permanently deleted</li>
                  <li>• Your quiz history and scores will be removed</li>
                  <li>• Your wallet and credits will be lost</li>
                  <li>• You won't be able to recover this account</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Delete Account Card */}
        <Card className="shadow-lg border-0">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-center text-lg">
              {otpSent ? 'Verify OTP to Delete' : 'Enter Phone Number'}
            </CardTitle>
            <CardDescription className="text-center">
              {otpSent 
                ? 'Enter the 4-digit code sent to your WhatsApp to confirm deletion' 
                : 'We\'ll send you a verification code to confirm account deletion'
              }
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="border-green-200 bg-green-50">
                <AlertDescription className="text-green-800">{success}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={otpSent ? (e) => { e.preventDefault(); setShowConfirmDialog(true); } : handleSendOTP} className="space-y-4">
              {/* Phone Input */}
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91 9876543210"
                    value={phone}
                    onChange={handlePhoneChange}
                    className="pl-10"
                    disabled={loading || otpSent}
                    required
                  />
                </div>
              </div>

              {/* OTP Input */}
              {otpSent && (
                <div className="space-y-2">
                  <Label htmlFor="otp">Verification Code</Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="Enter 4-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    disabled={loading}
                    maxLength={4}
                    required
                    className="text-center text-lg tracking-widest"
                  />
                </div>
              )}

              {/* Submit Button */}
              <Button 
                type="submit" 
                variant={otpSent ? "destructive" : "default"}
                className="w-full" 
                disabled={loading || (!otpSent && !phone) || (otpSent && otp.length !== 4)}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {otpSent ? 'Processing...' : 'Sending OTP...'}
                  </>
                ) : (
                  <>
                    {otpSent ? (
                      <>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Account
                      </>
                    ) : (
                      'Send Verification OTP'
                    )}
                  </>
                )}
              </Button>
            </form>

            {/* Resend OTP */}
            {otpSent && (
              <div className="text-center pt-2">
                <p className="text-sm text-gray-600">
                  Didn't receive the code?{' '}
                  {canResend ? (
                    <button
                      type="button"
                      onClick={handleResendOTP}
                      disabled={loading}
                      className="text-blue-600 hover:text-blue-800 font-medium disabled:opacity-50"
                    >
                      Resend OTP
                    </button>
                  ) : (
                    <span className="text-gray-500">
                      Resend in {resendTimer}s
                    </span>
                  )}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Back to Home */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-800">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back to Home
          </Link>
        </div>

        {/* Confirmation Dialog */}
        <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center space-x-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <span>Confirm Account Deletion</span>
              </AlertDialogTitle>
              <AlertDialogDescription>
                Are you absolutely sure you want to delete your account? This action cannot be undone and will:
                <ul className="mt-2 space-y-1 text-sm">
                  <li>• Permanently delete all your data</li>
                  <li>• Remove your quiz history and scores</li>
                  <li>• Delete your wallet and credits</li>
                  <li>• Make account recovery impossible</li>
                </ul>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleDeleteAccount}
                className="bg-red-600 hover:bg-red-700"
              >
                Yes, Delete My Account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Success Dialog */}
        <AlertDialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
          <AlertDialogContent className="sm:max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center space-x-2 text-center justify-center">
                <Shield className="h-6 w-6 text-green-600" />
                <span>Account Deleted Successfully</span>
              </AlertDialogTitle>
              <AlertDialogDescription className="text-center">
                Your account and all associated data have been permanently deleted from our system.
                <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="text-sm text-green-800 space-y-1">
                    <div>✓ Personal information removed</div>
                    <div>✓ Quiz history deleted</div>
                    <div>✓ Wallet and credits removed</div>
                    <div>✓ All data permanently erased</div>
                  </div>
                </div>
                <p className="mt-4 text-sm text-gray-600">
                  Thank you for using PadhAQ. If you ever want to return, you can create a new account anytime.
                </p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex justify-center">
              <AlertDialogAction 
                onClick={() => router.push('/')}
                className="bg-green-600 hover:bg-green-700 px-8"
              >
                Go to Home
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
