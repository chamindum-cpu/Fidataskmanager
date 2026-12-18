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
import AiAssistantPage from './features/ai-chat/AiAssistantPage';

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

function AdminRoute({ children }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/dashboard" replace />;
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
          <Route path="workload" element={<AdminRoute><WorkloadPage /></AdminRoute>} />
          <Route path="docs" element={<DocsWikiPage />} />
          <Route path="ai-assistant" element={<AiAssistantPage />} />
          <Route path="automations" element={<AdminRoute><AutomationsPage /></AdminRoute>} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="todos" element={<TodosPage />} />
          <Route path="templates" element={<AdminRoute><TemplatesPage /></AdminRoute>} />
          <Route path="clients" element={<AdminRoute><Navigate to="/admin?tab=clients" replace /></AdminRoute>} />
          <Route path="admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
