'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Alert, AlertDescription } from '../../../components/ui/alert';
import { Progress } from '../../../components/ui/progress';
import { CheckCircle, Loader2, Shield, Crown, ArrowRight, User, Phone, Key } from 'lucide-react';

export default function AdminSetupPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [canResend, setCanResend] = useState(true);
  
  const [adminData, setAdminData] = useState({
    name: '',
    phone: '',
    otp: ''
  });

  const router = useRouter();

  // Check if admin setup is required
  useEffect(() => {
    checkSetupStatus();
  }, []);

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

  const checkSetupStatus = async () => {
    try {
      const response = await fetch('/api/auth/admin/setup-status');
      const data = await response.json();
      
      if (data.setupRequired) {
        setSetupRequired(true);
      } else {
        // Admin already exists, redirect to home page
        router.push('/login');
      }
    } catch (error) {
      setError('Failed to check setup status');
    } finally {
      setCheckingSetup(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setAdminData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePhoneChange = (e) => {
    let value = e.target.value;
    // Remove any non-numeric characters except +
    value = value.replace(/[^\d+]/g, '');
    
    // Auto-format Indian number
    if (value && !value.startsWith('+91') && !value.startsWith('+')) {
      value = '+91 ' + value;
    }
    
    setAdminData(prev => ({
      ...prev,
      phone: value
    }));
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: adminData.phone,
          type: 'setup',
          userData: {
            name: adminData.name
          }
        }),
      });

      const data = await response.json();

      if (data.success) {
        setOtpSent(true);
        setStep(2);
        setSuccess('OTP sent successfully to your WhatsApp');
        // Start 60-second timer for resend (frontend only control)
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

  const handleResendOTP = async () => {
    if (!canResend) return;
    
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: adminData.phone,
          type: 'setup',
          userData: {
            name: adminData.name
          }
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
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSetupAdmin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/admin/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(adminData),
      });

      const data = await response.json();

      if (data.success) {
        setStep(3);
        setSuccess('Admin account created successfully!');
        
        // Redirect to login after a delay
        setTimeout(() => {
          router.push('/login');
        }, 3000);
      } else {
        setError(data.message || 'Failed to create admin account');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Show loading while checking setup status
  if (checkingSetup) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-100 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Checking setup status...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center items-center space-x-2 mb-4">
            <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center">
              <Crown className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">PadhAQ Admin</h1>
          </div>
          <h2 className="text-xl font-semibold text-gray-800">Admin Setup</h2>
          <p className="text-gray-600 mt-1">Create the first administrator account</p>
        </div>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-gray-600">
            <span>Step {step} of 3</span>
            <span>{Math.round((step / 3) * 100)}% Complete</span>
          </div>
          <Progress value={(step / 3) * 100} className="h-2" />
        </div>

        {/* Setup Card */}
        <Card className="shadow-lg border-0">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-center text-lg">
              {step === 1 && 'Admin Information'}
              {step === 2 && 'Verify OTP'}
              {step === 3 && 'Setup Complete'}
            </CardTitle>
            <CardDescription className="text-center">
              {step === 1 && 'Enter your details to create admin account'}
              {step === 2 && 'Enter the 4-digit code sent to your WhatsApp'}
              {step === 3 && 'Your admin account has been created successfully'}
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

            {/* Step 1: Admin Information */}
            {step === 1 && (
              <form onSubmit={handleSendOTP} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={adminData.name}
                    onChange={handleChange}
                    disabled={loading}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      placeholder="+91 9876543210"
                      value={adminData.phone}
                      onChange={handlePhoneChange}
                      className="pl-10"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={loading || !adminData.name || !adminData.phone}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending OTP...
                    </>
                  ) : (
                    <>
                      Send OTP
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            )}

            {/* Step 2: OTP Verification */}
            {step === 2 && (
              <>
                <form onSubmit={handleSetupAdmin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="otp">Verification Code</Label>
                    <Input
                      id="otp"
                      name="otp"
                      type="text"
                      placeholder="Enter 4-digit OTP"
                      value={adminData.otp}
                      onChange={(e) => setAdminData(prev => ({
                        ...prev,
                        otp: e.target.value.replace(/\D/g, '').slice(0, 4)
                      }))}
                      disabled={loading}
                      maxLength={4}
                      required
                      className="text-center text-lg tracking-widest"
                    />
                  </div>

                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="flex items-start space-x-2">
                      <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium">Creating Admin Account</p>
                        <p>Name: {adminData.name}</p>
                        <p>Phone: {adminData.phone}</p>
                      </div>
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={loading || adminData.otp.length !== 4}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating Admin...
                      </>
                    ) : (
                      <>
                        Create Admin Account
                        <Crown className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </form>

                {/* Resend OTP */}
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
              </>
            )}

            {/* Step 3: Success */}
            {step === 3 && (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Setup Complete!</h3>
                  <p className="text-gray-600 mt-1">
                    Your admin account has been created successfully.
                  </p>
                </div>

                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 text-green-800">
                    <Crown className="h-5 w-5" />
                    <div className="text-left">
                      <p className="font-medium">Admin Account Created</p>
                      <p className="text-sm">Name: {adminData.name}</p>
                      <p className="text-sm">Phone: {adminData.phone}</p>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-gray-600">
                  Redirecting to login page in a few seconds...
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info */}
        <div className="text-center text-sm text-gray-600">
          <p>
            This setup only runs once to create the first administrator account.
          </p>
        </div>
      </div>
    </div>
  );
} 