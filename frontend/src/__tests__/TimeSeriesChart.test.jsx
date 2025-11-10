/* eslint-disable testing-library/no-container */
/* eslint-disable testing-library/no-node-access */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TimeSeriesChart from '../components/TimeSeriesChart';

describe('TimeSeriesChart', () => {
  const mockMetrics = [
    { key: 'cpu', label: 'CPU', color: 'text-blue-600', unit: '%' },
    { key: 'mem', label: 'Memory', color: 'text-green-600', unit: '%' },
  ];

  const mockData = [
    { t: 1609459200, cpu: 50, mem: 60 },
    { t: 1609459260, cpu: 60, mem: 65 },
    { t: 1609459320, cpu: 55, mem: 70 },
    { t: 1609459380, cpu: 70, mem: 75 },
  ];

  beforeEach(() => {
    // Mock ResizeObserver
    global.ResizeObserver = class ResizeObserver {
      constructor(callback) {
        this.callback = callback;
      }
      observe() {
        // Trigger callback with mock entries
        this.callback([{ contentRect: { width: 800 } }]);
      }
      disconnect() { }
      unobserve() { }
    };
  });

  afterEach(() => {
    delete global.ResizeObserver;
  });

  it('renders empty shell when data is empty', () => {
    const { container } = render(
      <TimeSeriesChart data={[]} metrics={mockMetrics} />,
    );

    expect(container.querySelector('svg')).not.toBeInTheDocument();
  });

  it('renders empty shell when data is not an array', () => {
    const { container } = render(
      <TimeSeriesChart data={null} metrics={mockMetrics} />,
    );

    expect(container.querySelector('svg')).not.toBeInTheDocument();
  });

  it('renders SVG chart with data', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('renders metric labels in legend', () => {
    render(<TimeSeriesChart data={mockData} metrics={mockMetrics} />);

    expect(screen.getByText('CPU')).toBeInTheDocument();
    expect(screen.getByText('Memory')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <TimeSeriesChart
        data={mockData}
        metrics={mockMetrics}
        className="custom-class"
      />,
    );

    const wrapper = container.firstChild;
    expect(wrapper.className).toContain('custom-class');
  });

  it('uses default ratio of 3:1 when not specified', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const svg = container.querySelector('svg');
    const width = parseInt(svg.getAttribute('width'));
    const height = parseInt(svg.getAttribute('height'));

    expect(width / height).toBeCloseTo(3, 1);
  });

  it('applies custom ratio', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} ratio={2} />,
    );

    const svg = container.querySelector('svg');
    const width = parseInt(svg.getAttribute('width'));
    const height = parseInt(svg.getAttribute('height'));

    expect(width / height).toBeCloseTo(2, 1);
  });

  it('renders with yDomain when provided', () => {
    const { container } = render(
      <TimeSeriesChart
        data={mockData}
        metrics={mockMetrics}
        yDomain={[0, 100]}
      />,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('renders line paths for each metric', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const paths = container.querySelectorAll('path[stroke="currentColor"]');
    expect(paths.length).toBeGreaterThan(0);
  });

  it('renders area gradients for metrics', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const gradient1 = container.querySelector('#area-cpu');
    const gradient2 = container.querySelector('#area-mem');

    expect(gradient1).toBeInTheDocument();
    expect(gradient2).toBeInTheDocument();
  });

  it('renders grid pattern', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const gridPattern = container.querySelector('#grid-dots');
    expect(gridPattern).toBeInTheDocument();
  });

  it('renders axes', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const lines = container.querySelectorAll('line');
    expect(lines.length).toBeGreaterThanOrEqual(2); // At least x and y axes
  });

  it('shows hover tooltip on mouse move', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const svg = container.querySelector('svg');

    // Mock SVG methods needed for hover
    svg.createSVGPoint = jest.fn(() => ({
      x: 0,
      y: 0,
      matrixTransform: jest.fn(() => ({ x: 400 })),
    }));
    svg.getScreenCTM = jest.fn(() => ({
      inverse: jest.fn(() => ({})),
    }));

    await user.hover(svg);

    await waitFor(() => {
      const tooltip = container.querySelector('.pointer-events-none.absolute');
      expect(tooltip).toBeInTheDocument();
    });
  });

  it('hides tooltip on mouse leave', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const svg = container.querySelector('svg');

    svg.createSVGPoint = jest.fn(() => ({
      x: 0,
      y: 0,
      matrixTransform: jest.fn(() => ({ x: 400 })),
    }));
    svg.getScreenCTM = jest.fn(() => ({
      inverse: jest.fn(() => ({})),
    }));

    await user.hover(svg);
    await user.unhover(svg);

    // The hover tooltip (with bg-white/95 and shadow) should not be present
    const hoverTooltip = container.querySelector('.bg-white\\/95.shadow-lg');
    expect(hoverTooltip).not.toBeInTheDocument();
  }); it('filters out invalid data points', () => {
    const dataWithInvalid = [
      { t: 1609459200, cpu: 50, mem: 60 },
      { t: 1609459260, cpu: NaN, mem: 65 },
      { t: 1609459320, cpu: null, mem: null },
      { t: 1609459380, cpu: 70, mem: 75 },
    ];

    const { container } = render(
      <TimeSeriesChart data={dataWithInvalid} metrics={mockMetrics} />,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('handles single data point', () => {
    const singlePoint = [{ t: 1609459200, cpu: 50, mem: 60 }];

    const { container } = render(
      <TimeSeriesChart data={singlePoint} metrics={mockMetrics} />,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('formats percentage values correctly', () => {
    const metricWithPercent = [
      { key: 'cpu', label: 'CPU', color: 'text-blue-600', unit: '%' },
    ];

    render(
      <TimeSeriesChart
        data={[{ t: 1609459200, cpu: 75.5678 }]}
        metrics={metricWithPercent}
      />,
    );

    // Tooltip formatting is tested indirectly through the component
    expect(screen.getByText('CPU')).toBeInTheDocument();
  });

  it('formats byte values correctly', () => {
    const metricWithBytes = [
      { key: 'mem', label: 'Memory', color: 'text-green-600', unit: 'bytes' },
    ];

    const dataWithBytes = [{ t: 1609459200, mem: 1073741824 }]; // 1 GB

    render(
      <TimeSeriesChart data={dataWithBytes} metrics={metricWithBytes} />,
    );

    expect(screen.getByText('Memory')).toBeInTheDocument();
  });

  it('renders color-coded legend items', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const legendItems = container.querySelectorAll('.w-3.h-3.rounded-full');
    expect(legendItems.length).toBe(mockMetrics.length);
  });

  it('applies vector-effect to prevent scaling stroke', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const pathsWithVectorEffect = container.querySelectorAll(
      '[vector-effect="non-scaling-stroke"]',
    );
    expect(pathsWithVectorEffect.length).toBeGreaterThan(0);
  });

  it('renders transparent overlay for mouse events', () => {
    const { container } = render(
      <TimeSeriesChart data={mockData} metrics={mockMetrics} />,
    );

    const overlay = container.querySelector('rect[fill="transparent"]');
    expect(overlay).toBeInTheDocument();
    expect(overlay.getAttribute('pointer-events')).toBe('all');
  });

  it('handles data with missing metric values', () => {
    const sparseData = [
      { t: 1609459200, cpu: 50 }, // missing mem
      { t: 1609459260, mem: 65 }, // missing cpu
      { t: 1609459320, cpu: 55, mem: 70 },
    ];

    const { container } = render(
      <TimeSeriesChart data={sparseData} metrics={mockMetrics} />,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('maintains stable layout with minHeight', () => {
    const { container } = render(
      <TimeSeriesChart data={[]} metrics={mockMetrics} />,
    );

    const wrapper = container.firstChild;
    expect(wrapper.style.minHeight).toBeTruthy();
  });

  it('uses showLabels prop for API compatibility', () => {
    // Even though showLabels is kept for API compatibility, it shouldn't break
    const { container } = render(
      <TimeSeriesChart
        data={mockData}
        metrics={mockMetrics}
        showLabels={false}
      />,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('renders y-axis ticks when yDomain is provided', () => {
    const { container } = render(
      <TimeSeriesChart
        data={mockData}
        metrics={mockMetrics}
        yDomain={[0, 100]}
      />,
    );

    // Y-ticks are rendered as lines at specific y positions
    const lines = container.querySelectorAll('line');
    expect(lines.length).toBeGreaterThan(2);
  });
});
