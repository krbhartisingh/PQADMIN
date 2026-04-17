import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Brain, 
  Trophy, 
  Users, 
  Smartphone, 
  Zap, 
  CheckCircle, 
  ArrowRight, 
  Play, 
  Target, 
  Clock, 
  TrendingUp,
  BookOpen,
  Lightbulb,
  Globe,
  Shield,
  Heart,
  MessageCircle,
  LogIn,
  UserPlus,
  Scan,
  BarChart3,
  Download,
  Star,
  QrCode,
  Camera,
  FileText,
  PieChart,
  Gauge,
  Award,
  Apple,
  Bot,
  Bell
} from 'lucide-react';

// Mobile App Preview Component
function MobileAppPreview({ screens, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <div className="relative mx-auto w-80 h-[640px]">
        {/* Phone Frame */}
        <div className="absolute inset-0 bg-gray-900 rounded-[3rem] p-3 shadow-2xl">
          <div className="w-full h-full bg-white rounded-[2.5rem] overflow-hidden relative">
            {/* Status Bar */}
            <div className="absolute top-0 left-0 right-0 h-8 bg-black rounded-t-[2.5rem] flex items-center justify-between px-6 text-white text-xs">
              <span>9:41</span>
              <div className="flex space-x-1">
                <div className="w-4 h-2 bg-white rounded-sm"></div>
                <div className="w-1 h-2 bg-white rounded-sm"></div>
                <div className="w-6 h-2 bg-white rounded-sm"></div>
              </div>
            </div>
            
            {/* Screen Content */}
            <div className="pt-8 h-full">
              {screens}
            </div>
          </div>
        </div>
        
        {/* Floating Elements */}
        <div className="absolute -top-4 -right-4 w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center animate-pulse">
          <Smartphone className="h-6 w-6 text-white" />
        </div>
        <div className="absolute -bottom-4 -left-4 w-10 h-10 bg-green-500 rounded-full flex items-center justify-center animate-bounce">
          <Star className="h-5 w-5 text-white" />
        </div>
      </div>
    </div>
  );
}

// Login & Register Section
export function LoginRegisterSection() {
  return (
    <section className="py-20 bg-gradient-to-br from-purple-50 to-pink-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left - App Preview */}
          <div className="order-2 lg:order-1">
            <MobileAppPreview
              screens={
                <div className="p-6 space-y-6">
                  {/* App Header */}
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                      <Brain className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900">PadhAQ</h3>
                    <p className="text-gray-600">Welcome Back!</p>
                  </div>
                  
                  {/* Login Form */}
                  <div className="space-y-4">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-center space-x-2">
                        <Smartphone className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600">+91 98765 43210</span>
                      </div>
                    </div>
                    
                    <div className="bg-blue-50 rounded-lg p-3 border-2 border-blue-200">
                      <div className="flex items-center justify-center space-x-2">
                        <div className="flex space-x-2">
                          {[1,2,3,4].map(i => (
                            <div key={i} className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                              <span className="text-white font-bold">*</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg p-3">
                      <div className="text-center text-white font-medium">
                        <LogIn className="inline mr-2 h-4 w-4" />
                        Login with OTP
                      </div>
                    </div>
                  </div>
                  
                  {/* Features Preview */}
                  <div className="grid grid-cols-2 gap-3 pt-4">
                    <div className="bg-green-50 rounded-lg p-3 text-center">
                      <Trophy className="h-6 w-6 text-green-600 mx-auto mb-1" />
                      <span className="text-xs text-green-800">Compete</span>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-3 text-center">
                      <Brain className="h-6 w-6 text-blue-600 mx-auto mb-1" />
                      <span className="text-xs text-blue-800">Learn</span>
                    </div>
                  </div>
                </div>
              }
            />
          </div>
          
          {/* Right - Content */}
          <div className="order-1 lg:order-2 space-y-8">
            <div>
              <Badge className="bg-purple-100 text-purple-700 border-purple-200 mb-4">
                📱 Mobile Experience
              </Badge>
              <h2 className="text-4xl font-bold text-gray-900 mb-4">
                Seamless Login & Registration
              </h2>
              <p className="text-xl text-gray-600 leading-relaxed mb-6">
                Get started in seconds with our secure phone-based authentication. 
                No complex passwords, just quick OTP verification via WhatsApp.
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <LogIn className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-1">Quick Login</h4>
                  <p className="text-sm text-gray-600">OTP-based secure authentication in under 30 seconds</p>
                </div>
              </div>
              
              <div className="flex space-x-4">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <UserPlus className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-1">Easy Registration</h4>
                  <p className="text-sm text-gray-600">Create account with just name and phone number</p>
                </div>
              </div>
              
              <div className="flex space-x-4">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Shield className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-1">Secure & Private</h4>
                  <p className="text-sm text-gray-600">End-to-end encrypted data with privacy protection</p>
                </div>
              </div>
              
              <div className="flex space-x-4">
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <MessageCircle className="h-6 w-6 text-orange-600" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-1">WhatsApp OTP</h4>
                  <p className="text-sm text-gray-600">Instant verification codes delivered via WhatsApp</p>
                </div>
              </div>
            </div>
            
            <div className="flex space-x-4">
              <Button size="lg" className="bg-gradient-to-r from-blue-500 to-purple-500">
                <Download className="mr-2 h-5 w-5" />
                Download App
              </Button>
              <Button variant="outline" size="lg">
                Try Web Version
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Quiz Generation Section
export function QuizGenerationSection() {
  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left - Content */}
          <div className="space-y-8">
            <div>
              <Badge className="bg-green-100 text-green-700 border-green-200 mb-4">
                🤖 AI-Powered
              </Badge>
              <h2 className="text-4xl font-bold text-gray-900 mb-4">
                Scan & Generate Quizzes Instantly
              </h2>
              <p className="text-xl text-gray-600 leading-relaxed mb-6">
                Transform any text, document, or image into interactive quizzes using our 
                advanced AI. Just scan and let our technology create personalized questions.
              </p>
            </div>
            
            <div className="space-y-6">
              <div className="flex space-x-4">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Camera className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-2">Smart Scanning</h4>
                  <p className="text-gray-600">Scan textbooks, notes, or documents with your camera</p>
                  <div className="flex items-center space-x-4 mt-2">
                    <span className="text-sm text-green-600 font-medium">✓ OCR Technology</span>
                    <span className="text-sm text-green-600 font-medium">✓ Multi-language</span>
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Bot className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-2">AI Quiz Generation</h4>
                  <p className="text-gray-600">Automatically generate questions from scanned content</p>
                  <div className="flex items-center space-x-4 mt-2">
                    <span className="text-sm text-blue-600 font-medium">✓ MCQs & True/False</span>
                    <span className="text-sm text-blue-600 font-medium">✓ Difficulty Levels</span>
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-4">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <FileText className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-2">Custom Categories</h4>
                  <p className="text-gray-600">Organize quizzes by subjects and topics automatically</p>
                  <div className="flex items-center space-x-4 mt-2">
                    <span className="text-sm text-purple-600 font-medium">✓ Auto-categorization</span>
                    <span className="text-sm text-purple-600 font-medium">✓ Tags & Labels</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-2xl p-6">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-blue-500 rounded-2xl flex items-center justify-center">
                  <Zap className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900">Generate in Seconds</h4>
                  <p className="text-gray-600">From scan to quiz in under 10 seconds</p>
                  <div className="flex space-x-4 mt-2">
                    <span className="text-sm bg-green-100 text-green-800 px-2 py-1 rounded">Fast Processing</span>
                    <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">High Accuracy</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right - App Preview */}
          <div>
            <MobileAppPreview
              screens={
                <div className="p-6 space-y-4">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900">Generate Quiz</h3>
                    <QrCode className="h-6 w-6 text-gray-400" />
                  </div>
                  
                  {/* Scan Area */}
                  <div className="bg-gray-100 rounded-2xl h-40 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-4 border-2 border-dashed border-blue-400 rounded-xl"></div>
                    <div className="text-center">
                      <Camera className="h-12 w-12 text-blue-500 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">Tap to scan document</p>
                    </div>
                    <div className="absolute top-2 right-2 w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  </div>
                  
                  {/* Scanned Content Preview */}
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="flex items-center space-x-2 mb-2">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-900">Detected: Mathematics</span>
                    </div>
                    <div className="text-xs text-blue-700 leading-relaxed">
                      "The quadratic formula is x = (-b ± √(b²-4ac)) / 2a..."
                    </div>
                  </div>
                  
                  {/* Generation Options */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-700">Questions:</span>
                      <div className="flex space-x-1">
                        {[5,10,15].map(num => (
                          <button key={num} className={`px-2 py-1 rounded text-xs ${num === 10 ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}>
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-700">Difficulty:</span>
                      <div className="flex space-x-1">
                        {['Easy','Medium','Hard'].map(level => (
                          <button key={level} className={`px-2 py-1 rounded text-xs ${level === 'Medium' ? 'bg-purple-500 text-white' : 'bg-gray-200 text-gray-700'}`}>
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  {/* Generate Button */}
                  <button className="w-full bg-gradient-to-r from-green-500 to-blue-500 text-white rounded-lg p-3 font-medium">
                    <Bot className="inline mr-2 h-4 w-4" />
                    Generate Quiz
                  </button>
                  
                  {/* Progress */}
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-1">
                      <div className="bg-green-500 h-1 rounded-full w-3/4 animate-pulse"></div>
                    </div>
                    <span className="text-xs text-gray-600">75%</span>
                  </div>
                </div>
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// Performance Analysis Section
export function PerformanceAnalysisSection() {
  return (
    <section className="py-20 bg-gradient-to-br from-indigo-50 to-purple-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left - Performance Features */}
          <div className="space-y-8">
            <div>
              <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200 mb-4">
                📊 Analytics
              </Badge>
              <h2 className="text-4xl font-bold text-gray-900 mb-4">
                Advanced Performance Analysis
              </h2>
              <p className="text-xl text-gray-600 leading-relaxed mb-6">
                Track your progress with detailed analytics, performance insights, 
                and personalized recommendations to accelerate your learning journey.
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                  <BarChart3 className="h-6 w-6 text-blue-600" />
                </div>
                <h4 className="font-bold text-gray-900 mb-2">Score Tracking</h4>
                <p className="text-sm text-gray-600 mb-3">Monitor your quiz performance over time</p>
                <div className="flex items-center space-x-2">
                  <div className="flex-1 bg-blue-100 rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full w-4/5"></div>
                  </div>
                  <span className="text-sm font-medium text-blue-600">85%</span>
                </div>
              </div>
              
              <div className="bg-white rounded-2xl p-6 shadow-sm">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4">
                  <TrendingUp className="h-6 w-6 text-green-600" />
                </div>
                <h4 className="font-bold text-gray-900 mb-2">Progress Trends</h4>
                <p className="text-sm text-gray-600 mb-3">Visualize your learning improvement</p>
                <div className="flex space-x-1">
                  {[60,65,70,75,80,85,90].map((height, i) => (
                    <div key={i} className="flex-1 bg-green-200 rounded-t" style={{height: `${height/2}px`}}></div>
                  ))}
                </div>
              </div>
              
              <div className="bg-white rounded-2xl p-6 shadow-sm">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4">
                  <Target className="h-6 w-6 text-purple-600" />
                </div>
                <h4 className="font-bold text-gray-900 mb-2">Weak Areas</h4>
                <p className="text-sm text-gray-600 mb-3">Identify topics needing focus</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Algebra</span>
                    <span className="text-red-600">Needs work</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Geometry</span>
                    <span className="text-green-600">Strong</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-2xl p-6 shadow-sm">
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mb-4">
                  <Award className="h-6 w-6 text-orange-600" />
                </div>
                <h4 className="font-bold text-gray-900 mb-2">Achievements</h4>
                <p className="text-sm text-gray-600 mb-3">Earn badges and rewards</p>
                <div className="flex space-x-2">
                  <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
                    <Trophy className="h-3 w-3 text-white" />
                  </div>
                  <div className="w-6 h-6 bg-blue-400 rounded-full flex items-center justify-center">
                    <Star className="h-3 w-3 text-white" />
                  </div>
                  <div className="w-6 h-6 bg-green-400 rounded-full flex items-center justify-center">
                    <Award className="h-3 w-3 text-white" />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl p-6 text-white">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                  <PieChart className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-bold mb-1">Smart Recommendations</h4>
                  <p className="text-indigo-100">AI-powered suggestions for optimal learning</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right - App Preview */}
          <div>
            <MobileAppPreview
              screens={
                <div className="p-6 space-y-4">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900">Performance</h3>
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm font-medium">4.8</span>
                    </div>
                  </div>
                  
                  {/* Overall Score */}
                  <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl p-4 text-white text-center">
                    <div className="text-3xl font-bold mb-1">85%</div>
                    <div className="text-sm opacity-90">Overall Score</div>
                    <div className="flex justify-center mt-2">
                      <TrendingUp className="h-4 w-4 mr-1" />
                      <span className="text-xs">+12% this week</span>
                    </div>
                  </div>
                  
                  {/* Subject Performance */}
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-900">Subject Performance</h4>
                    {[
                      {subject: 'Mathematics', score: 92, color: 'bg-blue-500'},
                      {subject: 'Science', score: 78, color: 'bg-green-500'},
                      {subject: 'English', score: 85, color: 'bg-purple-500'},
                      {subject: 'History', score: 73, color: 'bg-orange-500'}
                    ].map((item, i) => (
                      <div key={i} className="flex items-center space-x-3">
                        <div className={`w-3 h-3 ${item.color} rounded-full`}></div>
                        <span className="flex-1 text-sm text-gray-700">{item.subject}</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-16 bg-gray-200 rounded-full h-1.5">
                            <div className={`${item.color} h-1.5 rounded-full`} style={{width: `${item.score}%`}}></div>
                          </div>
                          <span className="text-sm font-medium w-8">{item.score}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Recent Activity */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-gray-900">Recent Quizzes</h4>
                    <div className="space-y-2">
                      {[
                        {name: 'Algebra Basics', score: 95, time: '2m ago'},
                        {name: 'Cell Biology', score: 82, time: '1h ago'},
                        {name: 'World War II', score: 88, time: '3h ago'}
                      ].map((quiz, i) => (
                        <div key={i} className="flex items-center justify-between bg-gray-50 rounded-lg p-2">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{quiz.name}</div>
                            <div className="text-xs text-gray-500">{quiz.time}</div>
                          </div>
                          <div className={`text-sm font-bold ${quiz.score >= 90 ? 'text-green-600' : quiz.score >= 80 ? 'text-blue-600' : 'text-orange-600'}`}>
                            {quiz.score}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// App Store Download Section
export function AppStoreSection() {
  return (
    <section className="py-20 bg-gradient-to-r from-gray-900 via-blue-900 to-purple-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="mb-12">
          <Badge className="bg-white/10 text-white border-white/20 mb-6">
            📱 Download Now
          </Badge>
          <h2 className="text-4xl font-bold text-white mb-4">
            Get PadhAQ on Your Device
          </h2>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Download our mobile app for the best learning experience. Available on all major platforms 
            with offline access and real-time synchronization.
          </p>
        </div>
        
        {/* App Store Buttons */}
        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-12">
          {/* Google Play Store */}
          <div className="group cursor-pointer">
            <div className="bg-black rounded-2xl p-4 flex items-center space-x-4 hover:bg-gray-800 transition-colors min-w-[200px]">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-400 via-green-400 to-yellow-400 rounded-lg flex items-center justify-center">
                  <Play className="h-4 w-4 text-white" />
                </div>
              </div>
              <div className="text-left">
                <div className="text-xs text-gray-400">GET IT ON</div>
                <div className="text-lg font-bold text-white">Google Play</div>
              </div>
            </div>
          </div>
          
          {/* Apple App Store */}
          <div className="group cursor-pointer">
            <div className="bg-black rounded-2xl p-4 flex items-center space-x-4 hover:bg-gray-800 transition-colors min-w-[200px]">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                <Apple className="h-8 w-8 text-black" />
              </div>
              <div className="text-left">
                <div className="text-xs text-gray-400">Download on the</div>
                <div className="text-lg font-bold text-white">App Store</div>
              </div>
            </div>
          </div>
          
          {/* Web App */}
          <div className="group cursor-pointer">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-4 flex items-center space-x-4 hover:from-blue-700 hover:to-purple-700 transition-colors min-w-[200px]">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Globe className="h-6 w-6 text-white" />
              </div>
              <div className="text-left">
                <div className="text-xs text-blue-100">Try on</div>
                <div className="text-lg font-bold text-white">Web Browser</div>
              </div>
            </div>
          </div>
        </div>
        
        {/* App Features Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-12">
          {[
            {
              icon: Download,
              title: "Offline Access",
              description: "Download quizzes and study without internet"
            },
            {
              icon: Zap,
              title: "Real-time Sync",
              description: "Progress syncs across all your devices"
            },
            {
              icon: Bell,
              title: "Smart Notifications",
              description: "Get reminded about study sessions"
            },
            {
              icon: Shield,
              title: "Secure & Private",
              description: "Your data is protected and encrypted"
            }
          ].map((feature, index) => (
            <div key={index} className="text-center">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <feature.icon className="h-8 w-8 text-white" />
              </div>
              <h4 className="text-lg font-bold text-white mb-2">{feature.title}</h4>
              <p className="text-sm text-gray-300">{feature.description}</p>
            </div>
          ))}
        </div>
        
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 border-t border-white/10 pt-12">
          <div className="text-center">
            <div className="text-3xl font-bold text-white mb-2">4.8★</div>
            <div className="text-sm text-gray-300">App Store Rating</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-white mb-2">1M+</div>
            <div className="text-sm text-gray-300">Downloads</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-white mb-2">50K+</div>
            <div className="text-sm text-gray-300">Daily Users</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-white mb-2">99.9%</div>
            <div className="text-sm text-gray-300">Uptime</div>
          </div>
        </div>
      </div>
    </section>
  );
}
