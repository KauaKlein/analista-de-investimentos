

import express from 'express';
import cors from 'cors';
import riRouter from './routes/api.js'; 
import 'dotenv/config';

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json()); 
app.use(cors({ origin: 'http://localhost:5173' })); 
app.use('/api', riRouter); 

app.listen(port, () => {
    console.log(`🚀Back rodando em http://localhost:${port}🚀`);
});