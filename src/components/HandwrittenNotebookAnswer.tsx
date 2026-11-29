import React, { useState, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Image as ImageIcon,
  Copy,
  Check,
  BookOpen,
  Layers,
  Terminal,
  Code,
  Sparkles,
  Printer
} from 'lucide-react';

export interface HandwrittenNotebookAnswerProps {
  questionTitle?: string;
  answer: any;
  markType: '2' | '3' | '8' | '12' | string;
  language: string;
  onCopy?: (code: string) => void;
  noteStyle?: 'notebook' | 'printed';
}

/**
 * Robust string sanitizer: safely flattens objects/arrays, strips leak tags,
 * and guarantees a clean, printable string with zero runtime exceptions.
 */
export function safeString(val: any): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') {
    return val
      .replace(/\[DEFINITION BOX:\s*/gi, '')
      .replace(/\]/g, '')
      .replace(/>\s*\*\*DEFINITION BOX:\*\*/gi, '')
      .replace(/\[Diagram Description:[^\]]*\]/gi, '')
      .replace(/\\n/g, '\n')
      .trim();
  }
  if (Array.isArray(val)) {
    return val.map(safeString).filter(Boolean).join('\n• ');
  }
  if (typeof val === 'object') {
    if (val.code) return safeString(val.code);
    if (val.text) return safeString(val.text);
    if (val.definition) return safeString(val.definition);
    return Object.entries(val)
      .map(([k, v]) => `${k}: ${safeString(v)}`)
      .join('\n');
  }
  return String(val);
}

export const HandwrittenNotebookAnswer: React.FC<HandwrittenNotebookAnswerProps> = ({
  questionTitle = '',
  answer,
  markType,
  language,
  onCopy,
  noteStyle = 'notebook',
}) => {
  const isTa = language === 'ta';
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const notebookRef = useRef<HTMLDivElement>(null);

  if (!answer) return null;

  // Determine total pages based on mark weightage
  const is12Mark = String(markType) === '12';
  const is8Mark = String(markType) === '8';
  const totalPages = is12Mark ? 3 : is8Mark ? 2 : 1;

  // Parse answer object safely
  const ansObj = typeof answer === 'object' && answer !== null ? answer : null;
  const rawString = typeof answer === 'string' ? safeString(answer) : '';

  // Normalized safe string variables (zero undefined/null/object children errors)
  const introText = safeString(ansObj?.introduction || (is12Mark && !ansObj?.introduction ? rawString : ''));
  const archText = safeString(ansObj?.architecture_types || ansObj?.architecture_structure || '');
  const exampleText = safeString(ansObj?.concrete_example || '');
  const opText = safeString(ansObj?.operations || '');
  const numText = safeString(ansObj?.numerical_problem || '');
  const tradeoffText = safeString(ansObj?.tradeoffs_complexity || '');
  const defText = safeString(ansObj?.definition || rawString);
  const advText = safeString(ansObj?.advantages_disadvantages || '');
  const keyPointsText = safeString(ansObj?.key_points || '');
  const progCode = typeof ansObj?.program_code === 'string'
    ? ansObj.program_code.trim()
    : typeof ansObj?.program_code === 'object' && ansObj?.program_code
    ? safeString(ansObj.program_code)
    : '';

  const handleCopy = (code: string) => {
    if (onCopy) {
      onCopy(code);
    } else {
      navigator.clipboard.writeText(code);
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Download current notebook page as Image (offline HTML5 canvas)
  const handleDownloadImage = () => {
    setIsExporting(true);
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = 850;
      const height = 1100;
      canvas.width = width;
      canvas.height = height;

      // 1. Cream ruled paper background
      ctx.fillStyle = '#fffdf5';
      ctx.fillRect(0, 0, width, height);

      // 2. Ruled horizontal lines
      ctx.strokeStyle = '#e8e2d5';
      ctx.lineWidth = 1;
      for (let y = 70; y < height - 40; y += 28) {
        ctx.beginPath();
        ctx.moveTo(30, y);
        ctx.lineTo(width - 30, y);
        ctx.stroke();
      }

      // 3. Vertical red margin line
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(70, 0);
      ctx.lineTo(70, height);
      ctx.stroke();

      // 4. Header metadata
      ctx.fillStyle = '#1e3a8a';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(
        isTa ? `EDU Mind AI நோட்டுப் புத்தகம் • பக்கம் ${currentPage} / ${totalPages}` : `EDU Mind AI Notebook • Page ${currentPage} / ${totalPages}`,
        85,
        45
      );

      ctx.fillStyle = '#475569';
      ctx.font = '12px sans-serif';
      ctx.fillText(
        isTa ? `மதிப்பெண் வகை: ${markType} மதிப்பெண்கள்` : `Mark Type: ${markType} Marks`,
        width - 200,
        45
      );

      // 5. Render question and notes content
      let textY = 95;
      const lineHeight = 28;
      const marginX = 85;
      const maxTextWidth = width - marginX - 45;

      const renderCanvasText = (text: string, color: string, isBold: boolean = false) => {
        if (!text) return;
        ctx.fillStyle = color;
        ctx.font = isBold ? 'bold 14px sans-serif' : '14px sans-serif';

        const words = text.split(' ');
        let line = '';
        for (let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxTextWidth && n > 0) {
            ctx.fillText(line, marginX, textY);
            line = words[n] + ' ';
            textY += lineHeight;
            if (textY > height - 60) break;
          } else {
            line = testLine;
          }
        }
        if (line.trim() && textY <= height - 60) {
          ctx.fillText(line, marginX, textY);
          textY += lineHeight;
        }
      };

      if (questionTitle) {
        renderCanvasText((isTa ? 'வினா: ' : 'Q: ') + questionTitle, '#1e3a8a', true);
        textY += 10;
      }

      if (is12Mark) {
        if (currentPage === 1) {
          if (introText) {
            renderCanvasText(isTa ? '1. கோட்பாட்டு வரையறை & அறிமுகம்:' : '1. Theoretical Definition & Introduction:', '#1e3a8a', true);
            renderCanvasText(introText, '#1F2347');
            textY += 10;
          }
          if (archText) {
            renderCanvasText(isTa ? '2. கட்டமைப்பு பிரிவுகள் & வகைகள்:' : '2. Architectural Scope & Types:', '#1e3a8a', true);
            renderCanvasText(archText, '#1F2347');
          }
        } else if (currentPage === 2) {
          if (exampleText) {
            renderCanvasText(isTa ? '3. நிஜ உலக பயன்பாடுகள் & உதாரணம்:' : '3. Concrete Real-World Relevance:', '#1e3a8a', true);
            renderCanvasText(exampleText, '#1F2347');
            textY += 10;
          }
          if (opText) {
            renderCanvasText(isTa ? '4. செயல்பாட்டு விதிகள் & ஃபார்முலா:' : '4. Core Operations & Formulas:', '#065f46', true);
            renderCanvasText(opText, '#065f46');
          }
        } else {
          if (numText) {
            renderCanvasText(isTa ? '5. கணக்கீடு & மாதிரி தீர்வு:' : '5. Numerical Problem & Derivation:', '#065f46', true);
            renderCanvasText(numText, '#1F2347');
            textY += 10;
          }
          if (tradeoffText) {
            renderCanvasText(isTa ? '6. நன்மைகள் & தேர்வு உத்தி:' : '6. Advantages & Exam Strategy:', '#1e3a8a', true);
            renderCanvasText(tradeoffText, '#1F2347');
          }
        }
      } else if (is8Mark) {
        if (currentPage === 1) {
          if (defText) {
            renderCanvasText(isTa ? '1. வரையறை & அடிப்படைக் கருத்து:' : '1. Definition & Core Concept:', '#1e3a8a', true);
            renderCanvasText(defText, '#1F2347');
            textY += 10;
          }
          if (archText) {
            renderCanvasText(isTa ? '2. கட்டமைப்பு விளக்கம்:' : '2. Architecture & Structure:', '#1e3a8a', true);
            renderCanvasText(archText, '#1F2347');
          }
        } else {
          if (opText) {
            renderCanvasText(isTa ? '3. செயல்பாடுகள் & ஃபார்முலா:' : '3. Core Operations & Formulas:', '#065f46', true);
            renderCanvasText(opText, '#065f46');
            textY += 10;
          }
          if (advText) {
            renderCanvasText(isTa ? '4. நன்மைகள் & தேர்வுச் சுருக்கம்:' : '4. Advantages & University Summary:', '#1e3a8a', true);
            renderCanvasText(advText, '#1F2347');
          }
        }
      } else {
        renderCanvasText(isTa ? 'தேர்வு விடை:' : 'Exam Answer:', '#1e3a8a', true);
        renderCanvasText(defText || rawString, '#1F2347');
        if (keyPointsText) {
          textY += 10;
          renderCanvasText(isTa ? 'முக்கிய குறிப்புகள்:' : 'Key Principles:', '#065f46', true);
          renderCanvasText(keyPointsText, '#1F2347');
        }
      }

      // Trigger download
      const link = document.createElement('a');
      link.download = `EDU_Mind_Notes_${markType}Mark_Page${currentPage}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Image download error:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Download entire notebook as clean printable PDF
  const handleDownloadPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let contentHtml = '';
    if (is12Mark) {
      contentHtml = `
        <div class="page">
          <div class="page-header">Page 1 / 3 • Theoretical Definition & Architecture</div>
          <h3 class="heading">1. ${isTa ? 'கோட்பாட்டு வரையறை & அறிமுகம்' : 'Theoretical Definition & Introduction'}</h3>
          <p class="body-text highlight">${introText}</p>
          <h3 class="heading">2. ${isTa ? 'கட்டமைப்பு பிரிவுகள் & வகைகள்' : 'Architectural Scope & Types'}</h3>
          <p class="body-text">${archText}</p>
        </div>
        <div class="page-break"></div>
        <div class="page">
          <div class="page-header">Page 2 / 3 • Real-World Context & Working Operations</div>
          <h3 class="heading">3. ${isTa ? 'நிஜ உலக பயன்பாடுகள் & உதாரணம்' : 'Concrete Real-World Relevance'}</h3>
          <p class="body-text">${exampleText}</p>
          <h3 class="heading formula">4. ${isTa ? 'செயல்பாட்டு விதிகள் & ஃபார்முலா' : 'Core Operations & Formulas'}</h3>
          <p class="body-text formula">${opText}</p>
          ${progCode ? `<pre class="code-block">${progCode}</pre>` : ''}
        </div>
        <div class="page-break"></div>
        <div class="page">
          <div class="page-header">Page 3 / 3 • Worked Problem & Exam Evaluation</div>
          <h3 class="heading">5. ${isTa ? 'கணக்கீடு & மாதிரி தீர்வு' : 'Numerical Problem & Derivation'}</h3>
          <p class="body-text">${numText}</p>
          <h3 class="heading">6. ${isTa ? 'நன்மைகள் & தேர்வு உத்தி' : 'Advantages & Exam Strategy'}</h3>
          <p class="body-text">${tradeoffText}</p>
        </div>
      `;
    } else if (is8Mark) {
      contentHtml = `
        <div class="page">
          <div class="page-header">Page 1 / 2 • Definition & Structure</div>
          <h3 class="heading">1. ${isTa ? 'வரையறை & அடிப்படைக் கருத்து' : 'Definition & Core Concept'}</h3>
          <p class="body-text highlight">${defText}</p>
          <h3 class="heading">2. ${isTa ? 'கட்டமைப்பு விளக்கம்' : 'Architecture & Structure'}</h3>
          <p class="body-text">${archText}</p>
        </div>
        <div class="page-break"></div>
        <div class="page">
          <div class="page-header">Page 2 / 2 • Operations & Exam Summary</div>
          <h3 class="heading formula">3. ${isTa ? 'செயல்பாடுகள் & ஃபார்முலா' : 'Core Operations & Formulas'}</h3>
          <p class="body-text formula">${opText}</p>
          ${progCode ? `<pre class="code-block">${progCode}</pre>` : ''}
          <h3 class="heading">4. ${isTa ? 'நன்மைகள் & தேர்வுச் சுருக்கம்' : 'Advantages & University Summary'}</h3>
          <p class="body-text">${advText}</p>
        </div>
      `;
    } else {
      contentHtml = `
        <div class="page">
          <div class="page-header">Page 1 / 1 • University Answer</div>
          <h3 class="heading">${isTa ? 'தேர்வு விடை' : 'Exam Answer'}</h3>
          <p class="body-text">${defText || rawString}</p>
          ${keyPointsText ? `<h3 class="heading">${isTa ? 'முக்கிய குறிப்புகள்' : 'Key Principles'}</h3><p class="body-text">${keyPointsText}</p>` : ''}
        </div>
      `;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${questionTitle || 'EDU Mind AI Notes'}</title>
        <style>
          @page { size: A4; margin: 15mm; }
          body {
            font-family: 'Kavivanar', 'Caveat', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: #fffdf5;
            color: #1F2347;
            padding: 20px;
            margin: 0;
          }
          .page {
            position: relative;
            background: #fffdf5;
            border-left: 2px solid #f87171;
            padding-left: 24px;
            padding-top: 10px;
            padding-bottom: 20px;
            background-image: repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, #e8e2d5 28px);
            line-height: 28px;
          }
          .page-break { page-break-after: always; height: 30px; }
          .page-header {
            font-size: 13px;
            font-weight: bold;
            color: #1e3a8a;
            border-bottom: 1px solid #e8e2d5;
            padding-bottom: 6px;
            margin-bottom: 12px;
          }
          .heading {
            color: #1e3a8a;
            font-size: 16px;
            margin-top: 16px;
            margin-bottom: 6px;
            text-decoration: underline;
            text-decoration-color: #93c5fd;
          }
          .heading.formula { color: #065f46; text-decoration-color: #86efac; }
          .body-text {
            color: #1F2347;
            font-size: 14px;
            white-space: pre-line;
            margin: 0 0 14px 0;
          }
          .highlight {
            background-color: rgba(254, 240, 138, 0.7);
            padding: 2px 6px;
            border-radius: 4px;
            font-weight: 600;
            color: #1F2347;
          }
          .code-block {
            background: #18181b;
            color: #6ee7b7;
            padding: 12px;
            border-radius: 8px;
            font-family: monospace;
            font-size: 12px;
            overflow-x: auto;
            line-height: 20px;
          }
        </style>
      </head>
      <body>
        <h2 style="color: #1e3a8a; margin-top: 0;">${questionTitle}</h2>
        ${contentHtml}
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Render Printed View when toggled to printed
  if (noteStyle === 'printed') {
    return (
      <div className="space-y-4 pt-4 border-t border-stone-200 animate-fade-up">
        {ansObj ? (
          <>
            {defText && (
              <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-4 space-y-1">
                <h5 className="font-bold text-teal-950 text-sm flex items-center gap-1.5 uppercase">
                  <FileText className="h-4 w-4 text-teal-700" />
                  1. {isTa ? 'வரையறை & அடிப்படைக் கருத்து:' : 'Definition & Core Concept:'}
                </h5>
                <p className="text-stone-900 text-sm whitespace-pre-line leading-relaxed pl-1 font-medium">
                  {defText}
                </p>
              </div>
            )}
            {archText && (
              <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-1">
                <h5 className="font-bold text-indigo-950 text-sm flex items-center gap-1.5 uppercase">
                  <Layers className="h-4 w-4 text-indigo-700" />
                  2. {isTa ? 'கட்டமைப்பு விளக்கம்:' : 'Architecture & Structure:'}
                </h5>
                <p className="text-stone-900 text-sm whitespace-pre-line leading-relaxed pl-1 font-medium">
                  {archText}
                </p>
              </div>
            )}
            {opText && (
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1">
                <h5 className="font-bold text-emerald-950 text-sm flex items-center gap-1.5 uppercase">
                  <Terminal className="h-4 w-4 text-emerald-700" />
                  3. {isTa ? 'செயல்பாடுகள் & ஃபார்முலா:' : 'Core Operations & Formulas:'}
                </h5>
                <p className="text-stone-900 text-sm whitespace-pre-line leading-relaxed pl-1 font-medium">
                  {opText}
                </p>
              </div>
            )}
            {advText && (
              <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-4 space-y-1">
                <h5 className="font-bold text-rose-950 text-sm flex items-center gap-1.5 uppercase">
                  <BookOpen className="h-4 w-4 text-rose-700" />
                  4. {isTa ? 'நன்மைகள் & தேர்வுச் சுருக்கம்:' : 'Advantages & University Summary:'}
                </h5>
                <p className="text-stone-900 text-sm whitespace-pre-line leading-relaxed pl-1 font-medium">
                  {advText}
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 text-stone-900 text-sm whitespace-pre-line leading-relaxed font-medium">
            {defText || rawString}
          </div>
        )}
      </div>
    );
  }

  // Ruled Notebook View (Multi-Page with page turn, red margin, dark ink, download buttons)
  return (
    <div
      ref={notebookRef}
      className={`relative rounded-2xl shadow-md border border-amber-200/90 overflow-hidden bg-[#fffdf5] transition-all duration-300 mt-3 ${
        isTa ? "font-['Kavivanar',_cursive]" : "font-['Caveat',_cursive]"
      }`}
      style={{
        backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, #e8e2d5 28px)',
        backgroundSize: '100% 28px',
        lineHeight: '28px',
      }}
    >
      {/* Red vertical left margin line */}
      <div className="absolute top-0 bottom-0 left-6 sm:left-8 w-[2px] bg-red-400 opacity-80" />

      {/* Notebook Top Controls Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-amber-200/80 bg-amber-50/70 text-xs font-sans">
        {/* Page Indicator & Navigator */}
        <div className="flex items-center gap-2 pl-4 sm:pl-6">
          <span className="font-bold text-indigo-950 px-2 py-0.5 rounded-md bg-white border border-indigo-200 shadow-2xs">
            {isTa ? `பக்கம் ${currentPage} / ${totalPages}` : `Page ${currentPage} / ${totalPages}`}
          </span>

          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="p-1 rounded-md bg-white hover:bg-indigo-50 border border-stone-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer text-indigo-950"
                title={isTa ? 'முந்தைய பக்கம்' : 'Previous Page'}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="p-1 rounded-md bg-white hover:bg-indigo-50 border border-stone-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer text-indigo-950"
                title={isTa ? 'அடுத்த பக்கம்' : 'Next Page'}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Download & Export Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPDF}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-teal-50 border border-teal-300 text-teal-900 font-bold text-xs transition-all cursor-pointer shadow-2xs"
            title={isTa ? 'PDF ஆகப் பதிவிறக்கு' : 'Download as PDF'}
          >
            <Download className="h-3.5 w-3.5 text-teal-600" />
            <span>{isTa ? 'PDF பதிவிறக்கு' : 'PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={isExporting}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-purple-50 border border-purple-300 text-purple-900 font-bold text-xs transition-all cursor-pointer shadow-2xs"
            title={isTa ? 'படமாகப் பதிவிறக்கு' : 'Download as Image'}
          >
            <ImageIcon className="h-3.5 w-3.5 text-purple-600" />
            <span>{isTa ? 'படம்' : 'Image'}</span>
          </button>
        </div>
      </div>

      {/* Notebook Ruled Page Content (Fixed dark ink on cream paper - contrast >= 7:1) */}
      <div className="relative pl-8 sm:pl-11 pr-5 py-5 text-[#1F2347] text-sm sm:text-base leading-[28px] min-h-[300px]">
        {/* 12-Mark 3-Page Flow */}
        {is12Mark && (
          <div className="space-y-4 animate-fade-in">
            {currentPage === 1 && (
              <>
                {introText && (
                  <div>
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-blue-300 decoration-2 underline-offset-4">
                      1. {isTa ? 'கோட்பாட்டு வரையறை & அறிமுகம்:' : 'Theoretical Definition & Introduction:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      <span className="bg-amber-200/65 text-[#1F2347] px-1.5 py-0.5 rounded font-semibold">
                        ${introText}
                      </span>
                    </p>
                  </div>
                )}
                {archText && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-indigo-300 decoration-2 underline-offset-4">
                      2. {isTa ? 'கட்டமைப்பு பிரிவுகள் & வகைகள்:' : 'Architectural Scope & Types:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {archText}
                    </p>
                  </div>
                )}
              </>
            )}

            {currentPage === 2 && (
              <>
                {exampleText && (
                  <div>
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-amber-400 decoration-2 underline-offset-4">
                      3. {isTa ? 'நிஜ உலக பயன்பாடுகள் & உதாரணம்:' : 'Concrete Real-World Relevance:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {exampleText}
                    </p>
                  </div>
                )}
                {opText && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#065f46] text-base sm:text-lg underline decoration-emerald-400 decoration-2 underline-offset-4">
                      4. {isTa ? 'செயல்பாட்டு விதிகள் & ஃபார்முலா:' : 'Core Operations & Formulas:'}
                    </h5>
                    <div className="my-2 p-3 rounded-xl border border-emerald-300 bg-emerald-50/70 text-[#065f46] font-bold shadow-2xs leading-[26px]">
                      {opText}
                    </div>
                  </div>
                )}
                {progCode && progCode.length > 5 && (
                  <div className="my-2 rounded-xl bg-stone-900 p-3 text-emerald-300 font-mono text-xs overflow-x-auto shadow-inner leading-normal font-sans">
                    <div className="flex items-center justify-between pb-1 border-b border-stone-800 text-stone-400">
                      <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">
                        {isTa ? 'நிரல் குறியீடு' : 'Program Code'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(progCode)}
                        className="text-[10px] text-teal-400 hover:text-teal-300 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        {copiedCode ? (isTa ? 'நகலெடுக்கப்பட்டது' : 'Copied') : (isTa ? 'நகலெடு' : 'Copy')}
                      </button>
                    </div>
                    <pre className="mt-1">{progCode}</pre>
                  </div>
                )}
              </>
            )}

            {currentPage === 3 && (
              <>
                {numText && (
                  <div>
                    <h5 className="font-bold text-[#065f46] text-base sm:text-lg underline decoration-teal-400 decoration-2 underline-offset-4">
                      5. {isTa ? 'கணக்கீடு & மாதிரி தீர்வு:' : 'Numerical Problem & Derivation:'}
                    </h5>
                    <div className="my-2 p-3 rounded-xl border border-teal-200 bg-teal-50/60 text-[#1F2347] font-medium shadow-2xs leading-[26px]">
                      {numText}
                    </div>
                  </div>
                )}
                {tradeoffText && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-rose-300 decoration-2 underline-offset-4">
                      6. {isTa ? 'நன்மைகள், வரம்புகள் & தேர்வு உத்தி:' : 'Advantages & Exam Strategy:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {tradeoffText}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 8-Mark 2-Page Flow */}
        {is8Mark && (
          <div className="space-y-4 animate-fade-in">
            {currentPage === 1 ? (
              <>
                {defText && (
                  <div>
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-blue-300 decoration-2 underline-offset-4">
                      1. {isTa ? 'வரையறை & அடிப்படைக் கருத்து:' : 'Definition & Core Concept:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      <span className="bg-amber-200/65 text-[#1F2347] px-1.5 py-0.5 rounded font-semibold">
                        {defText}
                      </span>
                    </p>
                  </div>
                )}
                {archText && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-indigo-300 decoration-2 underline-offset-4">
                      2. {isTa ? 'கட்டமைப்பு விளக்கம்:' : 'Architecture & Structure:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {archText}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                {opText && (
                  <div>
                    <h5 className="font-bold text-[#065f46] text-base sm:text-lg underline decoration-emerald-400 decoration-2 underline-offset-4">
                      3. {isTa ? 'செயல்பாடுகள் & ஃபார்முலா:' : 'Core Operations & Formulas:'}
                    </h5>
                    <div className="my-2 p-3 rounded-xl border border-emerald-300 bg-emerald-50/70 text-[#065f46] font-bold shadow-2xs leading-[26px]">
                      {opText}
                    </div>
                  </div>
                )}
                {progCode && progCode.length > 5 && (
                  <div className="my-2 rounded-xl bg-stone-900 p-3 text-emerald-300 font-mono text-xs overflow-x-auto shadow-inner leading-normal font-sans">
                    <div className="flex items-center justify-between pb-1 border-b border-stone-800 text-stone-400">
                      <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">
                        {isTa ? 'நிரல் குறியீடு' : 'Program Code'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(progCode)}
                        className="text-[10px] text-teal-400 hover:text-teal-300 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        {copiedCode ? (isTa ? 'நகலெடுக்கப்பட்டது' : 'Copied') : (isTa ? 'நகலெடு' : 'Copy')}
                      </button>
                    </div>
                    <pre className="mt-1">{progCode}</pre>
                  </div>
                )}
                {advText && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-rose-300 decoration-2 underline-offset-4">
                      4. {isTa ? 'நன்மைகள் & தேர்வுச் சுருக்கம்:' : 'Advantages & University Summary:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {advText}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 2-Mark or 3-Mark 1-Page Flow */}
        {!is12Mark && !is8Mark && (
          <div className="space-y-3 animate-fade-in">
            {defText && (
              <div>
                <h5 className="font-bold text-[#1e3a8a] text-base underline decoration-blue-300 decoration-2 underline-offset-4">
                  {isTa ? 'வரையறை & விளக்கம்:' : 'Definition & Core Concept:'}
                </h5>
                <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                  <span className="bg-amber-200/65 text-[#1F2347] px-1.5 py-0.5 rounded font-semibold">
                    {defText}
                  </span>
                </p>
              </div>
            )}
            {keyPointsText && (
              <div className="pt-1">
                <h5 className="font-bold text-[#065f46] text-sm underline decoration-emerald-300 decoration-2 underline-offset-4">
                  {isTa ? 'முக்கிய குறிப்புகள்:' : 'Key Principles:'}
                </h5>
                <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                  {keyPointsText}
                </p>
              </div>
            )}
            {!defText && !keyPointsText && rawString && (
              <p className="font-medium whitespace-pre-line text-[#1F2347]">
                <span className="bg-amber-200/65 text-[#1F2347] px-1.5 py-0.5 rounded font-semibold">
                  {rawString}
                </span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Page Turning Navigation Footer for 8-Mark & 12-Mark answers */}
      {totalPages > 1 && (
        <div className="relative z-10 flex items-center justify-between px-6 py-2 border-t border-amber-200/80 bg-amber-50/50 text-xs font-sans">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            className="flex items-center gap-1 font-bold text-indigo-950 hover:text-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{isTa ? 'முந்தைய பக்கம்' : 'Previous Page'}</span>
          </button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentPage(idx + 1)}
                className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
                  currentPage === idx + 1
                    ? 'bg-indigo-600 scale-125'
                    : 'bg-stone-300 hover:bg-stone-400'
                }`}
                title={isTa ? `பக்கம் ${idx + 1}` : `Page ${idx + 1}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            className="flex items-center gap-1 font-bold text-indigo-950 hover:text-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>{isTa ? 'அடுத்த பக்கம்' : 'Next Page'}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
