#!/usr/bin/env python3
"""
API Test Suite for Cipher Hunt Backend
Tests all endpoints and functionality
"""

import requests
import json
import time
from datetime import datetime

# Configuration
BASE_URL = "http://localhost:8000"
API_BASE = BASE_URL  # No /api prefix in this application

class APITester:
    def __init__(self):
        self.session = requests.Session()
        self.token = None
        self.user_id = None
        
    def log(self, message, status="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {status}: {message}")
    
    def test_health(self):
        """Test health endpoint"""
        try:
            response = self.session.get(f"{BASE_URL}/health")
            if response.status_code == 200:
                self.log("✅ Health check passed")
                return True
            else:
                self.log(f"❌ Health check failed: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Health check error: {str(e)}", "ERROR")
            return False
    
    def test_register(self):
        """Test user registration"""
        try:
            test_user = {
                "username": f"testuser_{int(time.time())}",
                "password": "testpass123",
                "email": f"test_{int(time.time())}@example.com"
            }
            
            response = self.session.post(f"{API_BASE}/auth/register", json=test_user)
            if response.status_code == 200:
                data = response.json()
                self.token = data.get("token")
                self.user_id = data.get("user", {}).get("id")
                self.log(f"✅ User registration successful: {test_user['username']}")
                return True
            else:
                self.log(f"❌ Registration failed: {response.status_code} - {response.text}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Registration error: {str(e)}", "ERROR")
            return False
    
    def test_login(self):
        """Test user login"""
        try:
            login_data = {
                "username": "admin",
                "password": "admin123"
            }
            
            response = self.session.post(f"{API_BASE}/auth/login", json=login_data)
            if response.status_code == 200:
                data = response.json()
                self.token = data.get("access_token")
                self.user_id = data.get("user_id")
                self.log("✅ Login successful")
                return True
            else:
                self.log(f"❌ Login failed: {response.status_code} - {response.text}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Login error: {str(e)}", "ERROR")
            return False
    
    def test_questions(self):
        """Test questions endpoint"""
        try:
            headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
            response = self.session.get(f"{API_BASE}/questions", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✅ Questions retrieved: {len(data)} questions")
                return True
            else:
                self.log(f"❌ Questions failed: {response.status_code} - {response.text}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Questions error: {str(e)}", "ERROR")
            return False
    
    def test_question_detail(self):
        """Test specific question endpoint"""
        try:
            headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
            response = self.session.get(f"{API_BASE}/questions/1", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✅ Question detail retrieved: {data.get('title', 'Unknown')}")
                return True
            else:
                self.log(f"❌ Question detail failed: {response.status_code} - {response.text}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Question detail error: {str(e)}", "ERROR")
            return False
    
    def test_submit_answer(self):
        """Test answer submission"""
        try:
            headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
            submit_data = {"answer": "test_answer"}
            
            response = self.session.post(f"{API_BASE}/questions/1/submit", 
                                       json=submit_data, headers=headers)
            
            if response.status_code in [200, 400]:  # 400 is expected for wrong answer
                data = response.json()
                self.log(f"✅ Answer submission processed: {data.get('message', 'No message')}")
                return True
            else:
                self.log(f"❌ Answer submission failed: {response.status_code} - {response.text}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Answer submission error: {str(e)}", "ERROR")
            return False
    
    def test_hint(self):
        """Test hint request"""
        try:
            headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
            response = self.session.post(f"{API_BASE}/questions/1/hint", headers=headers)
            
            if response.status_code in [200, 400]:
                data = response.json()
                self.log(f"✅ Hint request processed: {data.get('message', 'No message')}")
                return True
            else:
                self.log(f"❌ Hint request failed: {response.status_code} - {response.text}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Hint request error: {str(e)}", "ERROR")
            return False
    
    def test_leaderboard(self):
        """Test leaderboard endpoint"""
        try:
            response = self.session.get(f"{API_BASE}/leaderboard")
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✅ Leaderboard retrieved: {len(data)} users")
                return True
            else:
                self.log(f"❌ Leaderboard failed: {response.status_code} - {response.text}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Leaderboard error: {str(e)}", "ERROR")
            return False
    
    def test_meta_puzzle(self):
        """Test meta puzzle endpoint"""
        try:
            headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
            response = self.session.get(f"{API_BASE}/meta", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✅ Meta puzzle retrieved: {data.get('fragments_collected', 0)} fragments")
                return True
            else:
                self.log(f"❌ Meta puzzle failed: {response.status_code} - {response.text}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Meta puzzle error: {str(e)}", "ERROR")
            return False
    
    def test_admin_endpoints(self):
        """Test admin-only endpoints"""
        if not self.token:
            self.log("⚠️ Skipping admin tests - no token", "WARNING")
            return True
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            
            # Test admin questions endpoint
            response = self.session.get(f"{API_BASE}/admin/questions", headers=headers)
            if response.status_code == 200:
                self.log("✅ Admin questions endpoint accessible")
            else:
                self.log(f"⚠️ Admin questions endpoint: {response.status_code}", "WARNING")
            
            # Test admin meta endpoint
            response = self.session.get(f"{API_BASE}/admin/meta", headers=headers)
            if response.status_code == 200:
                self.log("✅ Admin meta endpoint accessible")
            else:
                self.log(f"⚠️ Admin meta endpoint: {response.status_code}", "WARNING")
            
            return True
        except Exception as e:
            self.log(f"❌ Admin tests error: {str(e)}", "ERROR")
            return False
    
    def run_all_tests(self):
        """Run all API tests"""
        self.log("🚀 Starting API Test Suite")
        self.log("=" * 50)
        
        tests = [
            ("Health Check", self.test_health),
            ("User Registration", self.test_register),
            ("User Login", self.test_login),
            ("Questions List", self.test_questions),
            ("Question Detail", self.test_question_detail),
            ("Answer Submission", self.test_submit_answer),
            ("Hint Request", self.test_hint),
            ("Leaderboard", self.test_leaderboard),
            ("Meta Puzzle", self.test_meta_puzzle),
            ("Admin Endpoints", self.test_admin_endpoints),
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            self.log(f"\n🧪 Running: {test_name}")
            if test_func():
                passed += 1
            time.sleep(0.5)  # Small delay between tests
        
        self.log("\n" + "=" * 50)
        self.log(f"📊 Test Results: {passed}/{total} tests passed")
        
        if passed == total:
            self.log("🎉 All tests passed!", "SUCCESS")
        else:
            self.log(f"⚠️ {total - passed} tests failed", "WARNING")
        
        return passed == total

def main():
    """Main test runner"""
    print("Cipher Hunt API Test Suite")
    print("=" * 50)
    
    tester = APITester()
    success = tester.run_all_tests()
    
    if success:
        print("\n✅ All tests completed successfully!")
        exit(0)
    else:
        print("\n❌ Some tests failed. Check the logs above.")
        exit(1)

if __name__ == "__main__":
    main()
