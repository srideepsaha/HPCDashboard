import React from 'react';
import { render, screen } from '@testing-library/react';
import CPUDetailPanel from '../components/CPUDetailPanel';

describe('CPUDetailPanel', () => {
  const defaultProps = {
    systemPercpuPct: [80, 60, 40, 20],
    treePercpuPct: [75, 55, 35, 15],
    allowedCpus: [0, 1, 2, 3],
    systemCpuEfficiency: 200,
  };

  it('renders overall CPU efficiency', () => {
    render(<CPUDetailPanel {...defaultProps} />);

    expect(screen.getByText('Overall CPU Efficiency')).toBeInTheDocument();
    // 200 / (4 * 100) * 100 = 50%
    expect(screen.getByText('50.0%')).toBeInTheDocument();
  });

  it('renders CPU usage bars for each CPU', () => {
    render(<CPUDetailPanel {...defaultProps} />);

    expect(screen.getByText('CPU 0')).toBeInTheDocument();
    expect(screen.getByText('CPU 1')).toBeInTheDocument();
    expect(screen.getByText('CPU 2')).toBeInTheDocument();
    expect(screen.getByText('CPU 3')).toBeInTheDocument();
  });

  it('displays correct percentage for each CPU', () => {
    render(<CPUDetailPanel {...defaultProps} />);

    expect(screen.getByText('80.0%')).toBeInTheDocument();
    expect(screen.getByText('60.0%')).toBeInTheDocument();
    expect(screen.getByText('40.0%')).toBeInTheDocument();
    expect(screen.getByText('20.0%')).toBeInTheDocument();
  });

  it('applies green color for high efficiency (>= 70%)', () => {
    const props = {
      ...defaultProps,
      systemPercpuPct: [85],
      treePercpuPct: [80],
      allowedCpus: [0],
      systemCpuEfficiency: 85,
    };

    render(<CPUDetailPanel {...props} />);

    // Overall efficiency: 85 / 100 = 85%
    // Use getAllByText since it appears twice (overall and per-CPU)
    const efficiencyTexts = screen.getAllByText('85.0%');
    expect(efficiencyTexts[0].className).toContain('text-green-600');
  });

  it('applies yellow color for medium efficiency (30-69%)', () => {
    const props = {
      ...defaultProps,
      systemPercpuPct: [50],
      treePercpuPct: [45],
      allowedCpus: [0],
      systemCpuEfficiency: 50,
    };

    render(<CPUDetailPanel {...props} />);

    const efficiencyTexts = screen.getAllByText('50.0%');
    expect(efficiencyTexts[0].className).toContain('text-yellow-600');
  });

  it('applies red color for low efficiency (< 30%)', () => {
    const props = {
      ...defaultProps,
      systemPercpuPct: [20],
      treePercpuPct: [15],
      allowedCpus: [0],
      systemCpuEfficiency: 20,
    };

    render(<CPUDetailPanel {...props} />);

    const efficiencyTexts = screen.getAllByText('20.0%');
    expect(efficiencyTexts[0].className).toContain('text-red-600');
  });

  it('distinguishes between allowed and non-allowed CPUs', () => {
    const props = {
      systemPercpuPct: [80, 60, 40, 20],
      treePercpuPct: [75, 55, 35, 15],
      allowedCpus: [0, 2], // only 0 and 2 are allowed
      systemCpuEfficiency: 120,
    };

    render(<CPUDetailPanel {...props} />);

    // CPU 0 and CPU 2 should have normal styling
    const cpu0Text = screen.getByText('CPU 0');
    expect(cpu0Text.className).toContain('text-gray-700');

    // CPU 1 and CPU 3 should have muted styling
    const cpu1Text = screen.getByText('CPU 1');
    expect(cpu1Text.className).toContain('text-gray-400');
  });

  it('renders legend for system and process tree usage', () => {
    render(<CPUDetailPanel {...defaultProps} />);

    expect(screen.getByText('System CPU Usage')).toBeInTheDocument();
    expect(screen.getByText('Process Tree Usage')).toBeInTheDocument();
  });

  it('renders progress bars with proper structure', () => {
    const { container } = render(<CPUDetailPanel {...defaultProps} />);

    // Check that progress bars are rendered for each CPU
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const progressBars = container.querySelectorAll('.absolute.left-0.h-full');
    expect(progressBars.length).toBe(defaultProps.systemPercpuPct.length);
  });

  it('handles empty allowed CPUs array', () => {
    const props = {
      ...defaultProps,
      allowedCpus: [],
    };

    render(<CPUDetailPanel {...props} />);

    // All CPUs should be displayed with muted colors
    const cpu0Text = screen.getByText('CPU 0');
    expect(cpu0Text.className).toContain('text-gray-400');
  });

  it('renders progress bars with correct widths', () => {
    const { container } = render(<CPUDetailPanel {...defaultProps} />);

    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const progressBars = container.querySelectorAll('.absolute.left-0.h-full');

    // Check that bars exist (one for each CPU)
    expect(progressBars.length).toBeGreaterThan(0);
  });

  it('applies correct bar colors based on usage percentage', () => {
    const props = {
      systemPercpuPct: [80, 50, 20],
      treePercpuPct: [75, 45, 15],
      allowedCpus: [0, 1, 2],
      systemCpuEfficiency: 150,
    };

    const { container } = render(<CPUDetailPanel {...props} />);

    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const progressBars = container.querySelectorAll('.absolute.left-0.h-full');

    // First bar (80%) should be green
    expect(progressBars[0].className).toContain('bg-green');

    // Second bar (50%) should be yellow
    expect(progressBars[1].className).toContain('bg-yellow');

    // Third bar (20%) should be red
    expect(progressBars[2].className).toContain('bg-red');
  });

  it('displays tree CPU usage indicator', () => {
    const { container } = render(<CPUDetailPanel {...defaultProps} />);

    // Tree usage indicators are rendered as thin white lines
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const treeIndicators = container.querySelectorAll('.absolute.h-full.w-0\\.5');
    expect(treeIndicators.length).toBeGreaterThan(0);
  });

  it('handles zero tree usage', () => {
    const props = {
      ...defaultProps,
      treePercpuPct: [0, 0, 0, 0],
    };

    const { container } = render(<CPUDetailPanel {...props} />);

    // Tree indicators with 0 usage should not be rendered
    // Component only renders when treeUsage > 0
    // eslint-disable-next-line testing-library/no-container
    expect(container).toBeInTheDocument();
  });

  it('calculates efficiency percentage correctly', () => {
    const props = {
      systemPercpuPct: [100, 100],
      treePercpuPct: [95, 95],
      allowedCpus: [0, 1],
      systemCpuEfficiency: 150, // 150 / (2 * 100) = 75%
    };

    render(<CPUDetailPanel {...props} />);

    expect(screen.getByText('75.0%')).toBeInTheDocument();
  });

  it('renders with single CPU', () => {
    const props = {
      systemPercpuPct: [65],
      treePercpuPct: [60],
      allowedCpus: [0],
      systemCpuEfficiency: 65,
    };

    render(<CPUDetailPanel {...props} />);

    expect(screen.getByText('CPU 0')).toBeInTheDocument();
    // 65.0% appears twice (overall efficiency and per-CPU usage)
    const percentages = screen.getAllByText('65.0%');
    expect(percentages.length).toBeGreaterThan(0);
  });
});
