/* eslint-disable testing-library/no-container */
/* eslint-disable testing-library/no-node-access */
import React from 'react';
import { render, screen } from '@testing-library/react';
import ResourceGauge from '../components/ResourceGauge';

describe('ResourceGauge', () => {
  it('renders gauge with correct percentage', () => {
    render(<ResourceGauge value={75} maxValue={100} label="CPU" />);

    expect(screen.getByText('75.0%')).toBeInTheDocument();
    expect(screen.getByText('CPU')).toBeInTheDocument();
  });

  it('calculates percentage correctly', () => {
    render(<ResourceGauge value={50} maxValue={200} />);

    // 50/200 = 25%
    expect(screen.getByText('25.0%')).toBeInTheDocument();
  });

  it('applies green color for high values (>= 70%)', () => {
    render(<ResourceGauge value={80} maxValue={100} />);

    const percentage = screen.getByText('80.0%');
    expect(percentage.className).toContain('text-green-600');
  });

  it('applies yellow color for medium values (30-69%)', () => {
    render(<ResourceGauge value={50} maxValue={100} />);

    const percentage = screen.getByText('50.0%');
    expect(percentage.className).toContain('text-yellow-500');
  });

  it('applies red color for low values (< 30%)', () => {
    render(<ResourceGauge value={20} maxValue={100} />);

    const percentage = screen.getByText('20.0%');
    expect(percentage.className).toContain('text-red-500');
  });

  it('renders with custom size', () => {
    const { container } = render(<ResourceGauge value={50} maxValue={100} size={200} />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '200');
    expect(svg).toHaveAttribute('height', '200');
  });

  it('renders with default size when not specified', () => {
    const { container } = render(<ResourceGauge value={50} maxValue={100} />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '120');
    expect(svg).toHaveAttribute('height', '120');
  });

  it('renders without label when not provided', () => {
    render(<ResourceGauge value={50} maxValue={100} />);

    expect(screen.getByText('50.0%')).toBeInTheDocument();
    expect(screen.queryByRole('label')).not.toBeInTheDocument();
  });

  it('displays tooltip content via title attribute', () => {
    const { container } = render(
      <ResourceGauge value={75} maxValue={100} tooltipContent="CPU usage details" />,
    );

    const tooltipElement = container.querySelector('[title="CPU usage details"]');
    expect(tooltipElement).toBeInTheDocument();
  });

  it('handles zero value', () => {
    render(<ResourceGauge value={0} maxValue={100} />);

    expect(screen.getByText('0.0%')).toBeInTheDocument();
  });

  it('handles 100% value', () => {
    render(<ResourceGauge value={100} maxValue={100} />);

    expect(screen.getByText('100.0%')).toBeInTheDocument();
  });

  it('renders SVG circles for gauge visualization', () => {
    const { container } = render(<ResourceGauge value={60} maxValue={100} />);

    const circles = container.querySelectorAll('circle');
    expect(circles).toHaveLength(2); // background and progress circles
  });

  it('applies correct stroke width based on size', () => {
    const { container } = render(<ResourceGauge value={50} maxValue={100} size={100} />);

    const circles = container.querySelectorAll('circle');
    // strokeWidth should be size * 0.1 = 10
    circles.forEach((circle) => {
      expect(circle.getAttribute('stroke-width')).toBe('10');
    });
  });
});
