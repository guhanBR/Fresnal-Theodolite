function logInfo(scope, message) {
  console.log(`[${new Date().toISOString()}] [INFO] [${scope}] ${message}`);
}

function logError(scope, error) {
  console.error(`[${new Date().toISOString()}] [ERROR] [${scope}]`, error?.message || error);
}

module.exports = { logInfo, logError };
