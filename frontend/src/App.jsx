import { Link, Route, Routes } from "react-router";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import CreatePage from "./pages/CreatePage";
import MovieDetailPage from "./pages/MovieDetailPage";
import AuthPage from "./pages/AuthPage";

const NotFound = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
    <h1 className="text-4xl font-bold">404</h1>
    <p>That page doesn&apos;t exist.</p>
    <Link to="/" className="btn btn-primary">
      Back to Library
    </Link>
  </div>
);

const App = () => {
  return (
    <div className="min-h-screen bg-base-100 text-base-content">
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/create" element={<CreatePage />} />
        <Route path="/movie/:id" element={<MovieDetailPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
};

export default App;
