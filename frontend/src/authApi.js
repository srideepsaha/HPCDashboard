// Simple mock API functions simulating network requests
export function postSignup(payload) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!payload || !payload.email) {
        reject({ message: 'Invalid payload' });
        return;
      }
      // Simulate an already-registered email
      if (payload.email.toLowerCase().includes('exists')) {
        reject({ message: 'Email already registered' });
        return;
      }
      resolve({ ok: true });
    }, 800);
  });
}

export function postSignin(payload) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!payload || !payload.email || !payload.password) {
        reject({ message: 'Invalid credentials' });
        return;
      }
      // Simulate invalid credentials
      if (payload.password === 'wrongpass') {
        reject({ message: 'Invalid email or password' });
        return;
      }
      resolve({ ok: true });
    }, 700);
  });
}

