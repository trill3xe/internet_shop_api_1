const baseUrl = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

async function runSmokeTest() {
  const response = await fetch(`${baseUrl}/api/health`);
  const body = await response.json().catch(() => ({}));

  if (!response.ok || body.status !== 'ok' || body.database !== 'connected') {
    throw new Error(`Smoke-тест не пройден: HTTP ${response.status}, ${JSON.stringify(body)}`);
  }

  console.log(`Smoke-тест пройден: ${baseUrl}/api/health`);
}

runSmokeTest().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
