/* eslint-disable testing-library/no-container */
/* eslint-disable testing-library/no-node-access */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import JobToasts from '../components/JobToasts';

describe('JobToasts', () => {
  const mockOnDismiss = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    delete window.location;
    window.location = { href: '' };
  });

  it('renders nothing when items array is empty', () => {
    const { container } = render(<JobToasts items={[]} onDismiss={mockOnDismiss} />);

    expect(container.querySelector('.fixed')).toBeEmptyDOMElement();
  });

  it('renders single toast with job information', () => {
    const items = [
      {
        job_id: '12345.gadi-pbs',
        user: 'testuser',
        queue: 'normal',
        project: 'proj001',
      },
    ];

    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    expect(screen.getByText('Job is running:')).toBeInTheDocument();
    expect(screen.getByText('12345.gadi-pbs')).toBeInTheDocument();
    expect(screen.getByText(/testuser/)).toBeInTheDocument();
    expect(screen.getByText(/normal/)).toBeInTheDocument();
    expect(screen.getByText(/proj001/)).toBeInTheDocument();
  });

  it('renders multiple toasts', () => {
    const items = [
      { job_id: '111.gadi-pbs', user: 'user1' },
      { job_id: '222.gadi-pbs', user: 'user2' },
      { job_id: '333.gadi-pbs', user: 'user3' },
    ];

    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    expect(screen.getByText('111.gadi-pbs')).toBeInTheDocument();
    expect(screen.getByText('222.gadi-pbs')).toBeInTheDocument();
    expect(screen.getByText('333.gadi-pbs')).toBeInTheDocument();
  });

  it('handles user_id when user is not present', () => {
    const items = [
      {
        job_id: '12345.gadi-pbs',
        user_id: 'user123',
        queue: 'normal',
      },
    ];

    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    expect(screen.getByText(/user123/)).toBeInTheDocument();
  });

  it('navigates to job details page when toast is clicked', async () => {
    const user = userEvent.setup();
    const items = [{ job_id: '12345.gadi-pbs' }];

    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    const toast = screen.getByText('12345.gadi-pbs').closest('div').parentElement;
    await user.click(toast);

    expect(window.location.href).toBe('/job/12345.gadi-pbs');
  });

  it('encodes special characters in job_id for URL', async () => {
    const user = userEvent.setup();
    const items = [{ job_id: 'test job#123' }];

    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    const toast = screen.getByText('test job#123').closest('div').parentElement;
    await user.click(toast);

    expect(window.location.href).toBe('/job/test%20job%23123');
  });

  it('calls onDismiss when dismiss button is clicked', async () => {
    const user = userEvent.setup();
    const items = [{ job_id: '12345.gadi-pbs' }];

    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    const dismissButton = screen.getByLabelText('Dismiss');
    await user.click(dismissButton);

    expect(mockOnDismiss).toHaveBeenCalledWith('12345.gadi-pbs');
  });

  it('stops propagation when dismiss button is clicked', async () => {
    const user = userEvent.setup();
    const items = [{ job_id: '12345.gadi-pbs' }];

    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    const dismissButton = screen.getByLabelText('Dismiss');
    await user.click(dismissButton);

    // Should not navigate to job details page
    expect(window.location.href).toBe('');
    expect(mockOnDismiss).toHaveBeenCalledWith('12345.gadi-pbs');
  });

  it('renders toast without optional fields', () => {
    const items = [{ job_id: '12345.gadi-pbs' }];

    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    expect(screen.getByText('Job is running:')).toBeInTheDocument();
    expect(screen.getByText('12345.gadi-pbs')).toBeInTheDocument();
    // No user, queue, or project should render empty or missing
  });

  it('displays toast with all optional fields', () => {
    const items = [
      {
        job_id: '12345.gadi-pbs',
        user: 'testuser',
        queue: 'express',
        project: 'myproject',
      },
    ];

    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    // All fields should be present in the toast
    expect(screen.getByText(/testuser/)).toBeInTheDocument();
    expect(screen.getByText(/express/)).toBeInTheDocument();
    expect(screen.getByText(/myproject/)).toBeInTheDocument();
  });

  it('renders info icon', () => {
    const items = [{ job_id: '12345.gadi-pbs' }];
    const { container } = render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    const infoIcon = container.querySelector('svg.text-blue-600');
    expect(infoIcon).toBeInTheDocument();
  });

  it('renders close icon in dismiss button', () => {
    const items = [{ job_id: '12345.gadi-pbs' }];
    render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    const dismissButton = screen.getByLabelText('Dismiss');
    const closeIcon = dismissButton.querySelector('svg');
    expect(closeIcon).toBeInTheDocument();
  });

  it('applies fixed positioning at bottom-right', () => {
    const items = [{ job_id: '12345.gadi-pbs' }];
    const { container } = render(<JobToasts items={items} onDismiss={mockOnDismiss} />);

    const toastContainer = container.querySelector('.fixed.bottom-4.right-4');
    expect(toastContainer).toBeInTheDocument();
  });

  it('handles missing onDismiss callback gracefully', async () => {
    const user = userEvent.setup();
    const items = [{ job_id: '12345.gadi-pbs' }];

    render(<JobToasts items={items} />);

    const dismissButton = screen.getByLabelText('Dismiss');
    await user.click(dismissButton);

    // Should not throw error
    expect(window.location.href).toBe('');
  });
});
