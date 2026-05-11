/**
 * Generador de reportes PDF usando jsPDF
 */

// Nota: jsPDF se importa dinámicamente para evitar problemas de SSR
let jsPDF: any = null;

async function loadJsPDF() {
  if (!jsPDF) {
    const module = await import('jspdf');
    jsPDF = module.default;
  }
  return jsPDF;
}

export interface PDFReportOptions {
  title: string;
  problem: any;
  solution?: any;
  tables?: any[];
  graphImage?: string; // Base64
  type: 'transport' | 'lp-graph' | 'simplex';
}

/**
 * Genera y descarga un reporte PDF
 */
export async function generatePDFReport(options: PDFReportOptions): Promise<void> {
  const PDF = await loadJsPDF();
  const doc = new PDF();
  
  let yPos = 20;
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - 2 * margin;

  // Título
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(options.title, margin, yPos);
  yPos += 15;

  // Fecha
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Fecha: ${new Date().toLocaleString('es-ES')}`, margin, yPos);
  yPos += 10;

  // Línea separadora
  doc.setLineWidth(0.5);
  doc.line(margin, yPos, pageWidth - margin, yPos);
  yPos += 10;

  // Información del problema
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Problema', margin, yPos);
  yPos += 10;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');

  if (options.type === 'transport') {
    // Información de transporte
    doc.text(`Orígenes: ${options.problem.costs.length}`, margin, yPos);
    yPos += 7;
    doc.text(`Destinos: ${options.problem.costs[0]?.length || 0}`, margin, yPos);
    yPos += 7;
    
    if (options.solution) {
      doc.text(`Método: ${options.solution.method}`, margin, yPos);
      yPos += 7;
      doc.text(`Costo Total: ${options.solution.totalCost}`, margin, yPos);
      yPos += 7;
    }
  } else if (options.type === 'lp-graph') {
    // Información de PL gráfico
    const objType = options.problem.objective.type === 'maximize' ? 'Maximizar' : 'Minimizar';
    doc.text(`Tipo: ${objType}`, margin, yPos);
    yPos += 7;
    doc.text(`Función Objetivo: Z = ${options.problem.objective.coefficients.join('x + ')}x`, margin, yPos);
    yPos += 7;
    doc.text(`Restricciones: ${options.problem.constraints.length}`, margin, yPos);
    yPos += 7;
    
    if (options.solution?.optimalValue !== undefined) {
      doc.text(`Valor Óptimo: Z = ${options.solution.optimalValue.toFixed(2)}`, margin, yPos);
      yPos += 7;
    }
  } else if (options.type === 'simplex') {
    // Información de Simplex
    const objType = options.problem.objective.type === 'maximize' ? 'Maximizar' : 'Minimizar';
    doc.text(`Tipo: ${objType}`, margin, yPos);
    yPos += 7;
    doc.text(`Variables: ${options.problem.objective.coefficients.length}`, margin, yPos);
    yPos += 7;
    doc.text(`Restricciones: ${options.problem.constraints.length}`, margin, yPos);
    yPos += 7;
    
    if (options.solution) {
      doc.text(`Método: ${options.solution.method}`, margin, yPos);
      yPos += 7;
      doc.text(`Iteraciones: ${options.solution.tables.length}`, margin, yPos);
      yPos += 7;
      doc.text(`Valor Óptimo: ${options.solution.optimalValue.toFixed(2)}`, margin, yPos);
      yPos += 7;
    }
  }

  yPos += 5;

  // Gráfico si existe
  if (options.graphImage) {
    if (yPos > 200) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Gráfico de la Solución', margin, yPos);
    yPos += 10;

    try {
      // Calcular dimensiones manteniendo proporción
      const maxWidth = contentWidth;
      const maxHeight = 150; // Altura máxima para el gráfico
      
      // Obtener dimensiones de la imagen
      const img = new Image();
      img.src = options.graphImage;
      
      let imgWidth = maxWidth;
      let imgHeight = (imgWidth * 3) / 4; // Proporción 4:3 por defecto
      
      // Si la altura excede el máximo, ajustar
      if (imgHeight > maxHeight) {
        imgHeight = maxHeight;
        imgWidth = (imgHeight * 4) / 3;
      }
      
      // Centrar la imagen
      const imgX = margin + (contentWidth - imgWidth) / 2;
      
      doc.addImage(options.graphImage, 'PNG', imgX, yPos, imgWidth, imgHeight);
      yPos += imgHeight + 10;
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(128, 128, 128);
      doc.text('Gráfico generado automáticamente', margin, yPos);
      doc.setTextColor(0, 0, 0);
      yPos += 10;
    } catch (error) {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(255, 0, 0);
      doc.text('Error al cargar el gráfico en el PDF', margin, yPos);
      doc.setTextColor(0, 0, 0);
      yPos += 10;
    }
  }

  // Tablas si existen
  if (options.tables && options.tables.length > 0) {
    if (yPos > 250) {
      doc.addPage();
      yPos = 20;
    }

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Tablas de Iteración', margin, yPos);
    yPos += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Total de iteraciones: ${options.tables.length}`, margin, yPos);
    yPos += 7;

    // Mostrar información de cada tabla
    options.tables.slice(0, 5).forEach((table: any, index: number) => {
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(`Iteración ${table.iteration || index + 1}`, margin, yPos);
      yPos += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      
      if (table.zValue !== undefined) {
        doc.text(`Valor Z: ${table.zValue.toFixed(4)}`, margin, yPos);
        yPos += 6;
      }
      
      if (table.isOptimal) {
        doc.setTextColor(0, 128, 0);
        doc.text('✓ Solución Óptima', margin, yPos);
        doc.setTextColor(0, 0, 0);
        yPos += 6;
      }
      
      if (table.isUnbounded) {
        doc.setTextColor(255, 0, 0);
        doc.text('⚠ Problema No Acotado', margin, yPos);
        doc.setTextColor(0, 0, 0);
        yPos += 6;
      }

      if (table.explanation) {
        const exp = typeof table.explanation === 'string' ? table.explanation : '';
        const lines = doc.splitTextToSize(exp, contentWidth);
        doc.text(lines, margin, yPos);
        yPos += lines.length * 5 + 3;
      }

      yPos += 5;
    });

    if (options.tables.length > 5) {
      doc.text(`... y ${options.tables.length - 5} iteración(es) más`, margin, yPos);
      yPos += 7;
    }
  }

  // Explicación si existe
  if (options.solution?.explanation) {
    if (yPos > 250) {
      doc.addPage();
      yPos = 20;
    }

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Explicación', margin, yPos);
    yPos += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    const explanations = Array.isArray(options.solution.explanation)
      ? options.solution.explanation
      : [options.solution.explanation];

    explanations.forEach((exp: string) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      const lines = doc.splitTextToSize(exp, contentWidth);
      doc.text(lines, margin, yPos);
      yPos += lines.length * 5 + 3;
    });
  }

  // Guardar PDF
  const fileName = `${options.title.replace(/\s/g, '_')}_${Date.now()}.pdf`;
  doc.save(fileName);
}

/**
 * Captura un canvas como imagen base64
 */
export function captureCanvasAsImage(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}

