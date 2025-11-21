import reportWebVitals from '../reportWebVitals';

jest.mock('web-vitals', () => ({
  getCLS: jest.fn(),
  getFID: jest.fn(),
  getFCP: jest.fn(),
  getLCP: jest.fn(),
  getTTFB: jest.fn(),
}));

const webVitals = require('web-vitals');
const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('reportWebVitals', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('invokes each web-vitals collector when provided a callback', async () => {
    const handler = jest.fn();

    reportWebVitals(handler);
    await flushPromises();

    expect(webVitals.getCLS).toHaveBeenCalledWith(handler);
    expect(webVitals.getFID).toHaveBeenCalledWith(handler);
    expect(webVitals.getFCP).toHaveBeenCalledWith(handler);
    expect(webVitals.getLCP).toHaveBeenCalledWith(handler);
    expect(webVitals.getTTFB).toHaveBeenCalledWith(handler);
  });

  it('does nothing when onPerfEntry is missing or not a function', async () => {
    reportWebVitals();
    await flushPromises();

    expect(webVitals.getCLS).not.toHaveBeenCalled();
    expect(webVitals.getFID).not.toHaveBeenCalled();
  });
});
