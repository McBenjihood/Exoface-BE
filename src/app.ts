import dotenv from 'dotenv';

const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
dotenv.config({ path: envFile });

import "reflect-metadata"
import api_routes from '@/router/index.js';
import {AppDataSource} from '@/models/datasource.js'
import {RequestLoggerMiddleware} from '@/middleware/middleware.js'
import "@/config/passport.js";

import express from 'express';
import swaggerUi from 'swagger-ui-express';
import fs from 'fs';
import path from 'path';
import cors from "cors";



const app = express();

app.use(cors());
app.use(express.json());

const swaggerDocument = JSON.parse(
    fs.readFileSync(path.join('exoscale-api-openapi-source.json'), 'utf8')
);

swaggerDocument.servers = [
    {
        url: 'http://localhost:4010',
        description: 'Local Prism Mock Server'
    }
];

app.use(RequestLoggerMiddleware);
app.use('/api/exoscale/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/api', api_routes)
AppDataSource.initialize()

app.listen(3000, () => {
    console.log('Server läuft auf Port 3000');
});

