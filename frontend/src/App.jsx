import { Link, Route, Routes } from "react-router";
import HomePage from "./pages/HomePage";
import CreatePage from "./pages/CreatePage";
import MovieDetailPage from "./pages/MovieDetailPage";

const NotFound = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4">
    <h1 className="text-4xl font-bold">404</h1>
    <p>That page doesn&apos;t exist.</p>
    <Link to="/" className="btn btn-primary">
      Back to Library
    </Link>
  </div>
);

const App = () => {
  return (
    <div data-theme="lemonade">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/create" element={<CreatePage />} />
        <Route path="/movie/:id" element={<MovieDetailPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
};

export default App;
