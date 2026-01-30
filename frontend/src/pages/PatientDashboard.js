import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Hospital, Upload, FileText, CheckCircle, Clock, LogOut } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const getStatusColor = (status) => {
  const colors = {
    REGISTERED: "bg-blue-100 text-blue-800",
    KYC_PENDING: "bg-yellow-100 text-yellow-800",
    PRE_APPROVED: "bg-emerald-100 text-emerald-800",
    PRE_AUTH_SUBMITTED: "bg-blue-100 text-blue-800",
    FINAL_AUTH_SUBMITTED: "bg-blue-100 text-blue-800",
    APPROVED: "bg-emerald-100 text-emerald-800",
    REJECTED: "bg-rose-100 text-rose-800",
    DISBURSED: "bg-emerald-100 text-emerald-800",
    AUDIT_PENDING: "bg-yellow-100 text-yellow-800",
    SETTLED: "bg-emerald-100 text-emerald-800",
    NOC_ISSUED: "bg-emerald-100 text-emerald-800"
  };
  return colors[status] || "bg-slate-100 text-slate-800";
};

export default function PatientDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [cases, setCases] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    
    if (!token || !userData) {
      navigate("/login");
      return;
    }
    
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== "patient") {
      navigate("/");
      return;
    }
    
    setUser(parsedUser);
    fetchCases(token);
  }, [navigate]);

  const fetchCases = async (token) => {
    try {
      const response = await axios.get(`${API}/patients/cases`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCases(response.data);
    } catch (error) {
      toast.error("Failed to fetch cases");
    }
  };

  const handleKYCUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select a file");
      return;
    }
    
    setLoading(true);
    const formData = new FormData();
    formData.append("file", selectedFile);
    
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API}/patients/kyc-upload`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });
      
      toast.success(`KYC uploaded! Your CIBIL score: ${response.data.cibil_score}`);
      
      const updatedUser = { ...user, kyc_status: response.data.kyc_status, cibil_score: response.data.cibil_score };
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setSelectedFile(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || "KYC upload failed");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-2">
              <Hospital className="h-8 w-8 text-teal-700" />
              <span className="text-2xl font-bold text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>MedsCred</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-slate-600" data-testid="patient-name">{user.name}</span>
              <Button variant="ghost" onClick={handleLogout} data-testid="logout-btn">
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Patient Dashboard</h1>
          <p className="text-slate-600">Manage your medical credit cases and documents</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">KYC Status</p>
                <p className="text-2xl font-semibold text-slate-800" data-testid="kyc-status">
                  {user.kyc_status || "Pending"}
                </p>
              </div>
              <FileText className="h-8 w-8 text-teal-700" />
            </div>
          </Card>
          
          <Card className="p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">CIBIL Score</p>
                <p className="text-2xl font-semibold text-slate-800" data-testid="cibil-score">
                  {user.cibil_score || "N/A"}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-teal-700" />
            </div>
          </Card>
          
          <Card className="p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Active Cases</p>
                <p className="text-2xl font-semibold text-slate-800" data-testid="active-cases-count">
                  {cases.length}
                </p>
              </div>
              <Clock className="h-8 w-8 text-teal-700" />
            </div>
          </Card>
        </div>

        {user.kyc_status !== "verified" && (
          <Card className="p-6 border border-slate-100 shadow-sm mb-8">
            <h2 className="text-xl font-semibold mb-4 text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>Upload KYC Documents</h2>
            <form onSubmit={handleKYCUpload} className="space-y-4">
              <div>
                <Label htmlFor="kyc-file">Select KYC Document (Aadhaar/PAN/Passport)</Label>
                <Input
                  id="kyc-file"
                  type="file"
                  data-testid="kyc-file-input"
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                  accept=".pdf,.jpg,.jpeg,.png"
                />
              </div>
              <Button type="submit" className="bg-teal-700 hover:bg-teal-800" disabled={loading} data-testid="kyc-upload-btn">
                <Upload className="h-4 w-4 mr-2" />
                {loading ? "Uploading..." : "Upload KYC"}
              </Button>
            </form>
          </Card>
        )}

        <Card className="p-6 border border-slate-100 shadow-sm">
          <h2 className="text-xl font-semibold mb-4 text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>My Cases</h2>
          {cases.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-16 w-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No cases yet. Visit a partner hospital to create a case.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cases.map((caseItem) => (
                <Card key={caseItem.id} className="p-4 border border-slate-200" data-testid={`case-card-${caseItem.id}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge className={`${getStatusColor(caseItem.status)} text-xs`} data-testid={`case-status-${caseItem.id}`}>
                          {caseItem.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600">Case ID: {caseItem.id}</p>
                      {caseItem.hospital_name && (
                        <p className="text-sm text-slate-600">Hospital: {caseItem.hospital_name}</p>
                      )}
                      {caseItem.pre_approval_limit && (
                        <p className="text-sm font-medium text-slate-800 mt-2">
                          Pre-Approved Limit: ₹{caseItem.pre_approval_limit.toLocaleString()}
                        </p>
                      )}
                      {caseItem.final_bill_amount && (
                        <p className="text-sm font-medium text-slate-800">
                          Final Bill: ₹{caseItem.final_bill_amount.toLocaleString()}
                        </p>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{new Date(caseItem.created_at).toLocaleDateString()}</p>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}