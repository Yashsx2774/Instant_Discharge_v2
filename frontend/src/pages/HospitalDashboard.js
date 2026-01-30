import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Hospital, Search, Upload, FileText, LogOut, PlusCircle } from "lucide-react";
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

export default function HospitalDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [cases, setCases] = useState([]);
  const [searchEmail, setSearchEmail] = useState("");
  const [selectedCase, setSelectedCase] = useState(null);
  const [newCaseData, setNewCaseData] = useState({ patient_email: "", notes: "" });
  const [uploadData, setUploadData] = useState({ doc_type: "PRE_AUTH", amount: "", file: null });
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    
    if (!token || !userData) {
      navigate("/login");
      return;
    }
    
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== "hospital") {
      navigate("/");
      return;
    }
    
    setUser(parsedUser);
    fetchCases(token);
  }, [navigate]);

  const fetchCases = async (token) => {
    try {
      const response = await axios.get(`${API}/hospitals/cases`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCases(response.data);
    } catch (error) {
      toast.error("Failed to fetch cases");
    }
  };

  const handleCreateCase = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const token = localStorage.getItem("token");
      await axios.post(`${API}/hospitals/cases`, newCaseData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success("Case created successfully!");
      setShowCreateDialog(false);
      setNewCaseData({ patient_email: "", notes: "" });
      fetchCases(token);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to create case");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!uploadData.file) {
      toast.error("Please select a file");
      return;
    }
    
    setLoading(true);
    const formData = new FormData();
    formData.append("file", uploadData.file);
    formData.append("doc_type", uploadData.doc_type);
    if (uploadData.amount) {
      formData.append("amount", uploadData.amount);
    }
    
    try {
      const token = localStorage.getItem("token");
      await axios.post(`${API}/hospitals/cases/${selectedCase.id}/documents`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });
      
      toast.success("Document uploaded successfully!");
      setShowUploadDialog(false);
      setUploadData({ doc_type: "PRE_AUTH", amount: "", file: null });
      fetchCases(token);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Upload failed");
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
              <span className="text-slate-600" data-testid="hospital-name">{user.name}</span>
              <Button variant="ghost" onClick={handleLogout} data-testid="logout-btn">
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Hospital Dashboard</h1>
            <p className="text-slate-600">Manage patient cases and discharge processes</p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-teal-700 hover:bg-teal-800" data-testid="create-case-btn">
                <PlusCircle className="h-4 w-4 mr-2" />
                Create Case
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Case</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateCase} className="space-y-4">
                <div>
                  <Label htmlFor="patient_email">Patient Email</Label>
                  <Input
                    id="patient_email"
                    type="email"
                    data-testid="create-case-email-input"
                    value={newCaseData.patient_email}
                    onChange={(e) => setNewCaseData({...newCaseData, patient_email: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    data-testid="create-case-notes-input"
                    value={newCaseData.notes}
                    onChange={(e) => setNewCaseData({...newCaseData, notes: e.target.value})}
                  />
                </div>
                <Button type="submit" className="w-full bg-teal-700 hover:bg-teal-800" disabled={loading} data-testid="create-case-submit-btn">
                  {loading ? "Creating..." : "Create Case"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="p-6 border border-slate-100 shadow-sm mb-8">
          <h2 className="text-xl font-semibold mb-4 text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>All Cases</h2>
          {cases.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-16 w-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No cases yet. Create a new case to get started.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cases.map((caseItem) => (
                <Card key={caseItem.id} className="p-4 border border-slate-200" data-testid={`case-card-${caseItem.id}`}>
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge className={`${getStatusColor(caseItem.status)} text-xs`} data-testid={`case-status-${caseItem.id}`}>
                          {caseItem.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600">Case ID: {caseItem.id}</p>
                      <p className="text-sm text-slate-600">Patient: {caseItem.patient_name}</p>
                      {caseItem.pre_approval_limit && (
                        <p className="text-sm font-medium text-slate-800 mt-2">
                          Pre-Approved: ₹{caseItem.pre_approval_limit.toLocaleString()}
                        </p>
                      )}
                      {caseItem.final_bill_amount && (
                        <p className="text-sm font-medium text-slate-800">
                          Final Bill: ₹{caseItem.final_bill_amount.toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedCase(caseItem);
                          setShowUploadDialog(true);
                        }}
                        data-testid={`upload-doc-btn-${caseItem.id}`}
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Upload
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">Created: {new Date(caseItem.created_at).toLocaleString()}</p>
                </Card>
              ))}
            </div>
          )}
        </Card>

        <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Document</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUploadDocument} className="space-y-4">
              <div>
                <Label htmlFor="doc_type">Document Type</Label>
                <Select value={uploadData.doc_type} onValueChange={(value) => setUploadData({...uploadData, doc_type: value})}>
                  <SelectTrigger data-testid="upload-doc-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PRE_AUTH">Pre-Authorization</SelectItem>
                    <SelectItem value="FINAL_BILL">Final Bill</SelectItem>
                    <SelectItem value="DISCHARGE_SUMMARY">Discharge Summary</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {uploadData.doc_type === "FINAL_BILL" && (
                <div>
                  <Label htmlFor="amount">Bill Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    data-testid="upload-amount-input"
                    value={uploadData.amount}
                    onChange={(e) => setUploadData({...uploadData, amount: e.target.value})}
                    placeholder="Enter amount"
                  />
                </div>
              )}
              <div>
                <Label htmlFor="file">Select File</Label>
                <Input
                  id="file"
                  type="file"
                  data-testid="upload-file-input"
                  onChange={(e) => setUploadData({...uploadData, file: e.target.files[0]})}
                  accept=".pdf,.jpg,.jpeg,.png"
                />
              </div>
              <Button type="submit" className="w-full bg-teal-700 hover:bg-teal-800" disabled={loading} data-testid="upload-submit-btn">
                {loading ? "Uploading..." : "Upload Document"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}