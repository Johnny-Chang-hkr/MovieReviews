import { useState } from "react";
import toast from "react-hot-toast";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "../hooks/useAuth";
import api from "../lib/axios";
import { errorMessage } from "../lib/utils";

const AuthPage = ({ mode }) => {
  const isRegister = mode === "register";
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post(`/auth/${mode}`, { username, password });
      login(res.data.token, res.data.user);
      toast.success(isRegister ? "Account created!" : "Welcome back!");
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const message = error.response?.data?.message;
      toast.error(
        error.response?.status === 409 || error.response?.status === 401
          ? message
          : errorMessage(error, "Something went wrong"),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-md mx-auto card bg-base-200 shadow-xl">
        <form className="card-body" onSubmit={handleSubmit}>
          <h2 className="card-title text-2xl mb-2">{isRegister ? "Create an account" : "Log in"}</h2>

          <div className="form-control mb-2">
            <label className="label" htmlFor="username">
              <span className="label-text font-bold">Username</span>
            </label>
            <input
              id="username"
              type="text"
              required
              minLength={3}
              maxLength={30}
              autoComplete="username"
              className="input input-bordered w-full"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            {isRegister && <span className="text-xs opacity-60 mt-1">Letters, numbers and underscores</span>}
          </div>

          <div className="form-control mb-4">
            <label className="label" htmlFor="password">
              <span className="label-text font-bold">Password</span>
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete={isRegister ? "new-password" : "current-password"}
              className="input input-bordered w-full"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {isRegister && <span className="text-xs opacity-60 mt-1">At least 8 characters</span>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Please wait..." : isRegister ? "Sign up" : "Log in"}
          </button>

          <p className="text-sm text-center mt-4">
            {isRegister ? (
              <>
                Already have an account?{" "}
                <Link to="/login" state={location.state} className="link link-primary">
                  Log in
                </Link>
              </>
            ) : (
              <>
                New here?{" "}
                <Link to="/register" state={location.state} className="link link-primary">
                  Create an account
                </Link>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
};

export default AuthPage;
