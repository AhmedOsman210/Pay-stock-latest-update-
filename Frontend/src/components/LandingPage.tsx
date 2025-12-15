import React from 'react';
import { Header } from './Header'; // Import the new Header component
import { Link } from 'react-router-dom';
import { BarChart, Package, ShoppingCart } from 'lucide-react'; // Added Sparkles for Home section

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white">
      <Header />
      <main>
        {/* Home Section */}
        <section id="home" className="relative flex items-center justify-center h-[calc(100vh-4rem)] bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-800 dark:to-gray-900 p-8 text-center">
          <div className="absolute inset-0 z-0 opacity-10 dark:opacity-5" style={{ backgroundImage: 'url(https://www.transparenttextures.com/patterns/cubes.png)', backgroundRepeat: 'repeat' }}></div>
          <div className="z-10 max-w-4xl mx-auto">
            <h1 className="text-6xl font-extrabold text-gray-900 dark:text-white leading-tight mb-6 animate-fade-in-down">
              Revolutionize Your <span className="text-blue-600 dark:text-blue-400">Stock Management</span>
            </h1>
            <p className="text-xl text-gray-700 dark:text-gray-300 mb-10 animate-fade-in-up">
              Effortlessly track inventory, manage orders, and gain powerful insights to boost your business.
            </p>
            <div className="flex justify-center space-x-4 animate-scale-in">
              <Link
                to="/login"
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-full shadow-lg transition duration-300 transform hover:scale-105 dark:bg-blue-700 dark:hover:bg-blue-600"
              >
                Get Started Now
              </Link>
              <a
                href="#features"
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 font-bold py-3 px-8 rounded-full shadow-lg transition duration-300 transform hover:scale-105"
              >
                Learn More
              </a>
            </div>
          </div>
        </section>

        {/* Features Section (Re-purposed from previous "Feature Showcase") */}
        <section id="features" className="py-20 bg-white dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-12">
              Powerful Features Designed for You
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl shadow-lg p-8 flex flex-col items-center transform transition-transform duration-300 hover:scale-105">
                <BarChart className="w-16 h-16 text-blue-600 dark:text-blue-400 mb-6" />
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-3">Intuitive Dashboard</h3>
                <p className="text-gray-600 dark:text-gray-300">Gain real-time insights into your business at a glance with customizable charts and reports.</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl shadow-lg p-8 flex flex-col items-center transform transition-transform duration-300 hover:scale-105">
                <ShoppingCart className="w-16 h-16 text-green-600 dark:text-green-400 mb-6" />
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-3">Efficient Order Management</h3>
                <p className="text-gray-600 dark:text-gray-300">Track orders from creation to fulfillment seamlessly, reducing errors and improving delivery times.</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl shadow-lg p-8 flex flex-col items-center transform transition-transform duration-300 hover:scale-105">
                <Package className="w-16 h-16 text-purple-600 dark:text-purple-400 mb-6" />
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-3">Real-time Inventory</h3>
                <p className="text-gray-600 dark:text-gray-300">Always know your stock levels, receive automated low-stock alerts, and avoid costly shortages.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section id="testimonials" className="py-20 bg-gray-50 dark:bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-12">
              What Our Users Say
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 transform transition-transform duration-300 hover:scale-105">
                <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
                  "PoyStock has transformed how we manage our inventory. The real-time tracking and intuitive interface save us hours every week!"
                </p>
                <p className="text-blue-600 dark:text-blue-400 font-semibold">- Jane Doe, Small Business Owner</p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 transform transition-transform duration-300 hover:scale-105">
                <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
                  "The order management system is a game-changer. We've seen a significant reduction in order processing time and errors."
                </p>
                <p className="text-blue-600 dark:text-blue-400 font-semibold">- John Smith, E-commerce Manager</p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 transform transition-transform duration-300 hover:scale-105">
                <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
                  "Finally, a stock management solution that just works! The low-stock alerts are incredibly helpful."
                </p>
                <p className="text-blue-600 dark:text-blue-400 font-semibold">- Emily White, Retail Store Manager</p>
              </div>
            </div>
          </div>
        </section>

        {/* Call to Action Section */}
        <section id="cta" className="py-20 bg-blue-600 dark:bg-blue-800 text-white text-center">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-4xl font-extrabold mb-6">Ready to Streamline Your Stock?</h2>
            <p className="text-xl mb-10">
              Join thousands of businesses already optimizing their inventory with PoyStock.
            </p>
            <Link
              to="/login"
              className="bg-white hover:bg-gray-100 text-blue-600 dark:text-blue-800 font-bold py-3 px-8 rounded-full shadow-lg transition duration-300 transform hover:scale-105"
            >
              Start Your Free Trial
            </Link>
          </div>
        </section>

        {/* Contact Section Placeholder */}
        <section id="contact" className="py-20 bg-gray-100 dark:bg-gray-900">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-8">Get in Touch</h2>
            <p className="text-xl text-gray-700 dark:text-gray-300 mb-10">
              Have questions or need a demo? We're here to help!
            </p>
            {/* Contact form or details will go here */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 md:p-12">
              <form className="space-y-6 text-left">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="Your Name"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="your@example.com"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={5}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="Your message..."
                    required
                  ></textarea>
                </div>
                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg shadow-md transition duration-300 dark:bg-blue-700 dark:hover:bg-blue-600"
                >
                  Send Message
                </button>
              </form>
            </div>
            <div className="mt-12 text-center">
              <p className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Or reach us directly:</p>
              <p className="text-gray-700 dark:text-gray-300">Email: <a href="mailto:info@poystock.com" className="text-blue-600 hover:underline dark:text-blue-400">info@poystock.com</a></p>
              <p className="text-gray-700 dark:text-gray-300">Phone: <a href="tel:+1234567890" className="text-blue-600 hover:underline dark:text-blue-400">+1 (234) 567-890</a></p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer Section Placeholder */}
      <footer className="bg-gray-800 dark:bg-gray-950 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="mb-4">&copy; {new Date().getFullYear()} PoyStock. All rights reserved.</p>
          <div className="flex justify-center space-x-6 mb-4">
            <a href="#" className="text-gray-400 hover:text-white transition-colors dark:hover:text-blue-400">
              {/* Replace with actual SVG icons from lucide-react or similar */} 
              Facebook
            </a>
            <a href="#" className="text-gray-400 hover:text-white transition-colors dark:hover:text-blue-400">
              Twitter
            </a>
            <a href="#" className="text-gray-400 hover:text-white transition-colors dark:hover:text-blue-400">
              LinkedIn
            </a>
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            <a href="#" className="hover:underline mx-2 dark:text-gray-300 dark:hover:text-blue-400">Privacy Policy</a>
            <span className="mx-1">|</span>
            <a href="#" className="hover:underline mx-2 dark:text-gray-300 dark:hover:text-blue-400">Terms of Service</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
