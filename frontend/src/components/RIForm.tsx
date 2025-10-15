// frontend/src/components/RIForm.tsx

import React, { useState } from 'react';
import axios from 'axios';

// 1. Defina o tipo de dados que você espera receber da API Gemini
interface AnaliseRI {
  resumo_executivo: string;
  analise_balanco_didatica: string;
  analise_indicadores_chave: string;
  conclusao_e_riscos: string;
}

const RIForm: React.FC = () => {
    const [ticker, setTicker] = useState('BBAS3');
    const [file, setFile] = useState<File | null>(null);
    const [experiencia, setExperiencia] = useState('Iniciante');
    const [foco, setFoco] = useState('Rentabilidade');
    
    const [resumo, setResumo] = useState<AnaliseRI | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setResumo(null);

        if (!file || !ticker) {
            setError('Por favor, preencha o Ticker e anexe o PDF.');
            setLoading(false);
            return;
        }

        // 2. Empacota todos os dados, incluindo o arquivo, em FormData
        const formData = new FormData();
        formData.append('ri_pdf', file); // 'ri_pdf' deve corresponder ao nome usado no multer
        formData.append('ticker', ticker);
        formData.append('experiencia', experiencia);
        formData.append('foco', foco);
        // ... adicione 'perguntas' se você adicionar um campo de texto livre

        try {
            // 3. Envia a requisição para a rota do backend Node.js
            const response = await axios.post<AnaliseRI>(
                'http://localhost:3000/api/analisar-iv', // Verifique a porta e a rota
                formData, 
                {
                    headers: {
                        'Content-Type': 'multipart/form-data', // Essencial para envio de arquivos
                    },
                }
            );

            setResumo(response.data); // Armazena o JSON da Gemini
        } catch (err) {
            console.error(err);
            setError('Falha na análise do RI. Tente novamente ou verifique se o backend está rodando.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <h1>Analista de RI Powered by Gemini</h1>
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '10px', marginBottom: '20px' }}>
                <input 
                    type="text" 
                    placeholder="Ticker (ex: BBAS3)" 
                    value={ticker} 
                    onChange={(e) => setTicker(e.target.value)} 
                    required 
                />
                
                <select value={experiencia} onChange={(e) => setExperiencia(e.target.value)}>
                    <option value="Iniciante">Nível Iniciante</option>
                    <option value="Avançado">Nível Avançado</option>
                </select>

                <input 
                    type="file" 
                    accept="application/pdf" 
                    onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)} 
                    required 
                />
                
                <button type="submit" disabled={loading}>
                    {loading ? '🤖 Analisando Documento...' : 'Analisar Relatório com Gemini'}
                </button>
            </form>

            {error && <p style={{ color: 'red', fontWeight: 'bold' }}>{error}</p>}
            
            {/* 4. Componente de Exibição do Relatório */}
            {resumo && <RelatorioDisplay resumo={resumo} ticker={ticker} />}
        </div>
    );
};

// 5. Componente para formatar a saída do JSON
const RelatorioDisplay: React.FC<{ resumo: AnaliseRI, ticker: string }> = ({ resumo, ticker }) => (
    <div className="relatorio-container">
        <h2 className="relatorio-title">
            <span className="icon">📊</span>
            Relatório de Análise RI | {ticker}
        </h2>
        
        {/* Usando uma lista de Destaques ou Cards */}
        <section className="highlights-section">
            <h3>📈 Resumo Executivo (O Mais Importante)</h3>
            <p>{resumo.resumo_executivo}</p>
        </section>

        <section className="card-section">
            <div className="card">
                <h3>💰 Análise de Balanço</h3>
                <p>{resumo.analise_balanco_didatica}</p>
            </div>
            <div className="card">
                <h3>🎯 Indicadores Chave</h3>
                <p>{resumo.analise_indicadores_chave}</p>
            </div>
        </section>

        <section className="risks-section">
            <h3>⚠️ Conclusão e Riscos</h3>
            <p>{resumo.conclusao_e_riscos}</p>
        </section>
        
    </div>
);

export default RIForm;