import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import LoginPage from './features/auth/LoginPage';
import DashboardPage from './features/dashboard/DashboardPage';
import ProjectSubtasksPage from './features/subtasks/ProjectSubtasksPage';
import SubtaskDetailPage from './features/subtasks/SubtaskDetailPage';
import GanttPage from './features/gantt/GanttPage';
import MyTasksPage from './features/my-work/MyTasksPage';
import TodosPage from './features/todos/TodosPage';
import SchedulePage from './features/schedule/SchedulePage';
import TemplatesPage from './features/templates/TemplatesPage';
import AdminPage from './features/admin/AdminPage';
import ProfilePage from './features/profile/ProfilePage';
import WorkloadPage from './features/workload/WorkloadPage';
import DocsWikiPage from './features/docs/DocsWikiPage';
import AutomationsPage from './features/automations/AutomationsPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, authReady } = useAuth();
  if (!authReady) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
        Restoring session...
      </div>
    );
  }
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="projects/:projectId/subtasks" element={<ProjectSubtasksPage />} />
          <Route path="projects/:projectId/gantt" element={<GanttPage />} />
          <Route path="subtasks/:subTaskId" element={<SubtaskDetailPage />} />
          <Route path="my-tasks" element={<MyTasksPage />} />
          <Route path="workload" element={<WorkloadPage />} />
          <Route path="docs" element={<DocsWikiPage />} />
          <Route path="automations" element={<AutomationsPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="todos" element={<TodosPage />} />
          <Route path="templates" element={<TemplatesPage />} />
          <Route path="clients" element={<Navigate to="/admin?tab=clients" replace />} />
          <Route path="documents" element={<Navigate to="/admin?tab=documents" replace />} />
          <Route path="admin" element={<AdminPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
