import React from 'react';
import { Link } from 'react-router';
import './NotFoundPage.scss';

export const NotFoundPage: React.FC = () => {
  return (
    <section className="not-found-page" aria-label="Сторінку не знайдено">
      <div className="not-found-page__code">404</div>
      <h1 className="not-found-page__title">Сторінку не знайдено</h1>
      <p className="not-found-page__subtitle">
        Запитаний маршрут не існує в Study Planner.
      </p>
      <Link to="/tasks" className="not-found-page__link">
        Повернутися до завдань
      </Link>
    </section>
  );
};
