import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Documentation from '../Documentation';

describe('Documentation', () => {
  beforeEach(() => {
    delete window.location;
    window.location = { href: '' };
    window.history.back = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders the documentation page with main title', () => {
    render(<Documentation />);
    expect(screen.getByText('Documentation')).toBeInTheDocument();
  });

  it('has a back button that navigates to previous page', async () => {
    const user = userEvent.setup();
    render(<Documentation />);
    const backButton = screen.getAllByRole('button', { name: /back/i })[0];
    await user.click(backButton);
    expect(window.history.back).toHaveBeenCalled();
  });

  it('renders database cleaner section', () => {
    render(<Documentation />);
    expect(screen.getByText('Database Cleaner')).toBeInTheDocument();
    expect(screen.getByText(/automatically maintains data quality/i)).toBeInTheDocument();
  });

  it('renders automatic resource recommendations section', () => {
    render(<Documentation />);
    expect(screen.getByText('Automatic Resource Recommendations')).toBeInTheDocument();
    expect(screen.getByText(/suggests optimized CPU and memory requests/i)).toBeInTheDocument();
  });

  it('renders backend API reference', () => {
    render(<Documentation />);
    expect(screen.getByText('Backend API Reference')).toBeInTheDocument();
  });

  it('renders database operations guide', () => {
    render(<Documentation />);
    expect(screen.getByText('Database Operations Guide')).toBeInTheDocument();
  });

  it('navigates to dashboard when dashboard button clicked', async () => {
    const user = userEvent.setup();
    render(<Documentation />);
    const dashboardButton = screen.getAllByRole('button', { name: /dashboard/i })[0];
    await user.click(dashboardButton);
    expect(window.location.href).toBe('/dashboard');
  });

  it('navigates to profile when view profile button clicked', async () => {
    const user = userEvent.setup();
    render(<Documentation />);
    const profileButton = screen.getByRole('button', { name: /view profile/i });
    await user.click(profileButton);
    expect(window.location.href).toBe('/profile');
  });
});
