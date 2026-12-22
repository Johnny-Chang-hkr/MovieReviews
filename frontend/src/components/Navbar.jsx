import { LogOutIcon, PlusIcon, UserIcon } from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "../hooks/useAuth";
import ThemeToggle from "./ThemeToggle";

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <header className="bg-base-300 border-b border-base-content/10">
      <div className="mx-auto max-w-6xl px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="text-2xl sm:text-3xl font-bold text-primary font-mono tracking-tighter">
            Movies Censeo
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            {user ? (
              <>
                <span className="hidden sm:flex items-center gap-1 text-sm opacity-80">
                  <UserIcon className="size-4" />
                  {user.username}
                </span>
                <Link to="/create" className="btn btn-primary">
                  <PlusIcon className="size-5" />
                  <span className="hidden sm:inline">New Review</span>
                </Link>
                <button className="btn btn-ghost btn-circle" onClick={logout} aria-label="Log out">
                  <LogOutIcon className="size-5" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
