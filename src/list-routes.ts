import app from './app';
import listEndpoints from 'express-list-endpoints';

const endpoints = listEndpoints(app);

console.log('\n╔════════════════════════════════════════════════════════════╗');
console.log('║          📍 RUTAS DEL PROYECTO GESTOR DE VENTAS           ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

endpoints.forEach((endpoint, index) => {
  const methods = endpoint.methods.join(', ').padEnd(15);
  console.log(`${String(index + 1).padStart(2)}. [${methods}] ${endpoint.path}`);
});

console.log(`\n✓ Total de rutas: ${endpoints.length}\n`);
