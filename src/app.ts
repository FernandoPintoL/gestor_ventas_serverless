import express from 'express';
import cors from 'cors';
import { loggingMiddleware } from './middleware/logging.middleware';
import authRoutes from './routes/auth.routes';
import usersRoutes from './routes/users.routes';
import companyRoutes from './routes/company.routes';
import clientRoutes from './routes/client.routes';
import productRoutes from './routes/product.routes';
import supplierRoutes from './routes/supplier.routes';
import purchaseRoutes from './routes/purchase.routes';
import saleRoutes from './routes/sale.routes';
import inventoryRoutes from './routes/inventory.routes';
import { sendError } from './lib/http';

const app = express();

// Configurar CORS para permitir cualquier origen (desarrollo)
const corsOptions = {
  origin: true, // Permitir cualquier origen
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// Middlewares globales
app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(loggingMiddleware);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, data: { status: 'ok' } });
});

// Rutas
app.use('/auth', authRoutes);
app.use('/companies', companyRoutes);
app.use('/usuarios', usersRoutes);
app.use('/clientes', clientRoutes);
app.use('/productos', productRoutes);
app.use('/proveedores', supplierRoutes);
app.use('/compras', purchaseRoutes);
app.use('/ventas', saleRoutes);
app.use('/inventario', inventoryRoutes);

// 404
app.use((req, res) => {
  sendError(res, 404, 'Endpoint no encontrado');
});

// Error handler global
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err);
  sendError(res, 500, 'Error interno del servidor');
});

export default app;
