import app from './app';
import os from 'os';

const PORT = parseInt(process.env.PORT || '8080', 10);

// Función para obtener IP local
function getLocalIPs(): string[] {
  const interfaces = os.networkInterfaces();
  const ips: string[] = [];

  for (const name of Object.keys(interfaces)) {
    const iface = interfaces[name];
    if (iface) {
      for (const addr of iface) {
        if (addr.family === 'IPv4' && !addr.internal) {
          ips.push(addr.address);
        }
      }
    }
  }
  return ips;
}

// Para desarrollo local - SIEMPRE escuchar en todas las interfaces
const NODE_ENV = process.env.NODE_ENV || 'development';

// Solo iniciar servidor en desarrollo local (cuando se ejecuta directamente)
if (require.main === module) {
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`✅ SERVIDOR INICIADO CORRECTAMENTE`);
    console.log(`${'='.repeat(70)}`);
    console.log(`Puerto: ${PORT}`);
    console.log(`Ambiente: ${NODE_ENV}`);
    console.log(`Escuchando en: 0.0.0.0 (todas las interfaces)`);

    console.log(`\n📍 URLs DE PRUEBA:`);
    console.log(`  • Local:     http://localhost:${PORT}/health`);
    console.log(`  • Loopback:  http://127.0.0.1:${PORT}/health`);

    const localIPs = getLocalIPs();
    if (localIPs.length > 0) {
      console.log(`\n📱 DESDE ANDROID/OTRO DISPOSITIVO:`);
      localIPs.forEach((ip) => {
        console.log(`  • http://${ip}:${PORT}/health  ✨ USAR ESTA`);
      });
    } else {
      console.log(`\n⚠️  No se encontró IP local`);
    }

    console.log(`\n${'='.repeat(70)}\n`);
  });

  // Manejo de errores
  server.on('error', (error: any) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`\n❌ Puerto ${PORT} ya está en uso`);
      console.error(`   Ejecuta: netstat -ano | findstr :${PORT}`);
      process.exit(1);
    } else {
      console.error(`\n❌ Error:`, error.message);
      process.exit(1);
    }
  });
}

// Para Google Cloud Functions (no inicia servidor aquí)
export const gestorVentasApi = app;
