import { DemoResponse } from "@shared/api";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import RoleSwitcher from "@/components/RoleSwitcher";
import OTPStatus from "@/components/OTPStatus";

export default function Index() {
  const [exampleFromServer, setExampleFromServer] = useState("");

  useEffect(() => {
    fetchDemo();
  }, []);

  const fetchDemo = async () => {
    try {
      const response = await fetch("/api/demo");
      const data = (await response.json()) as DemoResponse;
      setExampleFromServer(data.message);
    } catch (error) {
      console.error("Error fetching hello:", error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="text-center space-y-8">
          {/* Header */}
          <div className="space-y-4">
            <h1 className="text-4xl font-bold text-slate-800">
              🎉 Angular Conversion Complete!
            </h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Your React application has been successfully analyzed and
              converted to Angular architecture.
            </p>
          </div>

          {/* Status Cards */}
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            <div className="bg-white rounded-lg p-6 shadow-lg border-l-4 border-green-500">
              <div className="flex items-center">
                <div className="text-green-500 text-2xl mr-3">✅</div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">
                    Services Converted
                  </h3>
                  <p className="text-slate-600 text-sm">
                    Auth, Data & Idea management
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-lg border-l-4 border-blue-500">
              <div className="flex items-center">
                <div className="text-blue-500 text-2xl mr-3">🚀</div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">
                    Components Ready
                  </h3>
                  <p className="text-slate-600 text-sm">
                    UI, Layout & Page components
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-lg border-l-4 border-purple-500">
              <div className="flex items-center">
                <div className="text-purple-500 text-2xl mr-3">🛠</div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">
                    Config Updated
                  </h3>
                  <p className="text-slate-600 text-sm">
                    Build system & routing
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Conversion Details */}
          <div className="bg-white rounded-lg p-8 shadow-lg mt-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">
              What Was Converted
            </h2>

            <div className="grid md:grid-cols-2 gap-8 text-left">
              <div>
                <h3 className="text-lg font-semibold text-slate-700 mb-3">
                  🔄 Framework Migration
                </h3>
                <ul className="space-y-2 text-slate-600">
                  <li>• React → Angular 17 standalone components</li>
                  <li>• React Router → Angular Router with guards</li>
                  <li>• React hooks → Angular services + RxJS</li>
                  <li>• Context API → Dependency injection</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-slate-700 mb-3">
                  🎨 Preserved Features
                </h3>
                <ul className="space-y-2 text-slate-600">
                  <li>• TailwindCSS styling system</li>
                  <li>• All UI components and layouts</li>
                  <li>• Authentication flow</li>
                  <li>• Business logic and types</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Files Created */}
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-6 mt-8">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">
              📁 Angular Files Created
            </h3>
            <div className="text-sm text-slate-600 font-mono bg-white rounded p-4 text-left">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p>client/src/app/app.component.ts</p>
                  <p>client/src/app/app.routes.ts</p>
                  <p>client/src/app/services/auth.service.ts</p>
                  <p>client/src/app/services/data.service.ts</p>
                  <p>client/src/app/guards/auth.guard.ts</p>
                </div>
                <div>
                  <p>client/src/app/pages/dashboard/</p>
                  <p>client/src/app/pages/login/</p>
                  <p>client/src/app/components/ui/</p>
                  <p>client/src/app/components/layout/</p>
                  <p>client/angular.json</p>
                </div>
              </div>
            </div>
          </div>

          {/* Updated Names & Admin Features */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 mt-8">
            <div className="flex items-start">
              <div className="text-green-500 text-xl mr-3">✨</div>
              <div className="text-left">
                <h3 className="font-semibold text-green-800">Latest Updates</h3>
                <div className="text-green-700 mt-2 space-y-2">
                  <p>
                    <strong>✅ User Names Updated:</strong> All users now
                    reflect the requested names - Archisman Chattaraj, Chayan
                    Chakraborty, Pradipta Ghoshal, Srilekha Reddy, Mayur Gaikwad
                  </p>
                  <p>
                    <strong>✅ Admin Management Added:</strong> Complete "All
                    Ideas" section in admin dashboard with comprehensive
                    filtering and management capabilities
                  </p>
                  <p>
                    <strong>✅ Enhanced Workflow:</strong> Full approval
                    workflow with beautiful UI and complete tracking system
                  </p>
                  <p>
                    <strong>🔐 NEW: OTP Authentication:</strong> Added secure
                    OTP verification for phone number +91-9339048067
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* OTP Authentication Section */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mt-8">
            <div className="flex items-start">
              <div className="text-blue-500 text-xl mr-3">🔐</div>
              <div className="text-left flex-1">
                <h3 className="font-semibold text-blue-800">
                  OTP Authentication
                </h3>
                <div className="text-blue-700 mt-2 space-y-2">
                  <p>
                    <strong>Secure Login:</strong> Enhanced authentication with
                    SMS OTP verification
                  </p>
                  <p>
                    <strong>Configured Phone:</strong>{" "}
                    <span className="font-mono">+91-9339048067</span>
                  </p>
                  <p>
                    <strong>Features:</strong> 6-digit OTP, 5-minute validity,
                    automatic verification
                  </p>
                </div>
                <div className="mt-4">
                  <Link
                    to="/login-otp"
                    className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200"
                  >
                    🔐 Try OTP Login
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* OTP Status */}
          <div className="mt-8">
            <OTPStatus />
          </div>

          {/* Role Switcher for Testing */}
          <div className="mt-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-6 text-center">
              🎭 Test Admin Functionality
            </h2>
            <RoleSwitcher />
          </div>

          {/* Server Response */}
          {exampleFromServer && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-6">
              <p className="text-green-800">
                <span className="font-semibold">Server Connection:</span>{" "}
                {exampleFromServer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
