import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./AuthContext";
import { ToastProvider } from "./components/Toast";
import RequireAuth from "./components/RequireAuth";
import LoginPage from "./pages/LoginPage";
import ContactsPage from "./pages/ContactsPage";
import GroupsPage from "./pages/GroupsPage";
import ImportPage from "./pages/ImportPage";
import TimelinePage from "./pages/TimelinePage";
import ArchitecturePage from "./pages/ArchitecturePage";

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route index element={<Navigate to="/contacts" replace />} />
            <Route path="contacts" element={<ContactsPage />} />
            <Route path="groups" element={<GroupsPage />} />
            <Route path="import" element={<ImportPage />} />
            <Route path="timeline" element={<TimelinePage />} />
            <Route path="architecture" element={<ArchitecturePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/contacts" replace />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}
