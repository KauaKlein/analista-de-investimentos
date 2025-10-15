import express from 'express'; 
import multer from 'multer';
import { GoogleGenAI} from '@google/genai';
import 'dotenv/config';

const router = express.Router();

const InteligenciaArtificial = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const uploadPDF = multer({
    storage: multer.memoryStorage()
});

// buffer representa dados binarios para o arquivo PDF
// multer armazena o arquivo em memoria do NODE
function arquivoGenerativo(buffer, mimeType){
    return {
        inlineData:{
            data: buffer.toString('base64'),
            mimeType,
        },
    };
}

router.post('/analisar-iv', uploadPDF.single('ri_pdf'), async (req, res) => {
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
            Analise Cotações do valor da empresa, PL, PVP, EBITDA, Margem Líquida, ROE, Dívida/Patrimônio, Dívida/EBITDA.
            Explique ao leitor o que cada um faz com um exemplo simples e didatico conforme sua experência a seguir:
            Nível de Experiência do Usuário: ${experiencia || 'Iniciante'}. 
            Foco Principal da Análise: ${foco || 'Rentabilidade e Endividamento'}.
            Perguntas Adicionais: ${perguntas || 'Nenhuma.'}.

            Gere um resumo didático. O resumo deve ser estruturado em Português Brasil e conter 
            as seções: "resumo_executivo", "analise_balanco_didatica", "analise_indicadores_chave", 
            e "conclusao_e_riscos" e ao final do relatorio mostre prós e contras para investir no ${ticker} e qual a projeção futura pelos analista do fundo selecionado.

            ATENÇÃO: A saída deve ser um objeto JSON válido, sem qualquer texto adicional fora do JSON.
        `
    

const response = await InteligenciaArtificial.models.generateContent({
            model: 'gemini-2.5-mini',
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