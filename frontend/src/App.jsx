import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Register from "./pages/Register";
import LogIn from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import BusinessWorkspace from "./pages/BusinessWorkspace";

// Security guard for frontend pages: redirects to /login if user isn't logged in
const ProtectedRoutes =({ children }) => {
  const {user, loading} = useAuth();

  if(loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading...</div>;
  }
  return user ? children : <Navigate to="/login" />;
};

// Redirects already-logged-in users away from Login/Register straight to /dashboard
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading...</div>;
  }

  return !user ? children : <Navigate to="/dashboard" />;
};


function App() {
  return(
    <AuthProvider>
      <BrowserRouter>
      <Routes>
        <Route path= "/" element={<Navigate to="/dashboard" />} />
        <Route
        path= "/register"
        element={
          <PublicRoute>
            <Register />
            </PublicRoute>
         }
      />
      <Route
      path= "/login"
      element={
        <PublicRoute>
          <LogIn />
        </PublicRoute>
      }
    />
    <Route
    path="/dashboard"
    element={
      <ProtectedRoutes>
        <Dashboard />
      </ProtectedRoutes>
    }
    
        />
        <Route
        path="/business/:businessId"
        element={
          <ProtectedRoutes>
            <BusinessWorkspace />
          </ProtectedRoutes>
         }
       />
       </Routes>
      </BrowserRouter>
    </AuthProvider>

  );
}

export default App;
