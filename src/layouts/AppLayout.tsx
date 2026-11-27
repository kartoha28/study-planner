import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import './AppLayout.scss';

export const AppLayout: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/tasks');
  };

  return (
    <div className="study-planner">
      <header className="app-header">
        <div className="app-header__container">
          <Link to="/tasks" className="app-header__brand">
            <div className="app-header__logo">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="18" rx="3" />
                <line x1="9" y1="9" x2="15" y2="9" />
                <line x1="9" y1="13" x2="15" y2="13" />
                <line x1="9" y1="17" x2="12" y2="17" />
                <line x1="6" y1="4" x2="6" y2="22" />
              </svg>
            </div>
            <span className="app-header__title">Study Planner</span>
          </Link>

          <nav className="app-nav" aria-label="Головна навігація">
            <NavLink
              to="/tasks"
              className={({ isActive }) =>
                `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`
              }
            >
              Tasks
            </NavLink>

            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`
              }
            >
              Profile
            </NavLink>

            {isAuthenticated && user ? (
              <>
                <span className="app-nav__user">@{user.username}</span>
                <button
                  type="button"
                  className="app-nav__logout-btn"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`
                }
              >
                Login
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="study-planner__main">
        <div className="study-planner__container">
          <Outlet />
        </div>
      </main>

      <footer className="footer">
        <p className="footer__text">Study Planner • Владислав Іванів</p>
      </footer>
    </div>
  );
};
