'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Brain, 
  Trophy, 
  Users, 
  Smartphone, 
  Zap, 
  Star, 
  CheckCircle, 
  ArrowRight, 
  Play, 
  Download, 
  Target, 
  Clock, 
  Award, 
  TrendingUp,
  BookOpen,
  Lightbulb,
  Globe,
  Shield,
  Heart,
  MessageCircle
} from 'lucide-react';
import Link from 'next/link';
import { FeaturesSection, HowItWorksSection, SolutionsSection, CTASection } from '../components/LandingSections';
import { LoginRegisterSection, QuizGenerationSection, PerformanceAnalysisSection, AppStoreSection } from '../components/AppSections';

export default function LandingPage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [stats, setStats] = useState({
    users: 0,
    quizzes: 0,
    questions: 0,
    categories: 0
  });

  // Animated counter effect
  useEffect(() => {
    const timer = setInterval(() => {
      setStats(prev => ({
        users: prev.users < 50000 ? prev.users + 1247 : 50000,
        quizzes: prev.quizzes < 10000 ? prev.quizzes + 234 : 10000,
        questions: prev.questions < 100000 ? prev.questions + 2341 : 100000,
        categories: prev.categories < 50 ? prev.categories + 1 : 50
      }));
    }, 50);

    return () => clearInterval(timer);
  }, []);

  // Hero carousel
  const heroSlides = [
    {
      title: "Scan Notes to MCQs",
      subtitle: "Convert notes into questions instantly with AI",
      icon: Brain,
      color: "bg-blue-500"
    },
    {
      title: "All Exams Covered",
      subtitle: "SSC, Railway, Bihar Police, BPSC, NEET, JEE & more",
      icon: Trophy,
      color: "bg-yellow-500"
    },
    {
      title: "Practice Anytime",
      subtitle: "Save quizzes offline & revise on the go",
      icon: Smartphone,
      color: "bg-green-500"
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
                <Brain className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  PadhAQ
                </h1>
                <p className="text-xs text-gray-500">Smart Quiz Platform</p>
              </div>
            </div>
            
            <nav className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-gray-600 hover:text-blue-600 transition-colors">Features</a>
              <a href="#how-it-works" className="text-gray-600 hover:text-blue-600 transition-colors">How it Works</a>
              <a href="#solutions" className="text-gray-600 hover:text-blue-600 transition-colors">Solutions</a>
              <Link href="/login">
                <Button variant="outline" size="sm">Login</Button>
              </Link>
              <Button size="sm" className="bg-gradient-to-r from-blue-600 to-purple-600">
                Get Started
              </Button>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-8">
              <div className="space-y-4">
                <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                  🚀 AI-Powered Study Partner
                </Badge>
                <h1 className="text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
                  PadhaQ Scan Notes to MCQ
                  <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    {' '}AI MCQ Maker & Quiz Generator
                  </span>
                </h1>
                <p className="text-xl text-gray-600 leading-relaxed">
                  AI-powered study partner for SSC, Railway, Bihar Police, BPSC, NEET, JEE. 
                  Scan notes, PDFs, or textbooks and instantly convert them into MCQs, quizzes, and practice tests—saving time and boosting preparation.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 text-lg px-8 py-3">
                  <Play className="mr-2 h-5 w-5" />
                  Start Learning Free
                </Button>
                <Button variant="outline" size="lg" className="text-lg px-8 py-3">
                  <Download className="mr-2 h-5 w-5" />
                  Download App
                </Button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-8">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{stats.users.toLocaleString()}+</div>
                  <div className="text-sm text-gray-600">Students Preparing</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">{stats.quizzes.toLocaleString()}+</div>
                  <div className="text-sm text-gray-600">MCQs Generated</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{stats.questions.toLocaleString()}+</div>
                  <div className="text-sm text-gray-600">Practice Questions</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-orange-600">{stats.categories}+</div>
                  <div className="text-sm text-gray-600">Exam Categories</div>
                </div>
              </div>
            </div>

            {/* Right Visual - Mock Quiz Interface */}
            <div className="relative">
              <div className="relative z-10">
                <Card className="bg-white/80 backdrop-blur-sm shadow-2xl border-0 overflow-hidden">
                  <div className={`h-2 ${heroSlides[currentSlide].color} transition-all duration-500`}></div>
                  <CardContent className="p-8">
                    <div className="flex items-center space-x-4 mb-6">
                      <div className={`w-16 h-16 ${heroSlides[currentSlide].color} rounded-2xl flex items-center justify-center transition-all duration-500`}>
                        {React.createElement(heroSlides[currentSlide].icon, { className: "h-8 w-8 text-white" })}
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-gray-900">{heroSlides[currentSlide].title}</h3>
                        <p className="text-gray-600">{heroSlides[currentSlide].subtitle}</p>
                      </div>
                    </div>
                    
                    {/* Mock Quiz Interface */}
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-500">Question 3 of 10</span>
                        <div className="flex space-x-1">
                          {[...Array(10)].map((_, i) => (
                            <div key={i} className={`w-2 h-2 rounded-full ${i < 3 ? 'bg-blue-500' : 'bg-gray-200'}`}></div>
                          ))}
                        </div>
                      </div>
                      
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <p className="font-medium text-gray-900 mb-3">
                          Which of the following is the capital of Bihar?
                        </p>
                        <div className="space-y-2">
                          {['Patna', 'Ranchi', 'Lucknow', 'Kolkata'].map((option, i) => (
                            <div key={i} className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                              i === 0 ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-blue-300'
                            }`}>
                              <span className="text-sm font-medium">{option}</span>
                              {i === 0 && <CheckCircle className="inline ml-2 h-4 w-4 text-green-500" />}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Floating Elements */}
              <div className="absolute -top-4 -right-4 w-20 h-20 bg-yellow-400 rounded-full flex items-center justify-center animate-bounce">
                <Trophy className="h-8 w-8 text-white" />
              </div>
              <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-green-500 rounded-full flex items-center justify-center animate-pulse">
                <Star className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Import the remaining sections */}
      <FeaturesSection />
      <HowItWorksSection />
      <SolutionsSection />
      
      {/* App-focused sections */}
      <LoginRegisterSection />
      <QuizGenerationSection />
      <PerformanceAnalysisSection />
      <AppStoreSection />
      
      <CTASection />
      
      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <Brain className="h-5 w-5 text-white" />
                </div>
                <h3 className="text-xl font-bold">PadhAQ</h3>
              </div>
              <p className="text-gray-400 mb-4">
                AI-powered MCQ maker and quiz generator for competitive exams. Scan notes to MCQs instantly.
              </p>
            </div>
            
            <div>
              <h4 className="font-bold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-white transition-colors">How it Works</a></li>
                <li><a href="#solutions" className="hover:text-white transition-colors">Solutions</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
                <li><Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
                <li><Link href="/delete-account" className="hover:text-white transition-colors">Delete Account</Link></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 PadhAQ. All rights reserved. Made with ❤️ in India.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}