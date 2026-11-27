import React from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import './ProfilePage.scss';

export const ProfilePage: React.FC = () => {
  const { user, token, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  if (!user) {
    return null;
  }

  return (
    <div className="profile-page">
      <section className="profile-page__card" aria-label="Профіль користувача">
        <div className="profile-page__header">
          <div className="profile-page__user-info">
            {user.image && (
              <img
                src={user.image}
                alt={user.username}
                className="profile-page__avatar"
              />
            )}
            <div>
              <h1 className="profile-page__title">
                {user.firstName} {user.lastName}
              </h1>
              <span className="profile-page__username">@{user.username}</span>
            </div>
          </div>

          <span className="profile-page__status-badge">
            {isAuthenticated ? 'Авторизований (Active)' : 'Гість'}
          </span>
        </div>

        <div className="profile-page__details">
          <div className="profile-page__detail-item">
            <span className="profile-page__detail-label">Username</span>
            <span className="profile-page__detail-value">{user.username}</span>
          </div>

          <div className="profile-page__detail-item">
            <span className="profile-page__detail-label">Email</span>
            <span className="profile-page__detail-value">{user.email}</span>
          </div>

          <div className="profile-page__detail-item">
            <span className="profile-page__detail-label">User ID</span>
            <span className="profile-page__detail-value">#{user.id}</span>
          </div>

          <div className="profile-page__detail-item">
            <span className="profile-page__detail-label">Access Token</span>
            <span className="profile-page__detail-value">
              {token ? `${token.slice(0, 18)}...` : 'Відсутній'}
            </span>
          </div>
        </div>

        <div className="profile-page__actions">
          <Link to="/tasks" className="profile-page__tasks-link">
            ← Перейти до завдань
          </Link>

          <button
            type="button"
            className="profile-page__logout-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </section>
    </div>
  );
};
