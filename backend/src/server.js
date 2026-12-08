const app = require('./app');
const env = require('./config/env');

app.listen(env.port, () => {
  console.log(`G0776 Fresnel Theodolite Backend listening on http://localhost:${env.port}`);
});
