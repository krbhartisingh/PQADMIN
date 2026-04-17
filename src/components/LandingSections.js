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
  Bot
} from 'lucide-react';

export function FeaturesSection() {
  return (
    <section id="features" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge className="bg-purple-100 text-purple-700 border-purple-200 mb-4">
            ✨ Features
          </Badge>
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Everything You Need to Excel
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Our comprehensive platform provides all the tools and features you need to master any subject efficiently.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            {
              icon: Brain,
              title: "AI-Powered Learning",
              description: "Adaptive algorithms that personalize your learning journey based on your performance and preferences.",
              color: "bg-blue-500",
              stats: "98% Accuracy"
            },
            {
              icon: Target,
              title: "Smart Analytics",
              description: "Detailed insights into your learning patterns, strengths, and areas for improvement.",
              color: "bg-purple-500",
              stats: "Real-time Tracking"
            },
            {
              icon: Users,
              title: "Collaborative Learning",
              description: "Study groups, peer challenges, and community-driven content for enhanced learning.",
              color: "bg-green-500",
              stats: "50K+ Community"
            },
            {
              icon: Zap,
              title: "Instant Feedback",
              description: "Get immediate explanations and corrections to accelerate your understanding.",
              color: "bg-yellow-500",
              stats: "< 1s Response"
            },
            {
              icon: Trophy,
              title: "Gamification",
              description: "Earn points, badges, and compete on leaderboards to make learning fun and engaging.",
              color: "bg-red-500",
              stats: "100+ Achievements"
            },
            {
              icon: Clock,
              title: "Flexible Scheduling",
              description: "Learn at your own pace with offline access and progress synchronization.",
              color: "bg-indigo-500",
              stats: "24/7 Access"
            }
          ].map((feature, index) => (
            <Card key={index} className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-white to-gray-50">
              <CardContent className="p-6">
                <div className={`w-12 h-12 ${feature.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-bold text-gray-900">{feature.title}</h3>
                  <Badge variant="secondary" className="text-xs">{feature.stats}</Badge>
                </div>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-20 bg-gradient-to-r from-blue-50 to-purple-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge className="bg-blue-100 text-blue-700 border-blue-200 mb-4">
            🎯 How It Works
          </Badge>
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Simple Steps to Success
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get started in minutes and begin your personalized learning journey today.
          </p>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {[
            {
              step: "01",
              icon: Smartphone,
              title: "Sign Up",
              description: "Create your account with just your phone number. Quick OTP verification gets you started instantly.",
              color: "from-blue-500 to-blue-600"
            },
            {
              step: "02",
              icon: Target,
              title: "Choose Goals",
              description: "Select your subjects, difficulty level, and learning objectives to personalize your experience.",
              color: "from-purple-500 to-purple-600"
            },
            {
              step: "03",
              icon: BookOpen,
              title: "Take Quizzes",
              description: "Engage with interactive quizzes that adapt to your learning style and pace.",
              color: "from-green-500 to-green-600"
            },
            {
              step: "04",
              icon: TrendingUp,
              title: "Track Progress",
              description: "Monitor your improvement with detailed analytics and celebrate your achievements.",
              color: "from-orange-500 to-orange-600"
            }
          ].map((step, index) => (
            <div key={index} className="relative">
              <Card className="bg-white shadow-lg border-0 h-full group hover:shadow-xl transition-all duration-300">
                <CardContent className="p-6 text-center">
                  <div className={`w-16 h-16 bg-gradient-to-r ${step.color} rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform`}>
                    <step.icon className="h-8 w-8 text-white" />
                  </div>
                  <div className={`text-2xl font-bold bg-gradient-to-r ${step.color} bg-clip-text text-transparent mb-2`}>
                    {step.step}
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{step.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{step.description}</p>
                </CardContent>
              </Card>
              
              {index < 3 && (
                <div className="hidden lg:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                  <ArrowRight className="h-6 w-6 text-gray-400" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SolutionsSection() {
  return (
    <section id="solutions" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge className="bg-green-100 text-green-700 border-green-200 mb-4">
            💡 Solutions
          </Badge>
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Complete Learning Ecosystem
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            From individual learners to educational institutions, we provide tailored solutions for every need.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left - Solutions List */}
          <div className="space-y-8">
            {[
              {
                icon: Lightbulb,
                title: "Personalized Learning Paths",
                description: "AI-driven curriculum that adapts to individual learning styles and pace",
                benefits: ["Custom difficulty progression", "Skill gap identification", "Optimized study plans"]
              },
              {
                icon: Globe,
                title: "Multi-Language Support",
                description: "Learn in your preferred language with localized content and interface",
                benefits: ["Hindi & English support", "Regional language content", "Cultural context awareness"]
              },
              {
                icon: Shield,
                title: "Secure & Private",
                description: "Enterprise-grade security with complete data privacy and protection",
                benefits: ["End-to-end encryption", "GDPR compliant", "No data selling policy"]
              },
              {
                icon: Heart,
                title: "Wellness-First Approach",
                description: "Balanced learning with break reminders and mental health focus",
                benefits: ["Study time limits", "Stress-free learning", "Progress celebration"]
              }
            ].map((solution, index) => (
              <div key={index} className="flex space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
                    <solution.icon className="h-6 w-6 text-white" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{solution.title}</h3>
                  <p className="text-gray-600 mb-3">{solution.description}</p>
                  <div className="space-y-1">
                    {solution.benefits.map((benefit, i) => (
                      <div key={i} className="flex items-center space-x-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm text-gray-600">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Right - Infographic */}
          <div className="relative">
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl p-8">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Learning Impact</h3>
                <p className="text-gray-600">Measurable results across all user segments</p>
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-6 text-center shadow-sm">
                  <div className="text-3xl font-bold text-blue-600 mb-1">85%</div>
                  <div className="text-sm text-gray-600">Improved Scores</div>
                </div>
                <div className="bg-white rounded-2xl p-6 text-center shadow-sm">
                  <div className="text-3xl font-bold text-purple-600 mb-1">92%</div>
                  <div className="text-sm text-gray-600">User Retention</div>
                </div>
                <div className="bg-white rounded-2xl p-6 text-center shadow-sm">
                  <div className="text-3xl font-bold text-green-600 mb-1">70%</div>
                  <div className="text-sm text-gray-600">Faster Learning</div>
                </div>
                <div className="bg-white rounded-2xl p-6 text-center shadow-sm">
                  <div className="text-3xl font-bold text-orange-600 mb-1">4.8★</div>
                  <div className="text-sm text-gray-600">User Rating</div>
                </div>
              </div>

              <div className="mt-8 bg-white rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-gray-700">Learning Progress</span>
                  <span className="text-sm text-gray-500">This Week</span>
                </div>
                <div className="space-y-3">
                  {['Mathematics', 'Science', 'English', 'History'].map((subject, i) => (
                    <div key={i} className="flex items-center space-x-3">
                      <span className="text-sm text-gray-600 w-20">{subject}</span>
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${
                            i === 0 ? 'bg-blue-500' : i === 1 ? 'bg-purple-500' : i === 2 ? 'bg-green-500' : 'bg-orange-500'
                          }`}
                          style={{ width: `${85 - i * 15}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-700">{85 - i * 15}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CTASection() {
  return (
    <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-600">
      <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
        <h2 className="text-4xl font-bold text-white mb-4">
          Ready to Transform Your Learning?
        </h2>
        <p className="text-xl text-blue-100 mb-8">
          Join thousands of learners who are already mastering new skills with PadhAQ
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button size="lg" className="bg-white text-blue-600 hover:bg-gray-100 text-lg px-8 py-3">
            <Play className="mr-2 h-5 w-5" />
            Start Free Trial
          </Button>
          <Button variant="outline" size="lg" className="border-white text-white hover:bg-white hover:text-blue-600 text-lg px-8 py-3">
            <MessageCircle className="mr-2 h-5 w-5" />
            Contact Sales
          </Button>
        </div>

        <div className="mt-8 flex justify-center space-x-8 text-blue-100">
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5" />
            <span>No Credit Card Required</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5" />
            <span>14-Day Free Trial</span>
          </div>
        </div>
      </div>
    </section>
  );
}
