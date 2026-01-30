import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Hospital, Users, DollarSign, Clock } from "lucide-react";

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-slate-100">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-2">
              <Hospital className="h-8 w-8 text-teal-700" />
              <span className="text-2xl font-bold text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>MedsCred</span>
            </div>
            <div className="flex space-x-4">
              <Button variant="ghost" onClick={() => navigate("/login")} data-testid="nav-login-btn">
                Login
              </Button>
              <Button className="bg-teal-700 hover:bg-teal-800" onClick={() => navigate("/register")} data-testid="nav-register-btn">
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-800 tracking-tight mb-6" style={{fontFamily: 'Manrope, sans-serif'}}>
              Instant Hospital Discharge with Pre-Approved Medical Credit
            </h1>
            <p className="text-lg text-slate-600 mb-8 leading-relaxed">
              Get your loved ones home faster. MedsCred provides instant credit approval for hospital bills, enabling immediate discharge without payment delays.
            </p>
            <Button size="lg" className="bg-teal-700 hover:bg-teal-800 text-white px-8 py-6 text-lg" onClick={() => navigate("/register")} data-testid="hero-get-started-btn">
              Get Started
            </Button>
          </div>
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1758691462743-f9fc9e430d39"
              alt="Medical consultation"
              className="rounded-lg shadow-lg"
            />
          </div>
        </div>
      </section>

      <section className="py-16 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-semibold text-center text-slate-800 mb-12" style={{fontFamily: 'Manrope, sans-serif'}}>
            How It Works
          </h2>
          <div className="grid md:grid-cols-4 gap-8">
            <Card className="p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="bg-teal-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-teal-700" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-slate-800">Register</h3>
              <p className="text-slate-600 text-sm">Complete KYC and get credit pre-approval based on your CIBIL score.</p>
            </Card>
            <Card className="p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="bg-teal-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                <Hospital className="h-6 w-6 text-teal-700" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-slate-800">Hospital Submits</h3>
              <p className="text-slate-600 text-sm">Hospital uploads pre-auth, discharge summary, and final bill.</p>
            </Card>
            <Card className="p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="bg-teal-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 className="h-6 w-6 text-teal-700" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-slate-800">Instant Approval</h3>
              <p className="text-slate-600 text-sm">Our ops team reviews and approves within minutes.</p>
            </Card>
            <Card className="p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="bg-teal-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                <DollarSign className="h-6 w-6 text-teal-700" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-slate-800">Get Discharged</h3>
              <p className="text-slate-600 text-sm">Payment disbursed to hospital, patient discharged immediately.</p>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-16 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-semibold text-center text-slate-800 mb-12" style={{fontFamily: 'Manrope, sans-serif'}}>
            Who We Serve
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="p-8 border border-slate-100 shadow-sm hover:shadow-md transition-shadow text-center" data-testid="role-card-patient">
              <h3 className="text-2xl font-semibold mb-4 text-slate-800">Patients</h3>
              <p className="text-slate-600 mb-6">Get instant credit for medical bills and take your loved ones home without delays.</p>
              <Button className="bg-teal-700 hover:bg-teal-800" onClick={() => navigate("/register?role=patient")} data-testid="role-btn-patient">
                Register as Patient
              </Button>
            </Card>
            <Card className="p-8 border border-slate-100 shadow-sm hover:shadow-md transition-shadow text-center" data-testid="role-card-hospital">
              <h3 className="text-2xl font-semibold mb-4 text-slate-800">Hospitals</h3>
              <p className="text-slate-600 mb-6">Streamline discharge process and ensure instant payment for services rendered.</p>
              <Button className="bg-teal-700 hover:bg-teal-800" onClick={() => navigate("/register?role=hospital")} data-testid="role-btn-hospital">
                Register as Hospital
              </Button>
            </Card>
            <Card className="p-8 border border-slate-100 shadow-sm hover:shadow-md transition-shadow text-center" data-testid="role-card-ops">
              <h3 className="text-2xl font-semibold mb-4 text-slate-800">Ops/Finance Team</h3>
              <p className="text-slate-600 mb-6">Manage approvals, disbursements, and settlements efficiently.</p>
              <Button className="bg-teal-700 hover:bg-teal-800" onClick={() => navigate("/login")} data-testid="role-btn-ops">
                Login
              </Button>
            </Card>
          </div>
        </div>
      </section>

      <footer className="bg-slate-800 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-slate-400">&copy; 2025 MedsCred. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}