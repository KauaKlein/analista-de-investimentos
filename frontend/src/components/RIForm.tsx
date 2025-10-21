import React, { useState } from "react";
import axios from "axios";
import jsPDF from "jspdf";

interface AnaliseRI {
  resumo?: {
    empresa_analisada?: string;
    observacao_empresa?: string;
    periodo_analise?: string;
    destaques_financeiros_6M25?: {
      receita_liquida?: string;
      ebitda?: string;
      [key: string]: string | undefined;
    };
  };
  analise_balanco_didatica?: any;
  analise_indicadores_chave?: any;
  conclusao_e_riscos?: any;
  conclusao_rentabilidade?: string;
  pros_investir?: string[];
  contras_e_riscos?: string[];
  projecao_futura_pelos_analistas_do_fundo_selecionado?: string;
  cotacao_fundo?: string;
  pros_e_contras?: any;
  pros_investimento?: string[];
  contras_investimento?: string[];
  projecao_futura?: string;
}

const RIForm: React.FC = () => {
  const [ticker, setTicker] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [experiencia, setExperiencia] = useState("Iniciante");
  const [foco, setFoco] = useState("Rentabilidade");
  const [resumo, setResumo] = useState<AnaliseRI | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mostrarRefinamento, setMostrarRefinamento] = useState(false);
  const [perguntasAdicionais, setPerguntasAdicionais] = useState("");
  const [refinando, setRefinando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResumo(null);
    setMostrarRefinamento(false);

    if (files.length === 0 || !ticker) {
      setError("Por favor, preencha o Ticker e anexe pelo menos um PDF.");
      setLoading(false);
      return;
    }

    const formData = new FormData();

    files.forEach((file) => {
      formData.append("ri_pdf", file);
    });
    
    formData.append("ticker", ticker);
    formData.append("experiencia", experiencia);
    formData.append("foco", foco);

    try {
      const response = await axios.post<AnaliseRI>(
        "http://localhost:3000/api/analisar_empresa",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setResumo(response.data);
      setMostrarRefinamento(true);
    } catch (err) {
      console.error(err);
      setError(
        "Falha na análise do RI. Tente novamente ou verifique se o backend está rodando."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRefinarAnalise = async () => {
    if (!perguntasAdicionais.trim()) {
      setError("Por favor, digite sua pergunta ou refinamento desejado.");
      return;
    }

    setRefinando(true);
    setError("");

    const formData = new FormData();
    files.forEach((file) => {
        formData.append("ri_pdf", file); 
    });
    
    formData.append("ticker", ticker);
    formData.append("experiencia", experiencia);
    formData.append("foco", foco);
    formData.append("perguntas", perguntasAdicionais);

    try {
      const response = await axios.post<AnaliseRI>(
        "http://localhost:3000/api/analisar_empresa",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setResumo(response.data);
      setPerguntasAdicionais("");
    } catch (err) {
      console.error(err);
      setError("Falha ao refinar a análise.");
    } finally {
      setRefinando(false);
    }
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    } else {
      setFiles([]);
    }
  };

  const handleDownloadPDF = () => {
    if (!resumo) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const maxWidth = pageWidth - 2 * margin;
    let yPosition = 20;

    const cleanText = (text: string): string => {
      return text
        .replace(/[\u{1F300}-\u{1F9FF}]/gu, "")
        .replace(/[\u{2600}-\u{26FF}]/gu, "")
        .replace(/[\u{2700}-\u{27BF}]/gu, "")
        .replace(/[\u{1F600}-\u{1F64F}]/gu, "")
        .trim();
    };

    const checkPageBreak = (neededSpace: number = 20) => {
      if (yPosition + neededSpace > pageHeight - margin) {
        doc.addPage();
        yPosition = 20;
        return true;
      }
      return false;
    };

    const addText = (
      text: string,
      fontSize: number = 10,
      isBold: boolean = false,
      color: [number, number, number] = [0, 0, 0]
    ) => {
      doc.setFontSize(fontSize);
      doc.setFont("helvetica", isBold ? "bold" : "normal");
      doc.setTextColor(color[0], color[1], color[2]);

      const cleanedText = cleanText(text);
      const lines = doc.splitTextToSize(cleanedText, maxWidth);

      lines.forEach((line: string) => {
        checkPageBreak();
        doc.text(line, margin, yPosition);
        yPosition += fontSize * 0.4 + 3;
      });

      yPosition += 2;
    };

    const processObject = (obj: any, level: number = 0) => {
      if (!obj || typeof obj !== "object") return;

      Object.entries(obj).forEach(([key, value]) => {
        if (value === null || value === undefined) return;

        checkPageBreak(15);

        const indent = "  ".repeat(level);
        const displayKey = key
          .replace(/_/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase());

        if (typeof value === "string") {
          if (value.length > 100) {
            addText(`${indent}${displayKey}:`, 10, true, [0, 102, 204]);
            addText(value, 9, false, [50, 50, 50]);
            yPosition += 3;
          } else {
            addText(`${indent}${displayKey}: ${value}`, 9);
          }
        } else if (Array.isArray(value)) {
          addText(`${indent}${displayKey}:`, 10, true, [0, 102, 204]);
          value.forEach((item: any, idx: number) => {
            if (typeof item === "string") {
              addText(`${indent}  ${idx + 1}. ${item}`, 9);
            } else {
              addText(`${indent}  ${idx + 1}.`, 9, true);
              processObject(item, level + 2);
            }
          });
          yPosition += 3;
        } else if (typeof value === "object") {
          addText(`${indent}${displayKey}:`, 10, true, [0, 102, 204]);
          processObject(value, level + 1);
          yPosition += 2;
        } else {
          addText(`${indent}${displayKey}: ${value}`, 9);
        }
      });
    };

    doc.setFillColor(139, 0, 0);
    doc.rect(0, 0, pageWidth, 35, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.text(`ANALISE DE INVESTIMENTOS`, pageWidth / 2, 15, {
      align: "center",
    });

    doc.setFontSize(16);
    doc.setFont("helvetica", "normal");
    doc.text(`${ticker.toUpperCase()}`, pageWidth / 2, 25, { align: "center" });

    yPosition = 45;

    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(
      `Gerado em: ${new Date().toLocaleString("pt-BR")}`,
      margin,
      yPosition
    );
    yPosition += 10;

    doc.setDrawColor(139, 0, 0);
    doc.setLineWidth(0.5);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 12;

    if (resumo.resumo) {
      doc.setFillColor(240, 240, 240);
      doc.roundedRect(margin - 5, yPosition - 5, maxWidth + 10, 10, 2, 2, "F");

      doc.setTextColor(139, 0, 0);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("RESUMO EXECUTIVO", margin, yPosition + 2);
      yPosition += 10;

      doc.setTextColor(0, 0, 0);
      processObject(resumo.resumo);
      yPosition += 8;
    }

    if (resumo.conclusao_rentabilidade) {
      checkPageBreak(50);
      doc.setFillColor(255, 250, 220);
      doc.roundedRect(margin - 5, yPosition - 5, maxWidth + 10, 10, 2, 2, "F");

      doc.setTextColor(196, 30, 58);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("CONCLUSAO DE RENTABILIDADE", margin, yPosition + 2);
      yPosition += 10;

      doc.setTextColor(0, 0, 0);
      addText(resumo.conclusao_rentabilidade, 10);
      yPosition += 8;
    }

    if (
      resumo.pros_investir &&
      Array.isArray(resumo.pros_investir)
    ) {
      checkPageBreak(50);
      doc.setFillColor(220, 255, 220);
      doc.roundedRect(margin - 5, yPosition - 5, maxWidth + 10, 10, 2, 2, "F");

      doc.setTextColor(5, 150, 105);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("PROS PARA INVESTIR", margin, yPosition + 2);
      yPosition += 10;

      doc.setTextColor(0, 0, 0);
      resumo.pros_investir.forEach((pro: string, index: number) => {
        checkPageBreak(20);
        addText(`[+] ${index + 1}. ${pro}`, 10);
      });
      yPosition += 8;
    }

    if (
      resumo.contras_e_riscos &&
      Array.isArray(resumo.contras_e_riscos)
    ) {
      checkPageBreak(50);
      doc.setFillColor(255, 220, 220);
      doc.roundedRect(margin - 5, yPosition - 5, maxWidth + 10, 10, 2, 2, "F");

      doc.setTextColor(196, 30, 58);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("CONTRAS E RISCOS", margin, yPosition + 2);
      yPosition += 10;

      doc.setTextColor(0, 0, 0);
      resumo.contras_e_riscos.forEach((contra: string, index: number) => {
        checkPageBreak(20);
        addText(`[-] ${index + 1}. ${contra}`, 10);
      });
      yPosition += 8;
    }

    if (resumo.projecao_futura_pelos_analistas_do_fundo_selecionado) {
      checkPageBreak(50);
      doc.setFillColor(240, 230, 255);
      doc.roundedRect(margin - 5, yPosition - 5, maxWidth + 10, 10, 2, 2, "F");

      doc.setTextColor(102, 51, 153);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("PROJECAO FUTURA", margin, yPosition + 2);
      yPosition += 10;

      doc.setTextColor(0, 0, 0);
      addText(resumo.projecao_futura_pelos_analistas_do_fundo_selecionado, 10);
      yPosition += 8;
    }

    if (resumo.analise_balanco_didatica) {
      checkPageBreak(50);
      doc.setDrawColor(150, 150, 150);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 10;

      doc.setTextColor(0, 51, 102);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("ANALISE DE BALANCO DIDATICA", margin, yPosition);
      yPosition += 8;

      doc.setTextColor(0, 0, 0);
      processObject(resumo.analise_balanco_didatica);
      yPosition += 8;
    }

    if (resumo.analise_indicadores_chave) {
      checkPageBreak(50);
      doc.setDrawColor(150, 150, 150);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 10;

      doc.setTextColor(0, 51, 102);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("ANALISE DE INDICADORES CHAVE", margin, yPosition);
      yPosition += 8;

      doc.setTextColor(0, 0, 0);
      processObject(resumo.analise_indicadores_chave);
      yPosition += 8;
    }

    if (resumo.conclusao_e_riscos) {
      checkPageBreak(50);
      doc.setDrawColor(150, 150, 150);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 10;

      doc.setTextColor(204, 0, 0);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("CONCLUSAO E RISCOS", margin, yPosition);
      yPosition += 8;

      doc.setTextColor(0, 0, 0);
      if (typeof resumo.conclusao_e_riscos === "string") {
        addText(resumo.conclusao_e_riscos, 10);
      } else {
        processObject(resumo.conclusao_e_riscos);
      }
      yPosition += 8;
    }

    if (resumo.cotacao_fundo) {
      checkPageBreak(50);
      doc.setDrawColor(150, 150, 150);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 10;

      doc.setTextColor(0, 102, 51);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("COTACAO E P/VP", margin, yPosition);
      yPosition += 8;

      doc.setTextColor(0, 0, 0);
      addText(resumo.cotacao_fundo, 10);
      yPosition += 8;
    }

    const pageCount = doc.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setDrawColor(139, 0, 0);
      doc.setLineWidth(0.5);
      doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(`Pagina ${i} de ${pageCount}`, pageWidth / 2, pageHeight - 10, {
        align: "center",
      });
    }

    const fileName = `Analise-Investimento-${ticker.toUpperCase()}.pdf`;
    doc.save(fileName);
  };

  return (
    <div className="main-app-container">
      {mostrarRefinamento && resumo && (
        <div className="top-download-bar">
          <button
            onClick={handleDownloadPDF}
            className="download-button"
          >
            📥 Download PDF
          </button>
        </div>
      )}

      {/* Formulário centralizado (card inicial) */}
      <div className="form-card-wrapper">
        <h1 className="main-title">Analista de Investimento</h1>
        <form
          onSubmit={handleSubmit}
          className="initial-form-card"
        >
          {/* Ticker */}
          <input
            type="text"
            placeholder="Ticker (ex: BBAS3)"
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            required
          />

          {/* Nível de Experiência */}
          <select
            value={experiencia}
            onChange={(e) => setExperiencia(e.target.value)}
          >
            <option value="Iniciante">Nível Iniciante</option>
            <option value="Avançado">Nível Avançado</option>
          </select>
          
          {/* Foco de Análise (Novo campo para refinar a IA) */}
          <select
            value={foco}
            onChange={(e) => setFoco(e.target.value)}
          >
            <option value="Rentabilidade">Foco: Rentabilidade e Crescimento</option>
            <option value="Risco">Foco: Risco e Endividamento</option>
            <option value="Dividendos">Foco: Dividendos e Proventos</option>
          </select>
          <div className="file-input-group">
            <label htmlFor="pdf-upload" className="file-label">Anexar Relatórios/Documentos em PDF (Múltiplos)</label>
            <input
              id="pdf-upload"
              type="file"
              accept="application/pdf"
              multiple
              onChange={handleFileChange}
              disabled={loading || refinando}
            />
            {files.length > 0 && (
                <p className="file-count-text">
                    {files.length} arquivo(s) selecionado(s).
                </p>
            )}
          </div>

          <button type="submit" className="primary-button submit-button" disabled={loading}>
            {loading ? "👾 Analisando documento..." : "Analise pela IA 🐉"}
          </button>
        </form>
      </div>

      {error && <p style={{ color: "var(--danger-color)", fontWeight: "bold", textAlign: "center", marginTop: "20px" }}>{error}</p>}

      {/* Exibição do Relatório (Aparece após a análise) */}
      {resumo && <RelatorioDisplay resumo={resumo} ticker={ticker} />}

      {/* Seção de Refinamento */}
      {mostrarRefinamento && resumo && (
        <div
          style={{
            marginTop: "30px",
            padding: "20px",
            backgroundColor: "var(--bg-secondary)",
            borderRadius: "8px",
            border: "1px solid var(--border-color)",
          }}
        >
          <h3 style={{ color: "var(--text-primary)", marginBottom: "15px", display: "flex", alignItems: "center" }}>
            <span style={{ color: "var(--success-color)", marginRight: "10px" }}>✅</span> Análise Concluída!
          </h3>

          <div style={{ marginBottom: "20px" }}>
            <label
              htmlFor="perguntas-adicionais"
              style={{
                color: "var(--text-primary)",
                marginBottom: "8px",
                fontWeight: "bold",
                display: "block",
              }}
            >
              💬 Deseja refinar a análise? Adicione mais perguntas:
            </label>
            <textarea
              id="perguntas-adicionais"
              value={perguntasAdicionais}
              onChange={(e) => setPerguntasAdicionais(e.target.value)}
              placeholder="Ex: Gostaria de saber mais sobre a perspectiva de dividendos..."
            />
            <button
              onClick={handleRefinarAnalise}
              disabled={refinando}
              className="secondary-button"
              style={{
                marginTop: "10px",
                width: "fit-content", 
              }}
            >
              {refinando ? "🔄 Refinando..." : "🔍 Refinar Análise"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const RelatorioDisplay: React.FC<{ resumo: AnaliseRI; ticker: string }> = ({
  resumo,
  ticker,
}) => (
  <div className="relatorio-container">
    <h2 className="relatorio-title">
      <span className="icon">📊</span>
      Relatório de Análise RI | {ticker}
    </h2>

    <section className="highlights-section">
      <h3>📈 Resumo Executivo</h3>
      {resumo.resumo?.empresa_analisada && (
        <p>
          <strong>Empresa:</strong> {resumo.resumo.empresa_analisada}
        </p>
      )}
      {resumo.resumo?.observacao_empresa && (
        <p>
          <strong>⚠️ Observação:</strong> {resumo.resumo.observacao_empresa}
        </p>
      )}
      {resumo.resumo?.periodo_analise && (
        <p>
          <strong>Período:</strong> {resumo.resumo.periodo_analise}
        </p>
      )}
    </section>

    {resumo.conclusao_rentabilidade && (
      <section className="card">
        <h3>💰 Conclusão de Rentabilidade</h3>
        <p>{resumo.conclusao_rentabilidade}</p>
      </section>
    )}

    {resumo.pros_investir &&
      resumo.pros_investir.length > 0 && (
        <section className="pros-section">
          <h3>✅ Prós do Investimento</h3>
          <ul>
            {resumo.pros_investir.map((pro, index) => (
              <li key={index}>{pro}</li>
            ))}
          </ul>
        </section>
      )}

    {resumo.contras_e_riscos &&
      resumo.contras_e_riscos.length > 0 && (
        <section className="contras-section">
          <h3>⚠️ Contras e Riscos</h3>
          <ul>
            {resumo.contras_e_riscos.map((contra, index) => (
              <li key={index}>{contra}</li>
            ))}
          </ul>
        </section>
      )}

    {resumo.projecao_futura_pelos_analistas_do_fundo_selecionado && (
      <section className="card">
        <h3>🔮 Projeção Futura</h3>
        <p>{resumo.projecao_futura_pelos_analistas_do_fundo_selecionado}</p>
      </section>
    )}
  </div>
);

export default RIForm;