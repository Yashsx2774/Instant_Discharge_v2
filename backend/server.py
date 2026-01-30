from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.encoders import jsonable_encoder
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

SECRET_KEY = os.environ.get('JWT_SECRET', 'medscred-secret-key-2025')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

UPLOAD_DIR = Path("/app/backend/uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

def clean_mongo_doc(doc):
    """Remove MongoDB ObjectId and other non-serializable fields"""
    if doc is None:
        return None
    if isinstance(doc, list):
        return [clean_mongo_doc(item) for item in doc]
    if isinstance(doc, dict):
        cleaned = {}
        for key, value in doc.items():
            if key == "_id":
                continue
            if isinstance(value, ObjectId):
                cleaned[key] = str(value)
            elif isinstance(value, (dict, list)):
                cleaned[key] = clean_mongo_doc(value)
            else:
                cleaned[key] = value
        return cleaned
    return doc

class UserRole:
    PATIENT = "patient"
    HOSPITAL = "hospital"
    OPS = "ops"
    FINANCE = "finance"
    ADMIN = "admin"

class CaseStatus:
    REGISTERED = "REGISTERED"
    KYC_PENDING = "KYC_PENDING"
    PRE_APPROVED = "PRE_APPROVED"
    PRE_AUTH_SUBMITTED = "PRE_AUTH_SUBMITTED"
    FINAL_AUTH_SUBMITTED = "FINAL_AUTH_SUBMITTED"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    DISBURSED = "DISBURSED"
    AUDIT_PENDING = "AUDIT_PENDING"
    SETTLED = "SETTLED"
    NOC_ISSUED = "NOC_ISSUED"

class DocumentType:
    KYC = "KYC"
    PRE_AUTH = "PRE_AUTH"
    FINAL_BILL = "FINAL_BILL"
    DISCHARGE_SUMMARY = "DISCHARGE_SUMMARY"
    NOC = "NOC"

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return clean_mongo_doc(user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    mobile: str
    role: str
    hospital_id: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    mobile: str
    role: str
    kyc_status: Optional[str] = None
    cibil_score: Optional[int] = None
    hospital_id: Optional[str] = None
    created_at: str

class CaseResponse(BaseModel):
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    hospital_id: Optional[str] = None
    hospital_name: Optional[str] = None
    status: str
    pre_approval_limit: Optional[float] = None
    final_bill_amount: Optional[float] = None
    created_at: str
    updated_at: str

class CreateCaseRequest(BaseModel):
    patient_email: str
    notes: Optional[str] = None

class ApprovalRequest(BaseModel):
    remarks: Optional[str] = None

class DisbursementRequest(BaseModel):
    amount: float

@api_router.post("/auth/register")
async def register(req: RegisterRequest):
    existing_user = await db.users.find_one({"email": req.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": req.email,
        "password": hash_password(req.password),
        "name": req.name,
        "mobile": req.mobile,
        "role": req.role,
        "kyc_status": "pending" if req.role == UserRole.PATIENT else None,
        "cibil_score": None,
        "hospital_id": req.hospital_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    access_token = create_access_token(data={"sub": user_id, "role": req.role})
    clean_user = clean_mongo_doc(user_doc)
    return {"access_token": access_token, "token_type": "bearer", "user": {k: v for k, v in clean_user.items() if k != "password"}}

@api_router.post("/auth/login")
async def login(req: LoginRequest):
    user = await db.users.find_one({"email": req.email})
    if not user or not verify_password(req.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    access_token = create_access_token(data={"sub": user["id"], "role": user["role"]})
    clean_user = clean_mongo_doc(user)
    return {"access_token": access_token, "token_type": "bearer", "user": {k: v for k, v in clean_user.items() if k != "password"}}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {k: v for k, v in current_user.items() if k != "password"}

@api_router.post("/patients/kyc-upload")
async def upload_kyc(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can upload KYC")
    
    file_path = UPLOAD_DIR / f"{current_user['id']}_kyc_{file.filename}"
    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)
    
    mock_cibil_score = 750
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"kyc_status": "verified", "cibil_score": mock_cibil_score}}
    )
    
    doc_id = str(uuid.uuid4())
    doc = {
        "id": doc_id,
        "user_id": current_user["id"],
        "type": DocumentType.KYC,
        "file_path": str(file_path),
        "verified": True,
        "uploaded_at": datetime.now(timezone.utc).isoformat()
    }
    await db.documents.insert_one(doc)
    
    return {"message": "KYC uploaded successfully", "cibil_score": mock_cibil_score, "kyc_status": "verified"}

@api_router.get("/patients/cases")
async def get_patient_cases(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Access denied")
    
    cases = await db.cases.find({"patient_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    
    for case in cases:
        if case.get("hospital_id"):
            hospital = await db.hospitals.find_one({"id": case["hospital_id"]}, {"_id": 0})
            if hospital:
                case["hospital_name"] = hospital["name"]
    
    return cases

@api_router.get("/patients/cases/{case_id}")
async def get_patient_case(case_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Access denied")
    
    case = await db.cases.find_one({"id": case_id, "patient_id": current_user["id"]}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    documents = await db.documents.find({"case_id": case_id}, {"_id": 0}).to_list(100)
    approvals = await db.approvals.find({"case_id": case_id}, {"_id": 0}).to_list(100)
    
    case["documents"] = documents
    case["approvals"] = approvals
    
    return case

@api_router.get("/hospitals/patients/search")
async def search_patients(email: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.HOSPITAL:
        raise HTTPException(status_code=403, detail="Access denied")
    
    patient = await db.users.find_one({"email": email, "role": UserRole.PATIENT}, {"_id": 0, "password": 0})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    return patient

@api_router.post("/hospitals/cases")
async def create_case(req: CreateCaseRequest, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.HOSPITAL:
        raise HTTPException(status_code=403, detail="Access denied")
    
    patient = await db.users.find_one({"email": req.patient_email, "role": UserRole.PATIENT}, {"_id": 0})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    if patient.get("kyc_status") != "verified":
        raise HTTPException(status_code=400, detail="Patient KYC not verified")
    
    cibil_score = patient.get("cibil_score", 0)
    pre_approval_limit = 0
    if cibil_score >= 700:
        pre_approval_limit = 500000
    elif cibil_score >= 650:
        pre_approval_limit = 300000
    elif cibil_score >= 600:
        pre_approval_limit = 150000
    
    case_id = str(uuid.uuid4())
    case_doc = {
        "id": case_id,
        "patient_id": patient["id"],
        "patient_name": patient["name"],
        "hospital_id": current_user.get("hospital_id"),
        "status": CaseStatus.PRE_APPROVED if pre_approval_limit > 0 else CaseStatus.REGISTERED,
        "pre_approval_limit": pre_approval_limit,
        "final_bill_amount": None,
        "notes": req.notes,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.cases.insert_one(case_doc)
    
    return case_doc

@api_router.post("/hospitals/cases/{case_id}/documents")
async def upload_case_document(
    case_id: str,
    doc_type: str = Form(...),
    amount: Optional[float] = Form(None),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != UserRole.HOSPITAL:
        raise HTTPException(status_code=403, detail="Access denied")
    
    case = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    file_path = UPLOAD_DIR / f"{case_id}_{doc_type}_{file.filename}"
    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)
    
    doc_id = str(uuid.uuid4())
    doc = {
        "id": doc_id,
        "case_id": case_id,
        "type": doc_type,
        "file_path": str(file_path),
        "verified": False,
        "uploaded_by": current_user["id"],
        "uploaded_at": datetime.now(timezone.utc).isoformat()
    }
    await db.documents.insert_one(doc)
    
    new_status = case["status"]
    if doc_type == DocumentType.PRE_AUTH:
        new_status = CaseStatus.PRE_AUTH_SUBMITTED
    elif doc_type == DocumentType.FINAL_BILL:
        new_status = CaseStatus.FINAL_AUTH_SUBMITTED
        if amount:
            await db.cases.update_one({"id": case_id}, {"$set": {"final_bill_amount": amount}})
    
    await db.cases.update_one(
        {"id": case_id},
        {"$set": {"status": new_status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Document uploaded successfully", "document": doc}

@api_router.get("/hospitals/cases")
async def get_hospital_cases(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.HOSPITAL:
        raise HTTPException(status_code=403, detail="Access denied")
    
    cases = await db.cases.find({"hospital_id": current_user.get("hospital_id")}, {"_id": 0}).to_list(1000)
    return cases

@api_router.get("/hospitals/cases/{case_id}")
async def get_hospital_case(case_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.HOSPITAL:
        raise HTTPException(status_code=403, detail="Access denied")
    
    case = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    documents = await db.documents.find({"case_id": case_id}, {"_id": 0}).to_list(100)
    case["documents"] = documents
    
    return case

@api_router.get("/ops/cases/pending")
async def get_pending_cases(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.OPS, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    cases = await db.cases.find(
        {"status": {"$in": [CaseStatus.PRE_AUTH_SUBMITTED, CaseStatus.FINAL_AUTH_SUBMITTED]}},
        {"_id": 0}
    ).to_list(1000)
    
    for case in cases:
        documents = await db.documents.find({"case_id": case["id"]}, {"_id": 0}).to_list(100)
        case["documents"] = documents
    
    return cases

@api_router.post("/ops/cases/{case_id}/approve")
async def approve_case(case_id: str, req: ApprovalRequest, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.OPS, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    case = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    await db.cases.update_one(
        {"id": case_id},
        {"$set": {"status": CaseStatus.APPROVED, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    approval_id = str(uuid.uuid4())
    approval = {
        "id": approval_id,
        "case_id": case_id,
        "action": "APPROVED",
        "approved_by": current_user["id"],
        "approved_by_name": current_user["name"],
        "remarks": req.remarks,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.approvals.insert_one(approval)
    
    return {"message": "Case approved successfully", "approval": approval}

@api_router.post("/ops/cases/{case_id}/reject")
async def reject_case(case_id: str, req: ApprovalRequest, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.OPS, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    case = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    await db.cases.update_one(
        {"id": case_id},
        {"$set": {"status": CaseStatus.REJECTED, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    approval_id = str(uuid.uuid4())
    approval = {
        "id": approval_id,
        "case_id": case_id,
        "action": "REJECTED",
        "approved_by": current_user["id"],
        "approved_by_name": current_user["name"],
        "remarks": req.remarks,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.approvals.insert_one(approval)
    
    return {"message": "Case rejected", "approval": approval}

@api_router.get("/ops/audit-logs")
async def get_audit_logs(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.OPS, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    approvals = await db.approvals.find({}, {"_id": 0}).sort("timestamp", -1).to_list(1000)
    return approvals

@api_router.get("/finance/cases/disbursement-queue")
async def get_disbursement_queue(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.FINANCE, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    cases = await db.cases.find(
        {"status": CaseStatus.APPROVED},
        {"_id": 0}
    ).to_list(1000)
    
    return cases

@api_router.post("/finance/cases/{case_id}/disburse")
async def disburse_payment(case_id: str, req: DisbursementRequest, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.FINANCE, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    case = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    await db.cases.update_one(
        {"id": case_id},
        {"$set": {"status": CaseStatus.DISBURSED, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    payment_id = str(uuid.uuid4())
    payment = {
        "id": payment_id,
        "case_id": case_id,
        "hospital_amount": req.amount,
        "disbursement_status": "COMPLETED",
        "repayment_status": "PENDING",
        "disbursed_by": current_user["id"],
        "disbursed_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payments.insert_one(payment)
    
    return {"message": "Payment disbursed successfully", "payment": payment}

@api_router.get("/finance/cases/settlement-queue")
async def get_settlement_queue(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.FINANCE, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    cases = await db.cases.find(
        {"status": CaseStatus.DISBURSED},
        {"_id": 0}
    ).to_list(1000)
    
    return cases

@api_router.post("/finance/cases/{case_id}/settle")
async def settle_case(case_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.FINANCE, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    case = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    await db.cases.update_one(
        {"id": case_id},
        {"$set": {"status": CaseStatus.SETTLED, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    await db.payments.update_one(
        {"case_id": case_id},
        {"$set": {"repayment_status": "COMPLETED"}}
    )
    
    return {"message": "Case settled successfully"}

@api_router.post("/finance/cases/{case_id}/noc")
async def generate_noc(case_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.FINANCE, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    case = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    await db.cases.update_one(
        {"id": case_id},
        {"$set": {"status": CaseStatus.NOC_ISSUED, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    noc_content = f"""NO OBJECTION CERTIFICATE

Case ID: {case_id}
Patient: {case.get('patient_name', 'N/A')}
Date: {datetime.now(timezone.utc).strftime('%Y-%m-%d')}

This is to certify that all dues have been cleared and no objection is raised.

MedsCred Finance Team
"""
    
    noc_path = UPLOAD_DIR / f"{case_id}_noc.txt"
    with open(noc_path, "w") as f:
        f.write(noc_content)
    
    doc_id = str(uuid.uuid4())
    doc = {
        "id": doc_id,
        "case_id": case_id,
        "type": DocumentType.NOC,
        "file_path": str(noc_path),
        "verified": True,
        "uploaded_at": datetime.now(timezone.utc).isoformat()
    }
    await db.documents.insert_one(doc)
    
    return {"message": "NOC generated successfully", "document": doc}

@api_router.get("/patients/noc/{case_id}")
async def get_noc(case_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Access denied")
    
    case = await db.cases.find_one({"id": case_id, "patient_id": current_user["id"]}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    noc_doc = await db.documents.find_one({"case_id": case_id, "type": DocumentType.NOC}, {"_id": 0})
    if not noc_doc:
        raise HTTPException(status_code=404, detail="NOC not available")
    
    return noc_doc

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()