import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Hospital, CheckCircle, XCircle, FileText, LogOut, Clock } from "lucide-react";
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

export default function OpsDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [pendingCases, setPendingCases] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    
    if (!token || !userData) {
      navigate("/login");
      return;
    }
    
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== "ops" && parsedUser.role !== "admin") {
      navigate("/");
      return;
    }
    
    setUser(parsedUser);
    fetchPendingCases(token);
    fetchAuditLogs(token);
  }, [navigate]);

  const fetchPendingCases = async (token) => {
    try {
      const response = await axios.get(`${API}/ops/cases/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingCases(response.data);
    } catch (error) {
      toast.error("Failed to fetch pending cases");
    }
  };

  const fetchAuditLogs = async (token) => {
    try {
      const response = await axios.get(`${API}/ops/audit-logs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAuditLogs(response.data);
    } catch (error) {
      toast.error("Failed to fetch audit logs");
    }
  };

  const handleApprove = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post(`${API}/ops/cases/${selectedCase.id}/approve`, { remarks }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success("Case approved successfully!");
      setShowReviewDialog(false);
      setRemarks("");
      fetchPendingCases(token);
      fetchAuditLogs(token);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to approve case");
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post(`${API}/ops/cases/${selectedCase.id}/reject`, { remarks }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success("Case rejected");
      setShowReviewDialog(false);
      setRemarks("");
      fetchPendingCases(token);
      fetchAuditLogs(token);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to reject case");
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
              <span className="text-slate-600" data-testid="ops-name">{user.name}</span>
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
          <h1 className="text-3xl font-bold text-slate-800 mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Ops Dashboard</h1>
          <p className="text-slate-600">Review and approve/reject cases</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Pending Review</p>
                <p className="text-2xl font-semibold text-slate-800" data-testid="pending-count">
                  {pendingCases.length}
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </Card>
          
          <Card className="p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Total Actions</p>
                <p className="text-2xl font-semibold text-slate-800" data-testid="audit-logs-count">
                  {auditLogs.length}
                </p>
              </div>
              <FileText className="h-8 w-8 text-teal-700" />
            </div>
          </Card>
        </div>

        <Card className="p-6 border border-slate-100 shadow-sm mb-8">
          <h2 className="text-xl font-semibold mb-4 text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>Pending Cases</h2>
          {pendingCases.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="h-16 w-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No pending cases. All caught up!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingCases.map((caseItem) => (
                <Card key={caseItem.id} className="p-4 border border-slate-200" data-testid={`pending-case-${caseItem.id}`}>
                  <div className="flex justify-between items-start">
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
                      {caseItem.documents && caseItem.documents.length > 0 && (
                        <p className="text-sm text-slate-600 mt-2">
                          Documents: {caseItem.documents.length} uploaded
                        </p>
                      )}
                    </div>
                    <Button
                      className="bg-teal-700 hover:bg-teal-800"
                      onClick={() => {
                        setSelectedCase(caseItem);
                        setShowReviewDialog(true);
                      }}
                      data-testid={`review-case-btn-${caseItem.id}`}
                    >
                      Review
                    </Button>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">Submitted: {new Date(caseItem.updated_at).toLocaleString()}</p>
                </Card>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 border border-slate-100 shadow-sm">
          <h2 className="text-xl font-semibold mb-4 text-slate-800" style={{fontFamily: 'Manrope, sans-serif'}}>Audit Logs</h2>
          <div className="space-y-3">
            {auditLogs.slice(0, 10).map((log) => (
              <div key={log.id} className="flex justify-between items-center py-2 border-b border-slate-100" data-testid={`audit-log-${log.id}`}>
                <div>
                  <p className="text-sm font-medium text-slate-800">{log.action}</p>
                  <p className="text-xs text-slate-600">By: {log.approved_by_name}</p>
                  {log.remarks && <p className="text-xs text-slate-600">Remarks: {log.remarks}</p>}
                </div>
                <p className="text-xs text-slate-500">{new Date(log.timestamp).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </Card>

        <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Review Case</DialogTitle>
            </DialogHeader>
            {selectedCase && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-slate-600">Case ID: {selectedCase.id}</p>
                  <p className="text-sm text-slate-600">Patient: {selectedCase.patient_name}</p>
                  <p className="text-sm font-medium text-slate-800 mt-2">
                    Pre-Approved: ₹{selectedCase.pre_approval_limit?.toLocaleString()}
                  </p>
                  {selectedCase.final_bill_amount && (
                    <p className="text-sm font-medium text-slate-800">
                      Final Bill: ₹{selectedCase.final_bill_amount.toLocaleString()}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="remarks">Remarks</Label>
                  <Textarea
                    id="remarks"
                    data-testid="review-remarks-input"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Add your review comments..."
                  />
                </div>
                <div className="flex space-x-2">
                  <Button
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                    onClick={handleApprove}
                    disabled={loading}
                    data-testid="approve-case-btn"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    {loading ? "Processing..." : "Approve"}
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={handleReject}
                    disabled={loading}
                    data-testid="reject-case-btn"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    {loading ? "Processing..." : "Reject"}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}