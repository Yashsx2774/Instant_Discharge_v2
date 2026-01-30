import requests
import sys
import json
import os
from datetime import datetime
from pathlib import Path

class MedsCredAPITester:
    def __init__(self, base_url="https://medsapproval.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tokens = {}  # Store tokens for different users
        self.users = {}   # Store user data
        self.cases = {}   # Store case data
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'
        
        if files:
            # Remove Content-Type for multipart/form-data
            headers.pop('Content-Type', None)

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, data=data, files=files, headers=headers)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            
            if success:
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json().get('detail', '')
                    if error_detail:
                        error_msg += f" - {error_detail}"
                except:
                    pass
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration for all roles"""
        print("\n🔍 Testing User Registration...")
        
        # Test Patient Registration
        patient_data = {
            "email": f"patient_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "name": "Test Patient",
            "mobile": "9876543210",
            "role": "patient"
        }
        
        success, response = self.run_test(
            "Patient Registration",
            "POST",
            "auth/register",
            200,
            data=patient_data
        )
        
        if success:
            self.tokens['patient'] = response['access_token']
            self.users['patient'] = response['user']
            self.log_test("Patient Registration", True)
        
        # Test Hospital Registration
        hospital_data = {
            "email": f"hospital_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "name": "Test Hospital Staff",
            "mobile": "9876543211",
            "role": "hospital",
            "hospital_id": "HOSP001"
        }
        
        success, response = self.run_test(
            "Hospital Registration",
            "POST",
            "auth/register",
            200,
            data=hospital_data
        )
        
        if success:
            self.tokens['hospital'] = response['access_token']
            self.users['hospital'] = response['user']
            self.log_test("Hospital Registration", True)
        
        # Test Ops Registration
        ops_data = {
            "email": f"ops_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "name": "Test Ops Staff",
            "mobile": "9876543212",
            "role": "ops"
        }
        
        success, response = self.run_test(
            "Ops Registration",
            "POST",
            "auth/register",
            200,
            data=ops_data
        )
        
        if success:
            self.tokens['ops'] = response['access_token']
            self.users['ops'] = response['user']
            self.log_test("Ops Registration", True)
        
        # Test Finance Registration
        finance_data = {
            "email": f"finance_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "name": "Test Finance Staff",
            "mobile": "9876543213",
            "role": "finance"
        }
        
        success, response = self.run_test(
            "Finance Registration",
            "POST",
            "auth/register",
            200,
            data=finance_data
        )
        
        if success:
            self.tokens['finance'] = response['access_token']
            self.users['finance'] = response['user']
            self.log_test("Finance Registration", True)

    def test_user_login(self):
        """Test login functionality"""
        print("\n🔍 Testing User Login...")
        
        for role in ['patient', 'hospital', 'ops', 'finance']:
            if role in self.users:
                login_data = {
                    "email": self.users[role]['email'],
                    "password": "TestPass123!"
                }
                
                success, response = self.run_test(
                    f"{role.title()} Login",
                    "POST",
                    "auth/login",
                    200,
                    data=login_data
                )
                
                if success:
                    self.log_test(f"{role.title()} Login", True)

    def test_kyc_upload(self):
        """Test KYC upload for patient"""
        print("\n🔍 Testing KYC Upload...")
        
        if 'patient' not in self.tokens:
            self.log_test("KYC Upload", False, "No patient token available")
            return
        
        # Create a dummy file for testing
        test_file_content = b"Dummy KYC document content"
        
        success, response = self.run_test(
            "KYC Upload",
            "POST",
            "patients/kyc-upload",
            200,
            files={'file': ('kyc_test.pdf', test_file_content, 'application/pdf')},
            token=self.tokens['patient']
        )
        
        if success:
            self.log_test("KYC Upload", True, f"CIBIL Score: {response.get('cibil_score', 'N/A')}")

    def test_case_creation(self):
        """Test case creation by hospital"""
        print("\n🔍 Testing Case Creation...")
        
        if 'hospital' not in self.tokens or 'patient' not in self.users:
            self.log_test("Case Creation", False, "Missing hospital token or patient data")
            return
        
        case_data = {
            "patient_email": self.users['patient']['email'],
            "notes": "Test case for automated testing"
        }
        
        success, response = self.run_test(
            "Case Creation",
            "POST",
            "hospitals/cases",
            200,
            data=case_data,
            token=self.tokens['hospital']
        )
        
        if success:
            self.cases['test_case'] = response
            self.log_test("Case Creation", True, f"Case ID: {response.get('id', 'N/A')}")

    def test_document_upload(self):
        """Test document upload by hospital"""
        print("\n🔍 Testing Document Upload...")
        
        if 'hospital' not in self.tokens or 'test_case' not in self.cases:
            self.log_test("Document Upload", False, "Missing hospital token or case data")
            return
        
        case_id = self.cases['test_case']['id']
        test_file_content = b"Dummy pre-auth document content"
        
        # Test PRE_AUTH upload
        form_data = {
            'doc_type': 'PRE_AUTH'
        }
        
        success, response = self.run_test(
            "PRE_AUTH Document Upload",
            "POST",
            f"hospitals/cases/{case_id}/documents",
            200,
            data=form_data,
            files={'file': ('preauth_test.pdf', test_file_content, 'application/pdf')},
            token=self.tokens['hospital']
        )
        
        if success:
            self.log_test("PRE_AUTH Document Upload", True)
        
        # Test FINAL_BILL upload
        form_data = {
            'doc_type': 'FINAL_BILL',
            'amount': '50000'
        }
        
        success, response = self.run_test(
            "FINAL_BILL Document Upload",
            "POST",
            f"hospitals/cases/{case_id}/documents",
            200,
            data=form_data,
            files={'file': ('finalbill_test.pdf', test_file_content, 'application/pdf')},
            token=self.tokens['hospital']
        )
        
        if success:
            self.log_test("FINAL_BILL Document Upload", True)

    def test_ops_workflow(self):
        """Test ops approval workflow"""
        print("\n🔍 Testing Ops Workflow...")
        
        if 'ops' not in self.tokens:
            self.log_test("Ops Workflow", False, "No ops token available")
            return
        
        # Get pending cases
        success, response = self.run_test(
            "Get Pending Cases",
            "GET",
            "ops/cases/pending",
            200,
            token=self.tokens['ops']
        )
        
        if success:
            self.log_test("Get Pending Cases", True, f"Found {len(response)} pending cases")
            
            # If there are pending cases, approve the first one
            if response and len(response) > 0:
                case_id = response[0]['id']
                approval_data = {
                    "remarks": "Approved by automated test"
                }
                
                success, approve_response = self.run_test(
                    "Approve Case",
                    "POST",
                    f"ops/cases/{case_id}/approve",
                    200,
                    data=approval_data,
                    token=self.tokens['ops']
                )
                
                if success:
                    self.log_test("Approve Case", True)
        
        # Test audit logs
        success, response = self.run_test(
            "Get Audit Logs",
            "GET",
            "ops/audit-logs",
            200,
            token=self.tokens['ops']
        )
        
        if success:
            self.log_test("Get Audit Logs", True, f"Found {len(response)} audit entries")

    def test_finance_workflow(self):
        """Test finance disbursement and settlement workflow"""
        print("\n🔍 Testing Finance Workflow...")
        
        if 'finance' not in self.tokens:
            self.log_test("Finance Workflow", False, "No finance token available")
            return
        
        # Get disbursement queue
        success, response = self.run_test(
            "Get Disbursement Queue",
            "GET",
            "finance/cases/disbursement-queue",
            200,
            token=self.tokens['finance']
        )
        
        if success:
            self.log_test("Get Disbursement Queue", True, f"Found {len(response)} cases for disbursement")
            
            # If there are cases to disburse, disburse the first one
            if response and len(response) > 0:
                case_id = response[0]['id']
                disburse_data = {
                    "amount": 50000
                }
                
                success, disburse_response = self.run_test(
                    "Disburse Payment",
                    "POST",
                    f"finance/cases/{case_id}/disburse",
                    200,
                    data=disburse_data,
                    token=self.tokens['finance']
                )
                
                if success:
                    self.log_test("Disburse Payment", True)
        
        # Get settlement queue
        success, response = self.run_test(
            "Get Settlement Queue",
            "GET",
            "finance/cases/settlement-queue",
            200,
            token=self.tokens['finance']
        )
        
        if success:
            self.log_test("Get Settlement Queue", True, f"Found {len(response)} cases for settlement")
            
            # If there are cases to settle, settle the first one
            if response and len(response) > 0:
                case_id = response[0]['id']
                
                success, settle_response = self.run_test(
                    "Settle Case",
                    "POST",
                    f"finance/cases/{case_id}/settle",
                    200,
                    token=self.tokens['finance']
                )
                
                if success:
                    self.log_test("Settle Case", True)
                
                # Generate NOC
                success, noc_response = self.run_test(
                    "Generate NOC",
                    "POST",
                    f"finance/cases/{case_id}/noc",
                    200,
                    token=self.tokens['finance']
                )
                
                if success:
                    self.log_test("Generate NOC", True)

    def test_patient_dashboard_apis(self):
        """Test patient dashboard APIs"""
        print("\n🔍 Testing Patient Dashboard APIs...")
        
        if 'patient' not in self.tokens:
            self.log_test("Patient Dashboard APIs", False, "No patient token available")
            return
        
        # Get patient cases
        success, response = self.run_test(
            "Get Patient Cases",
            "GET",
            "patients/cases",
            200,
            token=self.tokens['patient']
        )
        
        if success:
            self.log_test("Get Patient Cases", True, f"Found {len(response)} cases")

    def test_hospital_dashboard_apis(self):
        """Test hospital dashboard APIs"""
        print("\n🔍 Testing Hospital Dashboard APIs...")
        
        if 'hospital' not in self.tokens:
            self.log_test("Hospital Dashboard APIs", False, "No hospital token available")
            return
        
        # Search for patient
        if 'patient' in self.users:
            success, response = self.run_test(
                "Search Patient",
                "GET",
                f"hospitals/patients/search?email={self.users['patient']['email']}",
                200,
                token=self.tokens['hospital']
            )
            
            if success:
                self.log_test("Search Patient", True)
        
        # Get hospital cases
        success, response = self.run_test(
            "Get Hospital Cases",
            "GET",
            "hospitals/cases",
            200,
            token=self.tokens['hospital']
        )
        
        if success:
            self.log_test("Get Hospital Cases", True, f"Found {len(response)} cases")

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting MedsCred API Testing...")
        print(f"Testing against: {self.base_url}")
        
        # Test user registration and authentication
        self.test_user_registration()
        self.test_user_login()
        
        # Test patient workflow
        self.test_kyc_upload()
        self.test_patient_dashboard_apis()
        
        # Test hospital workflow
        self.test_case_creation()
        self.test_document_upload()
        self.test_hospital_dashboard_apis()
        
        # Test ops workflow
        self.test_ops_workflow()
        
        # Test finance workflow
        self.test_finance_workflow()
        
        # Print final results
        print(f"\n📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed")
            return 1

def main():
    tester = MedsCredAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())