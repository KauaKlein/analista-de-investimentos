import express from 'express'; 
import multer from 'multer';
import { GoogleGenAI} from '@google/genai';
import 'dotenv/config';

const router = express.Router();

const InteligenciaArtificial = new GoogleGenAI({
    apiKey: process.env.gemini
});

const uploadPDF = multer({
    storage: multer.memoryStorage()
});

function arquivoGenerativo(buffer, mimeType){
    return {
        inlineData:{
            data: buffer.toString('base64'),
            mimeType,
        },
    };
}

router.post('/analisar_empresa', uploadPDF.single('ri_pdf'), async (req, res) => {
    if (!req.file || !req.body.ticker){
        return res.status(400).json({ error: 'Arquivo PDF e ticker são obrigatórios.' });
    }

    const { ticker, experiencia, foco, perguntas} = req.body;
    const PDF = arquivoGenerativo(req.file.buffer, req.file.mimetype);

    try{
        const promptGerado = 
        `
        Você é um Analista de Investimentos especializado em explicar finanças para investidores. 
        Analise o Relatório de RI anexado para a empresa ${ticker}.
        
        Analise: Cotações, PL, PVP, EBITDA, Margem Líquida, ROE, Dívida/Patrimônio, Dívida/EBITDA.
        
        Nível de Experiência: ${experiencia || 'Iniciante'}
        Foco: ${foco || 'Rentabilidade e Endividamento'}
        Perguntas Adicionais: ${perguntas || 'Nenhuma'}
        
        IMPORTANTE: A resposta deve ser APENAS um JSON válido, sem texto adicional.
        
        Estrutura JSON obrigatória:
        {
          "resumo": {
            "empresa_analisada": "string",
            "periodo_analise": "string",
            "observacao_empresa": "string (opcional)"
          },
          "analise_balanco_didatica": {},
          "analise_indicadores_chave": {},
          "conclusao_rentabilidade": "string",
          "pros_investir": ["string"],
          "contras_e_riscos": ["string"],
          "projecao_futura_pelos_analistas_do_fundo_selecionado": "string",
          "cotacao_e_pvp": "string",
          "conclusao_e_riscos": "string ou objeto"
        }
        `

const response = await InteligenciaArtificial.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [PDF, promptGerado],
            config: {
                responseMimeType: 'application/json',
            }
        });

        const resumoJSON = JSON.parse(response.text.trim());

        res.json(resumoJSON);

    } catch (error) {
        console.error('Erro no processamento Gemini:', error);
        res.status(500).json({ 
            error: 'Erro ao analisar o PDF. Verifique se o arquivo é válido ou tente refinar o prompt.',
            details: (error).message 
        });
    }
});

export default router;