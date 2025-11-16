import { postSignup, postSignin } from '../authApi';

describe('authApi helpers', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('postSignup', () => {
    it('resolves when payload contains an email', async () => {
      const promise = postSignup({ email: 'tester@example.com' });
      jest.runAllTimers();
      await expect(promise).resolves.toEqual({ ok: true });
    });

    it('rejects when payload is missing or lacks an email', async () => {
      const promise = postSignup({});
      jest.runAllTimers();
      await expect(promise).rejects.toEqual({ message: 'Invalid payload' });
    });

    it('rejects when email indicates an existing account', async () => {
      const promise = postSignup({ email: 'alreadyExists@example.com' });
      jest.runAllTimers();
      await expect(promise).rejects.toEqual({ message: 'Email already registered' });
    });
  });

  describe('postSignin', () => {
    it('resolves when both email and password are provided', async () => {
      const promise = postSignin({ email: 'user@example.com', password: 'GreatPass1!' });
      jest.runAllTimers();
      await expect(promise).resolves.toEqual({ ok: true });
    });

    it('rejects when email or password is missing', async () => {
      const promise = postSignin({ email: 'user@example.com' });
      jest.runAllTimers();
      await expect(promise).rejects.toEqual({ message: 'Invalid credentials' });
    });

    it('rejects when password is flagged as wrong', async () => {
      const promise = postSignin({ email: 'user@example.com', password: 'wrongpass' });
      jest.runAllTimers();
      await expect(promise).rejects.toEqual({ message: 'Invalid email or password' });
    });
  });
});
