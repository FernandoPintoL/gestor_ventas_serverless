import app from './app-simple';

const PORT = parseInt(process.env.PORT || '8080', 10);

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`✅ SERVIDOR INICIADO (VERSION SIMPLE)`);
  console.log(`${'='.repeat(70)}`);
  console.log(`Puerto: ${PORT}`);
  console.log(`\nPrueba estas URLs:`);
  console.log(`  • http://localhost:${PORT}/health`);
  console.log(`  • http://192.168.100.24:${PORT}/health`);
  console.log(`  • http://192.168.100.24:${PORT}/api/test`);
  console.log(`${'='.repeat(70)}\n`);
});

server.on('error', (error: any) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Puerto ${PORT} ya está en uso`);
  } else {
    console.error('Error:', error.message);
  }
  process.exit(1);
});
