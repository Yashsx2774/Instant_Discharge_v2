import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Hospital } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get("role") || "patient";
  
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    mobile: "",
    role: defaultRole,
    hospital_id: ""
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/auth/register`, formData);
      localStorage.setItem("token", response.data.access_token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      
      toast.success("Registration successful!");
      
      if (formData.role === "patient") {
        navigate("/patient");
      } else if (formData.role === "hospital") {
        navigate("/hospital");
      } else if (formData.role === "ops") {
        navigate("/ops");
      } else if (formData.role === "finance") {
        navigate("/finance");
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Registration failed");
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
        
        <h2 className="text-2xl font-semibold text-center mb-6 text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>Create Account</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              type="text"
              data-testid="register-name-input"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
            />
          </div>
          
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              data-testid="register-email-input"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required
            />
          </div>
          
          <div>
            <Label htmlFor="mobile">Mobile Number</Label>
            <Input
              id="mobile"
              type="tel"
              data-testid="register-mobile-input"
              value={formData.mobile}
              onChange={(e) => setFormData({...formData, mobile: e.target.value})}
              required
            />
          </div>
          
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              data-testid="register-password-input"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              required
            />
          </div>
          
          <div>
            <Label htmlFor="role">Role</Label>
            <Select value={formData.role} onValueChange={(value) => setFormData({...formData, role: value})}>
              <SelectTrigger data-testid="register-role-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="patient">Patient</SelectItem>
                <SelectItem value="hospital">Hospital Staff</SelectItem>
                <SelectItem value="ops">Ops Team</SelectItem>
                <SelectItem value="finance">Finance Team</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {formData.role === "hospital" && (
            <div>
              <Label htmlFor="hospital_id">Hospital ID</Label>
              <Input
                id="hospital_id"
                type="text"
                data-testid="register-hospital-id-input"
                value={formData.hospital_id}
                onChange={(e) => setFormData({...formData, hospital_id: e.target.value})}
                placeholder="Enter your hospital ID"
              />
            </div>
          )}
          
          <Button type="submit" className="w-full bg-teal-700 hover:bg-teal-800" disabled={loading} data-testid="register-submit-btn">
            {loading ? "Creating Account..." : "Create Account"}
          </Button>
        </form>
        
        <p className="text-center mt-6 text-slate-600 text-sm">
          Already have an account?{" "}
          <button onClick={() => navigate("/login")} className="text-teal-700 hover:text-teal-800 font-medium" data-testid="navigate-to-login-btn">
            Login
          </button>
        </p>
      </Card>
    </div>
  );
}