import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import LoginPage from './pages/auth/LoginPage';
import LecturerLoginPage from './pages/auth/LecturerLoginPage';
import AdminLoginPage from './pages/auth/AdminLoginPage';

import StudentLayout from './layouts/StudentLayout';
import StudentHomePage from './pages/student/StudentHomePage';
import SurveyListPage from './pages/student/SurveyListPage';
import SurveyDetailPage from './pages/student/SurveyDetailPage';
import StudentStatsPage from './pages/student/StudentStatsPage';
import StudentProfilePage from './pages/student/StudentProfilePage';
import StudentSupportPage from './pages/student/StudentSupportPage';

import LecturerHomePage from './pages/lecturer/LecturerHomePage';

import AdminLayout from './layouts/AdminLayout';
import DashboardPage from './pages/admin/DashboardPage';
import TrainingDataPage from './pages/admin/TrainingDataPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import EnrollmentImportPage from './pages/admin/EnrollmentImportPage';
import SurveyCampaignPage from './pages/admin/SurveyCampaignPage';
import SurveyProgressPage from './pages/admin/SurveyProgressPage';
import SupportRequestPage from './pages/admin/SupportRequestPage';
import NlpAnalysisPage from './pages/admin/NlpAnalysisPage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Cổng đăng nhập riêng cho SINH VIÊN */}
          <Route path="/login" element={<LoginPage />} />

          {/* Cổng đăng nhập riêng cho GIẢNG VIÊN */}
          <Route path="/giangvien/login" element={<LecturerLoginPage />} />

          {/* Cổng đăng nhập riêng cho QUẢN TRỊ VIÊN */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Vùng bảo vệ cho QUẢN TRỊ VIÊN */}
          <Route element={<ProtectedRoute allowedRoles={['quantrivien']} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin/dashboard" element={<DashboardPage />} />
              <Route path="/admin/training-data" element={<TrainingDataPage />} />
              <Route path="/admin/users" element={<UserManagementPage />} />
              <Route path="/admin/enrollment-import" element={<EnrollmentImportPage />} />
              <Route path="/admin/campaigns" element={<SurveyCampaignPage />} />
              <Route path="/admin/progress" element={<SurveyProgressPage />} />
              <Route path="/admin/nlp-analysis" element={<NlpAnalysisPage />} />
              <Route path="/admin/support-requests" element={<SupportRequestPage />} />
            </Route>
          </Route>

          {/* Vùng bảo vệ cho GIẢNG VIÊN */}
          <Route element={<ProtectedRoute allowedRoles={['giangvien']} />}>
            <Route path="/lecturer/home" element={<LecturerHomePage />} />
          </Route>

          {/* Vùng bảo vệ cho SINH VIÊN */}
          <Route element={<ProtectedRoute allowedRoles={['sinhvien']} />}>
            <Route element={<StudentLayout />}>
              <Route path="/student/home" element={<StudentHomePage />} />
              <Route path="/student/surveys" element={<SurveyListPage />} />
              <Route path="/student/surveys/:madotks/:mahocphan" element={<SurveyDetailPage />} />
              <Route path="/student/stats" element={<StudentStatsPage />} />
              <Route path="/student/profile" element={<StudentProfilePage />} />
              <Route path="/student/support" element={<StudentSupportPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
