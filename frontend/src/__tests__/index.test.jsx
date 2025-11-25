import React from 'react';

const mockRender = jest.fn();
const mockCreateRoot = jest.fn();
const mockReportWebVitals = jest.fn();

jest.mock('react-dom/client', () => ({
  __esModule: true,
  default: {
    createRoot: mockCreateRoot,
  },
}));

const MockApp = () => null;

jest.mock('../App', () => ({
  __esModule: true,
  default: MockApp,
}));

jest.mock('../reportWebVitals', () => mockReportWebVitals);

describe('frontend entrypoint', () => {
  const originalKey = process.env.REACT_APP_CLERK_PUBLISHABLE_KEY;

  beforeEach(() => {
    document.body.innerHTML = '';
    mockRender.mockReset();
    mockCreateRoot.mockReset();
    mockCreateRoot.mockImplementation(() => ({ render: mockRender }));
    mockReportWebVitals.mockClear();
    process.env.REACT_APP_CLERK_PUBLISHABLE_KEY = originalKey;
  });

  afterAll(() => {
    process.env.REACT_APP_CLERK_PUBLISHABLE_KEY = originalKey;
  });

  it('throws when the Clerk publishable key is missing', () => {
    process.env.REACT_APP_CLERK_PUBLISHABLE_KEY = '';

    expect(() => {
      jest.isolateModules(() => {
        require('../index');
      });
    }).toThrow('Missing REACT_APP_CLERK_PUBLISHABLE_KEY');

    expect(mockCreateRoot).not.toHaveBeenCalled();
  });

  it('initializes React with ClerkProvider and reports web vitals', () => {
    process.env.REACT_APP_CLERK_PUBLISHABLE_KEY = 'pk_test_123';
    document.body.innerHTML = '<div id="root"></div>';

    jest.isolateModules(() => {
      require('../index');
    });

    const rootElement = document.getElementById('root');
    expect(mockCreateRoot).toHaveBeenCalledTimes(1);
    expect(mockCreateRoot).toHaveBeenCalledWith(rootElement);

    expect(mockRender).toHaveBeenCalledTimes(1);
    const renderedTree = mockRender.mock.calls[0][0];
    expect(renderedTree.type).toBe(React.StrictMode);

    const clerkElement = React.Children.only(renderedTree.props.children);
    expect(clerkElement.props).toEqual(
      expect.objectContaining({
        publishableKey: 'pk_test_123',
        signInUrl: '/signin',
        signUpUrl: '/signup',
        forceRedirectUrl: '/dashboard',
      })
    );

    expect(mockReportWebVitals).toHaveBeenCalledTimes(1);
  });
});
