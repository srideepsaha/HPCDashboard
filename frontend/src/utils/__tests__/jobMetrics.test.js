import {
  formatBytes,
  calculateCpuEfficiency,
  calculateMemoryUsage,
  clampPercent,
  derivePercentsFromRecord,
  withDerivedPercents,
  computeAverages,
  processTimeSeriesData,
  getEfficiencyColorClass,
  formatWalltime,
} from '../jobMetrics';

describe('jobMetrics utilities', () => {
  describe('formatBytes', () => {
    it('returns `0 B` for zero bytes', () => {
      expect(formatBytes(0)).toBe('0 B');
    });

    it('formats values with two decimal places and units', () => {
      expect(formatBytes(1024)).toBe('1.00 KB');
      expect(formatBytes(1536)).toBe('1.50 KB');
      expect(formatBytes(5 * 1024 * 1024)).toBe('5.00 MB');
    });
  });

  describe('calculateCpuEfficiency', () => {
    it('returns the normalized percentage for provided inputs', () => {
      expect(calculateCpuEfficiency(200, 2)).toBe(100);
    });
  });

  describe('calculateMemoryUsage', () => {
    it('returns the rss/booked memory percentage', () => {
      expect(calculateMemoryUsage(512, 1024)).toBe(50);
    });
  });

  describe('clampPercent', () => {
    it('clamps negative and exceeding values to [0, 100]', () => {
      expect(clampPercent(-10)).toBe(0);
      expect(clampPercent(120)).toBe(100);
    });

    it('returns 0 for non-finite numbers', () => {
      expect(clampPercent(Infinity)).toBe(0);
      expect(clampPercent(NaN)).toBe(0);
    });

    it('returns the original value when already within range', () => {
      expect(clampPercent(42.5)).toBe(42.5);
    });
  });

  describe('derivePercentsFromRecord', () => {
    it('derives cpu and memory percentages from a record and clamps', () => {
      const record = {
        allowed_cpus: [0, 1],
        cpu_pct_sum: 150,
        booked_mem_bytes: 2048,
        rss_bytes_sum: 1024,
      };
      expect(derivePercentsFromRecord(record)).toEqual({ cpu_eff_pct: 75, mem_pct: 50 });
    });

    it('handles records without CPUs or booked memory gracefully', () => {
      const record = {
        allowed_cpus: [],
        cpu_pct_sum: 50,
        booked_mem_bytes: 0,
        rss_bytes_sum: 0,
      };
      expect(derivePercentsFromRecord(record)).toEqual({ cpu_eff_pct: 0, mem_pct: 0 });
    });
  });

  describe('withDerivedPercents', () => {
    it('adds derived fields to each record without mutating input', () => {
      const data = [{ allowed_cpus: [0], cpu_pct_sum: 50, booked_mem_bytes: 1000, rss_bytes_sum: 500 }];
      const result = withDerivedPercents(data);
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({ cpu_eff_pct: expect.any(Number), mem_pct: expect.any(Number) });
      expect(data[0]).not.toHaveProperty('cpu_eff_pct');
    });

    it('returns an empty array for non-array input', () => {
      expect(withDerivedPercents(null)).toEqual([]);
    });
  });

  describe('computeAverages', () => {
    it('returns zero averages for invalid or empty datasets', () => {
      expect(computeAverages(null)).toEqual({ avgCpuEffPct: 0, avgMemPct: 0 });
      expect(computeAverages([])).toEqual({ avgCpuEffPct: 0, avgMemPct: 0 });
    });

    it('calculates averages for derived percentages', () => {
      const data = [
        { allowed_cpus: [0], cpu_pct_sum: 100, booked_mem_bytes: 100, rss_bytes_sum: 50 },
        { allowed_cpus: [0, 1], cpu_pct_sum: 100, booked_mem_bytes: 200, rss_bytes_sum: 200 },
      ];
      const averages = computeAverages(data);
      expect(averages.avgCpuEffPct).toBeGreaterThan(0);
      expect(averages.avgMemPct).toBeGreaterThan(0);
    });
  });

  describe('processTimeSeriesData', () => {
    it('returns an empty array for invalid input and preserves order otherwise', () => {
      expect(processTimeSeriesData(null)).toEqual([]);
      const data = [{ value: 1 }, { value: 2 }];
      expect(processTimeSeriesData(data)).toEqual(data);
      expect(processTimeSeriesData(data)).not.toBe(data);
    });
  });

  describe('getEfficiencyColorClass', () => {
    it('returns green classes for >= 70, yellow for >= 30, red otherwise', () => {
      expect(getEfficiencyColorClass(75)).toContain('green');
      expect(getEfficiencyColorClass(50)).toContain('yellow');
      expect(getEfficiencyColorClass(10)).toContain('red');
    });

    it('uses background prefix when requested', () => {
      expect(getEfficiencyColorClass(80, 'bg')).toContain('bg-green');
    });
  });

  describe('formatWalltime', () => {
    it('formats seconds into HH:MM:SS', () => {
      expect(formatWalltime(3661)).toBe('01:01:01');
      expect(formatWalltime(59)).toBe('00:00:59');
    });
  });
});
