import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Documentation from '../Documentation';

describe('Documentation', () => {
  beforeEach(() => {
    // Mock window.location and window.history
    delete window.location;
    window.location = { href: '' };
    window.history.back = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Page Rendering', () => {
    it('renders documentation page with main heading', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /^documentation$/i, level: 1 })).toBeInTheDocument();
      expect(screen.getByText('Learn how to use the HPC Resource Dashboard')).toBeInTheDocument();
    });

    it('renders navigation bar with back and dashboard buttons', () => {
      render(<Documentation />);

      const backButtons = screen.getAllByRole('button', { name: /back/i });
      const dashboardButtons = screen.getAllByRole('button', { name: /dashboard/i });
      
      expect(backButtons.length).toBeGreaterThan(0);
      expect(dashboardButtons.length).toBeGreaterThan(0);
    });

    it('renders footer with copyright information', () => {
      render(<Documentation />);

      expect(screen.getByText(/© 2025 HPC Resource Dashboard/i)).toBeInTheDocument();
      expect(screen.getByText(/all rights reserved/i)).toBeInTheDocument();
    });
  });

  describe('Overview Section', () => {
    it('displays overview section with heading', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /overview/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByText(/comprehensive tool for monitoring and analyzing/i)).toBeInTheDocument();
    });

    it('describes the HPC Resource Dashboard purpose', () => {
      render(<Documentation />);

      expect(screen.getByText(/track CPU efficiency, memory usage/i)).toBeInTheDocument();
    });
  });

  describe('Getting Started Section', () => {
    it('renders getting started section with three steps', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /getting started/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByText(/upload job data/i)).toBeInTheDocument();
      expect(screen.getByText(/choose your method/i)).toBeInTheDocument();
      expect(screen.getByText(/view results/i)).toBeInTheDocument();
    });

    it('displays step numbers for getting started', () => {
      render(<Documentation />);

      const stepNumbers = screen.getAllByText(/^[123]$/);
      expect(stepNumbers).toHaveLength(3);
    });

    it('describes file upload and manual entry options', () => {
      render(<Documentation />);

      expect(screen.getByText(/upload a JSON\/NDJSON log file or manually enter job data/i)).toBeInTheDocument();
    });
  });

  describe('File Upload Guide Section', () => {
    it('renders uploading log files section', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /uploading log files/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByText(/supported formats/i)).toBeInTheDocument();
    });

    it('displays JSON format information', () => {
      render(<Documentation />);

      expect(screen.getByText(/array of job metrics objects/i)).toBeInTheDocument();
      // Check for JSON and NDJSON formats
      const strongElements = screen.getAllByText((content, element) => {
        return element.tagName === 'STRONG' && /JSON:|NDJSON:/.test(content);
      });
      expect(strongElements.length).toBeGreaterThanOrEqual(1);
    });

    it('displays NDJSON format information', () => {
      render(<Documentation />);

      expect(screen.getByText(/NDJSON:/)).toBeInTheDocument();
      expect(screen.getByText(/newline-delimited json/i)).toBeInTheDocument();
    });

    it('displays event marker filtering note', () => {
      render(<Documentation />);

      expect(screen.getByText(/event markers/i)).toBeInTheDocument();
      expect(screen.getByText(/automatically filtered out/i)).toBeInTheDocument();
    });
  });

  describe('Required Fields Section', () => {
    it('renders required data fields section', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /required data fields/i, level: 2 })).toBeInTheDocument();
    });

    it('displays job identification fields', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /job identification/i, level: 3 })).toBeInTheDocument();
      expect(screen.getByText('user_id')).toBeInTheDocument();
      expect(screen.getByText('job_id')).toBeInTheDocument();
      expect(screen.getByText('job_name')).toBeInTheDocument();
      expect(screen.getByText('project')).toBeInTheDocument();
      expect(screen.getByText('queue')).toBeInTheDocument();
    });

    it('displays resource metrics fields', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /resource metrics/i, level: 3 })).toBeInTheDocument();
      expect(screen.getByText('cpu_pct_sum')).toBeInTheDocument();
      expect(screen.getByText('rss_bytes_sum')).toBeInTheDocument();
      expect(screen.getByText('allowed_cpus')).toBeInTheDocument();
      expect(screen.getByText('n_procs')).toBeInTheDocument();
    });
  });

  describe('Understanding Metrics Section', () => {
    it('renders understanding metrics section', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /understanding metrics/i, level: 2 })).toBeInTheDocument();
    });

    it('displays CPU efficiency explanation', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /cpu efficiency/i, level: 3 })).toBeInTheDocument();
      expect(screen.getByText(/how effectively your job uses allocated cpu resources/i)).toBeInTheDocument();
    });

    it('displays CPU efficiency ranges', () => {
      render(<Documentation />);

      expect(screen.getByText(/>70% = Excellent/)).toBeInTheDocument();
      expect(screen.getByText(/40-70% = Good/)).toBeInTheDocument();
      expect(screen.getByText(/<40% = Needs Optimization/)).toBeInTheDocument();
    });

    it('displays memory usage explanation', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /memory usage/i, level: 3 })).toBeInTheDocument();
      expect(screen.getByText(/memory consumption relative to booked memory/i)).toBeInTheDocument();
    });

    it('displays time series charts explanation', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /time series charts/i, level: 3 })).toBeInTheDocument();
      expect(screen.getByText(/visualize how resource usage changes/i)).toBeInTheDocument();
    });
  });

  describe('Key Features Section', () => {
    it('renders key features section', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /key features/i, level: 2 })).toBeInTheDocument();
    });

    it('displays all four key features', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /real-time monitoring/i, level: 3 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /interactive charts/i, level: 3 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /data export/i, level: 3 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /detailed tables/i, level: 3 })).toBeInTheDocument();
    });

    it('describes real-time monitoring feature', () => {
      render(<Documentation />);

      expect(screen.getByText(/track job performance with detailed time-series data/i)).toBeInTheDocument();
    });

    it('describes data export feature', () => {
      render(<Documentation />);

      expect(screen.getByText(/export job data in PDF or CSV formats/i)).toBeInTheDocument();
    });
  });

  describe('Tips Section', () => {
    it('renders tips for best results section', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /tips for best results/i, level: 2 })).toBeInTheDocument();
    });

    it('displays tip about uploading complete log files', () => {
      render(<Documentation />);

      expect(screen.getByText(/upload complete log files/i)).toBeInTheDocument();
      expect(screen.getByText(/partial logs may not show the full picture/i)).toBeInTheDocument();
    });

    it('displays tip about checking CPU efficiency trends', () => {
      render(<Documentation />);

      expect(screen.getByText(/check cpu efficiency trends/i)).toBeInTheDocument();
    });

    it('displays tip about using time series charts', () => {
      render(<Documentation />);

      expect(screen.getByText(/use time series charts/i)).toBeInTheDocument();
    });

    it('displays tip about comparing multiple jobs', () => {
      render(<Documentation />);

      expect(screen.getByText(/compare multiple jobs/i)).toBeInTheDocument();
    });
  });

  describe('Support Section', () => {
    it('renders need help section', () => {
      render(<Documentation />);

      expect(screen.getByRole('heading', { name: /need help\?/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByText(/contact your system administrator/i)).toBeInTheDocument();
    });

    it('displays back to dashboard button in support section', () => {
      render(<Documentation />);

      const dashboardButtons = screen.getAllByRole('button', { name: /dashboard/i });
      // Should have 2: one in nav, one in support section
      expect(dashboardButtons.length).toBeGreaterThanOrEqual(2);
    });

    it('displays view profile button', () => {
      render(<Documentation />);

      expect(screen.getByRole('button', { name: /view profile/i })).toBeInTheDocument();
    });
  });

  describe('Navigation and Interactions', () => {
    it('navigates back when back button is clicked', async () => {
      const user = userEvent.setup();
      render(<Documentation />);

      const backButtons = screen.getAllByRole('button', { name: /back/i });
      // Click the first back button (in the nav bar)
      await user.click(backButtons[0]);

      expect(window.history.back).toHaveBeenCalledTimes(1);
    });

    it('navigates to dashboard when top dashboard button is clicked', async () => {
      const user = userEvent.setup();
      render(<Documentation />);

      const dashboardButtons = screen.getAllByRole('button', { name: /dashboard/i });
      await user.click(dashboardButtons[0]); // Click the top nav button

      expect(window.location.href).toBe('/dashboard');
    });

    it('navigates to dashboard when support section dashboard button is clicked', async () => {
      const user = userEvent.setup();
      render(<Documentation />);

      const dashboardButtons = screen.getAllByRole('button', { name: /dashboard/i });
      // Click the last dashboard button (in support section)
      await user.click(dashboardButtons[dashboardButtons.length - 1]);

      expect(window.location.href).toBe('/dashboard');
    });

    it('navigates to profile when view profile button is clicked', async () => {
      const user = userEvent.setup();
      render(<Documentation />);

      const profileButton = screen.getByRole('button', { name: /view profile/i });
      await user.click(profileButton);

      expect(window.location.href).toBe('/profile');
    });
  });

  describe('Responsive Design Elements', () => {
    it('renders with proper CSS classes for dark mode support', () => {
      const { container } = render(<Documentation />);

      // Check for dark mode classes
      expect(container.querySelector('.dark\\:bg-gray-900')).toBeInTheDocument();
      expect(container.querySelector('.dark\\:text-gray-100')).toBeInTheDocument();
    });

    it('renders sticky navigation bar', () => {
      const { container } = render(<Documentation />);

      const nav = container.querySelector('nav');
      expect(nav).toHaveClass('sticky');
    });
  });

  describe('Content Completeness', () => {
    it('renders all major sections', () => {
      render(<Documentation />);

      // Verify all major section headings are present
      expect(screen.getByRole('heading', { name: /^documentation$/i, level: 1 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /overview/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /getting started/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /uploading log files/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /required data fields/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /understanding metrics/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /key features/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /tips for best results/i, level: 2 })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /need help\?/i, level: 2 })).toBeInTheDocument();
    });

    it('displays SVG icons for visual elements', () => {
      const { container } = render(<Documentation />);

      const svgs = container.querySelectorAll('svg');
      // Should have multiple SVG icons throughout the page
      expect(svgs.length).toBeGreaterThan(10);
    });

    it('renders code examples in formatted blocks', () => {
      const { container } = render(<Documentation />);

      const codeElements = container.querySelectorAll('code');
      // Should have multiple code elements for field names and examples
      expect(codeElements.length).toBeGreaterThan(5);
    });
  });

  describe('Accessibility', () => {
    it('has accessible navigation buttons', () => {
      render(<Documentation />);

      const backButtons = screen.getAllByRole('button', { name: /back/i });
      const dashboardButtons = screen.getAllByRole('button', { name: /dashboard/i });
      
      expect(backButtons.length).toBeGreaterThan(0);
      expect(dashboardButtons.length).toBeGreaterThan(0);
    });

    it('uses semantic HTML structure with proper heading hierarchy', () => {
      render(<Documentation />);

      // Check that h1 exists
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      
      // Check that h2 headings exist
      const h2Headings = screen.getAllByRole('heading', { level: 2 });
      expect(h2Headings.length).toBeGreaterThan(5);
      
      // Check that h3 headings exist
      const h3Headings = screen.getAllByRole('heading', { level: 3 });
      expect(h3Headings.length).toBeGreaterThan(5);
    });

    it('renders main content within a main tag', () => {
      const { container } = render(<Documentation />);

      const main = container.querySelector('main');
      expect(main).toBeInTheDocument();
    });

    it('renders navigation within a nav tag', () => {
      const { container } = render(<Documentation />);

      const nav = container.querySelector('nav');
      expect(nav).toBeInTheDocument();
    });

    it('renders footer within a footer tag', () => {
      const { container } = render(<Documentation />);

      const footer = container.querySelector('footer');
      expect(footer).toBeInTheDocument();
    });
  });
});

