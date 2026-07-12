import express from 'express';

export const loggingMiddleware = (
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) => {
  const startTime = Date.now();
  const { method, url, headers, body } = req;

  // Interceptar res.send y res.json para capturar la respuesta
  const originalSend = res.send;
  const originalJson = res.json;
  let responseBody: any;

  res.send = function (data: any) {
    responseBody = data;
    return originalSend.call(this, data);
  };

  res.json = function (data: any) {
    responseBody = data;
    return originalJson.call(this, data);
  };

  // Cuando la respuesta termine, registrar
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const timestamp = new Date().toISOString();

    console.log('\n' + '='.repeat(80));
    console.log(`📍 [${timestamp}] ${method} ${url}`);
    console.log('='.repeat(80));

    // Headers recibidos (sin mostrar todos los internos)
    const relevantHeaders = {
      authorization: headers.authorization,
      'content-type': headers['content-type'],
      'user-agent': headers['user-agent'],
    };
    console.log('📥 SOLICITUD:');
    console.log('   Headers:', JSON.stringify(relevantHeaders, null, 2));
    if (Object.keys(body || {}).length > 0) {
      console.log('   Body:', JSON.stringify(body, null, 2));
    }

    // Respuesta
    console.log('\n📤 RESPUESTA:');
    console.log('   Status:', res.statusCode);
    if (responseBody) {
      console.log('   Body:', JSON.stringify(responseBody, null, 2));
    }

    console.log(`\n⏱️  Duración: ${duration}ms`);
    console.log('='.repeat(80) + '\n');
  });

  next();
};
