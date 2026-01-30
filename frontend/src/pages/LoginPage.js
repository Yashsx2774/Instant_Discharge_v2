import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Hospital } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function LoginPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/auth/login`, formData);
      localStorage.setItem("token", response.data.access_token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      
      toast.success("Login successful!");
      
      const role = response.data.user.role;
      if (role === "patient") {
        navigate("/patient");
      } else if (role === "hospital") {
        navigate("/hospital");
      } else if (role === "ops") {
        navigate("/ops");
      } else if (role === "finance") {
        navigate("/finance");
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-slate-100 flex items-center justify-center px-4">
      <Card className="w-full max-w-md p-8 border border-slate-100 shadow-lg">
        <div className="flex items-center justify-center mb-8">
          <Hospital className="h-10 w-10 text-teal-700 mr-2" />
          <span className="text-3xl font-bold text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>MedsCred</span>
        </div>
        
        <h2 className="text-2xl font-semibold text-center mb-6 text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>Welcome Back</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              data-testid="login-email-input"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required
            />
          </div>
          
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              data-testid="login-password-input"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              required
            />
          </div>
          
          <Button type="submit" className="w-full bg-teal-700 hover:bg-teal-800" disabled={loading} data-testid="login-submit-btn">
            {loading ? "Logging in..." : "Login"}
          </Button>
        </form>
        
        <p className="text-center mt-6 text-slate-600 text-sm">
          Don't have an account?{" "}
          <button onClick={() => navigate("/register")} className="text-teal-700 hover:text-teal-800 font-medium" data-testid="navigate-to-register-btn">
            Register
          </button>
        </p>
      </Card>
    </div>
  );
}