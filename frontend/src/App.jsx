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

import LecturerLayout from './layouts/LecturerLayout';
import LecturerHomePage from './pages/lecturer/LecturerHomePage';
import LecturerCoursesPage from './pages/lecturer/LecturerCoursesPage';
import LecturerResultsPage from './pages/lecturer/LecturerResultsPage';
import LecturerProfilePage from './pages/lecturer/LecturerProfilePage';
import LecturerNotificationDetailPage from './pages/lecturer/LecturerNotificationDetailPage';

import AdminLayout from './layouts/AdminLayout';
import DashboardPage from './pages/admin/DashboardPage';
import FacultyClassPage from './pages/admin/FacultyClassPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import TermCoursePage from './pages/admin/TermCoursePage';
import EnrollmentImportPage from './pages/admin/EnrollmentImportPage';
import QuestionBankPage from './pages/admin/QuestionBankPage';
import SurveyCampaignPage from './pages/admin/SurveyCampaignPage';
import NlpAnalysisPage from './pages/admin/NlpAnalysisPage';
import SupportRequestPage from './pages/admin/SupportRequestPage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/giangvien/login" element={<LecturerLoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Vùng bảo vệ cho QUẢN TRỊ VIÊN */}
          <Route element={<ProtectedRoute allowedRoles={['quantrivien']} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin/dashboard" element={<DashboardPage />} />
              <Route path="/admin/faculties-classes" element={<FacultyClassPage />} />
              <Route path="/admin/users" element={<UserManagementPage />} />
              <Route path="/admin/terms-courses" element={<TermCoursePage />} />
              <Route path="/admin/enrollment-import" element={<EnrollmentImportPage />} />
              <Route path="/admin/question-banks" element={<QuestionBankPage />} />
              <Route path="/admin/campaigns" element={<SurveyCampaignPage />} />
              <Route path="/admin/nlp-analysis" element={<NlpAnalysisPage />} />
              <Route path="/admin/support-requests" element={<SupportRequestPage />} />
            </Route>
          </Route>

          {/* Vùng bảo vệ cho GIẢNG VIÊN */}
          <Route element={<ProtectedRoute allowedRoles={['giangvien']} />}>
            <Route element={<LecturerLayout />}>
              <Route path="/lecturer/home" element={<LecturerHomePage />} />
              <Route path="/lecturer/courses" element={<LecturerCoursesPage />} />
              <Route path="/lecturer/results" element={<LecturerResultsPage />} />
              <Route path="/lecturer/profile" element={<LecturerProfilePage />} />
              <Route path="/lecturer/notifications/:matb" element={<LecturerNotificationDetailPage />} />
            </Route>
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
