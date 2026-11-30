import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Layout from "./Layout";

// Shows the app only when signed in; otherwise sends the visitor to the login page
export default function RequireAuth() {
  const { user } = useAuth();
  return user ? <Layout /> : <Navigate to="/login" replace />;
}
