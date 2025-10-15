

import express from 'express';
import cors from 'cors';
import riRouter from './routes/api.js'; 
import 'dotenv/config';

const app = express();
const port = process.env.PORT || 3000;

// Middleware para permitir requisições JSON e CORS
app.use(express.json()); 
// Certifique-se que a porta do seu frontend (Vite) está correta aqui (normalmente 5173)
app.use(cors({ origin: 'http://localhost:5173' })); 

// Monta o roteador na base /api
app.use('/api', riRouter); 

app.listen(port, () => {
    console.log(`🚀 Backend rodando em http://localhost:${port}`);
});