export function generateUniqueEmail() {
  return `user_${__VU}_${__ITER}_${Date.now()}@test.com`;
}

export function generateUniqueUsername() {
  const suffix = Math.floor(Math.random() * 1e6);
  // __ITER does not exist in setup().
  const iteration = typeof __ITER === 'undefined' ? 'setup' : __ITER;
  return `k6_${Date.now()}_${__VU}_${iteration}_${suffix}`;
}
