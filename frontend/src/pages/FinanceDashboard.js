import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Hospital, DollarSign, CheckCircle, FileText, LogOut, Clock } from "lucide-react";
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

export default function FinanceDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [disbursementQueue, setDisbursementQueue] = useState([]);
  const [settlementQueue, setSettlementQueue] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [disbursementAmount, setDisbursementAmount] = useState("");
  const [showDisbursementDialog, setShowDisbursementDialog] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    
    if (!token || !userData) {
      navigate("/login");
      return;
    }
    
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== "finance" && parsedUser.role !== "admin") {
      navigate("/");
      return;
    }
    
    setUser(parsedUser);
    fetchDisbursementQueue(token);
    fetchSettlementQueue(token);
  }, [navigate]);

  const fetchDisbursementQueue = async (token) => {
    try {
      const response = await axios.get(`${API}/finance/cases/disbursement-queue`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDisbursementQueue(response.data);
    } catch (error) {
      toast.error("Failed to fetch disbursement queue");
    }
  };

  const fetchSettlementQueue = async (token) => {
    try {
      const response = await axios.get(`${API}/finance/cases/settlement-queue`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSettlementQueue(response.data);
    } catch (error) {
      toast.error("Failed to fetch settlement queue");
    }
  };

  const handleDisburse = async () => {
    if (!disbursementAmount) {
      toast.error("Please enter disbursement amount");
      return;
    }
    
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post(`${API}/finance/cases/${selectedCase.id}/disburse`, 
        { amount: parseFloat(disbursementAmount) },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      
      toast.success("Payment disbursed successfully!");
      setShowDisbursementDialog(false);
      setDisbursementAmount("");
      fetchDisbursementQueue(token);
      fetchSettlementQueue(token);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to disburse payment");
    } finally {
      setLoading(false);
    }
  };

  const handleSettle = async (caseId) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post(`${API}/finance/cases/${caseId}/settle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success("Case settled successfully!");
      fetchSettlementQueue(token);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to settle case");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateNOC = async (caseId) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post(`${API}/finance/cases/${caseId}/noc`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success("NOC generated successfully!");
      fetchSettlementQueue(token);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to generate NOC");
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
              <span className="text-slate-600" data-testid="finance-name">{user.name}</span>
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
          <h1 className="text-3xl font-bold text-slate-800 mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Finance Dashboard</h1>
          <p className="text-slate-600">Manage disbursements, settlements, and NOCs</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card className="p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Pending Disbursement</p>
                <p className="text-2xl font-semibold text-slate-800" data-testid="disbursement-count">
                  {disbursementQueue.length}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-teal-700" />
            </div>
          </Card>
          
          <Card className="p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Pending Settlement</p>
                <p className="text-2xl font-semibold text-slate-800" data-testid="settlement-count">
                  {settlementQueue.length}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-teal-700" />
            </div>
          </Card>
        </div>

        <Card className="p-6 border border-slate-100 shadow-sm mb-8">
          <h2 className="text-xl font-semibold mb-4 text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>Disbursement Queue</h2>
          {disbursementQueue.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="h-16 w-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No pending disbursements</p>
            </div>
          ) : (
            <div className="space-y-4">
              {disbursementQueue.map((caseItem) => (
                <Card key={caseItem.id} className="p-4 border border-slate-200" data-testid={`disbursement-case-${caseItem.id}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge className={`${getStatusColor(caseItem.status)} text-xs`}>
                          {caseItem.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600">Case ID: {caseItem.id}</p>
                      <p className="text-sm text-slate-600">Patient: {caseItem.patient_name}</p>
                      {caseItem.final_bill_amount && (
                        <p className="text-lg font-semibold text-slate-800 mt-2">
                          Amount: ₹{caseItem.final_bill_amount.toLocaleString()}
                        </p>
                      )}
                    </div>
                    <Button
                      className="bg-teal-700 hover:bg-teal-800"
                      onClick={() => {
                        setSelectedCase(caseItem);
                        setDisbursementAmount(caseItem.final_bill_amount?.toString() || "");
                        setShowDisbursementDialog(true);
                      }}
                      data-testid={`disburse-btn-${caseItem.id}`}
                    >
                      <DollarSign className="h-4 w-4 mr-2" />
                      Disburse
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 border border-slate-100 shadow-sm">
          <h2 className="text-xl font-semibold mb-4 text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>Settlement Queue</h2>
          {settlementQueue.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="h-16 w-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No pending settlements</p>
            </div>
          ) : (
            <div className="space-y-4">
              {settlementQueue.map((caseItem) => (
                <Card key={caseItem.id} className="p-4 border border-slate-200" data-testid={`settlement-case-${caseItem.id}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge className={`${getStatusColor(caseItem.status)} text-xs`}>
                          {caseItem.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600">Case ID: {caseItem.id}</p>
                      <p className="text-sm text-slate-600">Patient: {caseItem.patient_name}</p>
                      {caseItem.final_bill_amount && (
                        <p className="text-lg font-semibold text-slate-800 mt-2">
                          Amount: ₹{caseItem.final_bill_amount.toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => handleSettle(caseItem.id)}
                        disabled={loading}
                        data-testid={`settle-btn-${caseItem.id}`}
                      >
                        Settle
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleGenerateNOC(caseItem.id)}
                        disabled={loading}
                        data-testid={`noc-btn-${caseItem.id}`}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Generate NOC
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Card>

        <Dialog open={showDisbursementDialog} onOpenChange={setShowDisbursementDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Disburse Payment</DialogTitle>
            </DialogHeader>
            {selectedCase && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-slate-600">Case ID: {selectedCase.id}</p>
                  <p className="text-sm text-slate-600">Patient: {selectedCase.patient_name}</p>
                </div>
                <div>
                  <Label htmlFor="amount">Disbursement Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    data-testid="disbursement-amount-input"
                    value={disbursementAmount}
                    onChange={(e) => setDisbursementAmount(e.target.value)}
                  />
                </div>
                <Button
                  className="w-full bg-teal-700 hover:bg-teal-800"
                  onClick={handleDisburse}
                  disabled={loading}
                  data-testid="confirm-disburse-btn"
                >
                  {loading ? "Processing..." : "Confirm Disbursement"}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}