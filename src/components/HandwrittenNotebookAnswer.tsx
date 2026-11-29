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
  const is12Mark = markType === '12';
  const is8Mark = markType === '8';
  const totalPages = is12Mark ? 3 : is8Mark ? 2 : 1;

  // Parse answer object
  const ansObj = typeof answer === 'object' && answer !== null ? answer : null;
  const rawString = typeof answer === 'string' ? answer.replace(/\\n/g, '\n') : '';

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

      // Collect text for current page
      if (ansObj) {
        if (is12Mark) {
          if (currentPage === 1) {
            if (ansObj.introduction) {
              renderCanvasText(isTa ? '1. கோட்பாட்டு வரையறை & அறிமுகம்:' : '1. Theoretical Definition & Introduction:', '#1e3a8a', true);
              renderCanvasText(ansObj.introduction, '#1F2347');
              textY += 10;
            }
            if (ansObj.architecture_types) {
              renderCanvasText(isTa ? '2. கட்டமைப்பு பிரிவுகள் & வகைகள்:' : '2. Architectural Scope & Types:', '#1e3a8a', true);
              renderCanvasText(ansObj.architecture_types, '#1F2347');
            }
          } else if (currentPage === 2) {
            if (ansObj.concrete_example) {
              renderCanvasText(isTa ? '3. நிஜ உலக பயன்பாடுகள் & உதாரணம்:' : '3. Concrete Real-World Example:', '#1e3a8a', true);
              renderCanvasText(ansObj.concrete_example, '#1F2347');
              textY += 10;
            }
            if (ansObj.operations) {
              renderCanvasText(isTa ? '4. செயல்பாட்டு விதிகள் & ஃபார்முலா:' : '4. Core Operations & Formulas:', '#065f46', true);
              renderCanvasText(ansObj.operations, '#065f46');
              textY += 10;
            }
            if (ansObj.program_code) {
              renderCanvasText(isTa ? 'நிரல் குறிமுறை (Code):' : 'Programming Code:', '#991b1b', true);
              renderCanvasText(ansObj.program_code.slice(0, 300), '#1F2347');
            }
          } else {
            if (ansObj.numerical_problem) {
              renderCanvasText(isTa ? '5. கணக்கீடு & மாதிரி தீர்வு:' : '5. Numerical Problem & Solution:', '#065f46', true);
              renderCanvasText(ansObj.numerical_problem, '#1F2347');
              textY += 10;
            }
            if (ansObj.tradeoffs_complexity) {
              renderCanvasText(isTa ? '6. நன்மைகள் & தேர்வு உத்தி:' : '6. Advantages & Exam Strategy:', '#1e3a8a', true);
              renderCanvasText(ansObj.tradeoffs_complexity, '#1F2347');
            }
          }
        } else if (is8Mark) {
          if (currentPage === 1) {
            if (ansObj.definition) {
              renderCanvasText(isTa ? '1. வரையறை & அடிப்படைக் கருத்து:' : '1. Definition & Core Concept:', '#1e3a8a', true);
              renderCanvasText(ansObj.definition, '#1F2347');
              textY += 10;
            }
            if (ansObj.architecture_structure) {
              renderCanvasText(isTa ? '2. கட்டமைப்பு விளக்கம்:' : '2. Architecture & Structure:', '#1e3a8a', true);
              renderCanvasText(ansObj.architecture_structure, '#1F2347');
            }
          } else {
            if (ansObj.operations) {
              renderCanvasText(isTa ? '3. செயல்பாடுகள் & ஃபார்முலா:' : '3. Core Operations & Formulas:', '#065f46', true);
              renderCanvasText(ansObj.operations, '#065f46');
              textY += 10;
            }
            if (ansObj.advantages_disadvantages) {
              renderCanvasText(isTa ? '4. நன்மைகள் & தேர்வுச் சுருக்கம்:' : '4. Advantages & University Summary:', '#1e3a8a', true);
              renderCanvasText(ansObj.advantages_disadvantages, '#1F2347');
            }
          }
        } else {
          // 2 or 3 marks
          renderCanvasText(isTa ? 'தேர்வு விடை:' : 'Exam Answer:', '#1e3a8a', true);
          renderCanvasText(ansObj.definition || rawString, '#1F2347');
        }
      } else {
        renderCanvasText(rawString, '#1F2347');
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
    if (ansObj) {
      if (is12Mark) {
        contentHtml = `
          <div class="page">
            <div class="page-header">Page 1 / 3 • Theoretical Definition & Architecture</div>
            <h3 class="heading">1. ${isTa ? 'கோட்பாட்டு வரையறை & அறிமுகம்' : 'Theoretical Definition & Introduction'}</h3>
            <p class="body-text highlight">${ansObj.introduction || ''}</p>
            <h3 class="heading">2. ${isTa ? 'கட்டமைப்பு பிரிவுகள் & வகைகள்' : 'Architectural Scope & Types'}</h3>
            <p class="body-text">${ansObj.architecture_types || ''}</p>
          </div>
          <div class="page-break"></div>
          <div class="page">
            <div class="page-header">Page 2 / 3 • Real-World Context & Working Operations</div>
            <h3 class="heading">3. ${isTa ? 'நிஜ உலக பயன்பாடுகள் & உதாரணம்' : 'Concrete Real-World Relevance'}</h3>
            <p class="body-text">${ansObj.concrete_example || ''}</p>
            <h3 class="heading formula">4. ${isTa ? 'செயல்பாட்டு விதிகள் & ஃபார்முலா' : 'Core Operations & Formulas'}</h3>
            <p class="body-text formula">${ansObj.operations || ''}</p>
            ${ansObj.program_code ? `<pre class="code-block">${ansObj.program_code}</pre>` : ''}
          </div>
          <div class="page-break"></div>
          <div class="page">
            <div class="page-header">Page 3 / 3 • Worked Problem & Exam Evaluation</div>
            <h3 class="heading">5. ${isTa ? 'கணக்கீடு & மாதிரி தீர்வு' : 'Numerical Problem & Derivation'}</h3>
            <p class="body-text">${ansObj.numerical_problem || ''}</p>
            <h3 class="heading">6. ${isTa ? 'நன்மைகள் & தேர்வு உத்தி' : 'Advantages & Exam Strategy'}</h3>
            <p class="body-text">${ansObj.tradeoffs_complexity || ''}</p>
          </div>
        `;
      } else if (is8Mark) {
        contentHtml = `
          <div class="page">
            <div class="page-header">Page 1 / 2 • Definition & Structure</div>
            <h3 class="heading">1. ${isTa ? 'வரையறை & அடிப்படைக் கருத்து' : 'Definition & Core Concept'}</h3>
            <p class="body-text highlight">${ansObj.definition || ''}</p>
            <h3 class="heading">2. ${isTa ? 'கட்டமைப்பு விளக்கம்' : 'Architecture & Structure'}</h3>
            <p class="body-text">${ansObj.architecture_structure || ''}</p>
          </div>
          <div class="page-break"></div>
          <div class="page">
            <div class="page-header">Page 2 / 2 • Operations & Exam Summary</div>
            <h3 class="heading formula">3. ${isTa ? 'செயல்பாடுகள் & ஃபார்முலா' : 'Core Operations & Formulas'}</h3>
            <p class="body-text formula">${ansObj.operations || ''}</p>
            ${ansObj.program_code ? `<pre class="code-block">${ansObj.program_code}</pre>` : ''}
            <h3 class="heading">4. ${isTa ? 'நன்மைகள் & தேர்வுச் சுருக்கம்' : 'Advantages & University Summary'}</h3>
            <p class="body-text">${ansObj.advantages_disadvantages || ''}</p>
          </div>
        `;
      } else {
        contentHtml = `
          <div class="page">
            <div class="page-header">Page 1 / 1 • University Answer</div>
            <h3 class="heading">${isTa ? 'தேர்வு விடை' : 'Exam Answer'}</h3>
            <p class="body-text">${ansObj.definition || rawString}</p>
          </div>
        `;
      }
    } else {
      contentHtml = `
        <div class="page">
          <div class="page-header">Page 1 / 1 • Notes</div>
          <p class="body-text">${rawString}</p>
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
            background-color: rgba(254, 240, 138, 0.65);
            padding: 2px 6px;
            border-radius: 4px;
            font-weight: 600;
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
            {ansObj.definition && (
              <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-4 space-y-1">
                <h5 className="font-bold text-teal-950 text-sm flex items-center gap-1.5 uppercase">
                  <FileText className="h-4 w-4 text-teal-700" />
                  1. {isTa ? 'வரையறை & அடிப்படைக் கருத்து:' : 'Definition & Core Concept:'}
                </h5>
                <p className="text-stone-800 text-sm whitespace-pre-line leading-relaxed pl-1 font-medium">
                  {ansObj.definition}
                </p>
              </div>
            )}
            {ansObj.architecture_structure && (
              <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-1">
                <h5 className="font-bold text-indigo-950 text-sm flex items-center gap-1.5 uppercase">
                  <Layers className="h-4 w-4 text-indigo-700" />
                  2. {isTa ? 'கட்டமைப்பு விளக்கம்:' : 'Architecture & Structure:'}
                </h5>
                <p className="text-stone-800 text-sm whitespace-pre-line leading-relaxed pl-1 font-medium">
                  {ansObj.architecture_structure}
                </p>
              </div>
            )}
            {ansObj.operations && (
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1">
                <h5 className="font-bold text-emerald-950 text-sm flex items-center gap-1.5 uppercase">
                  <Terminal className="h-4 w-4 text-emerald-700" />
                  3. {isTa ? 'செயல்பாடுகள் & ஃபார்முலா:' : 'Core Operations & Formulas:'}
                </h5>
                <p className="text-stone-800 text-sm whitespace-pre-line leading-relaxed pl-1 font-medium">
                  {ansObj.operations}
                </p>
              </div>
            )}
            {ansObj.advantages_disadvantages && (
              <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-4 space-y-1">
                <h5 className="font-bold text-rose-950 text-sm flex items-center gap-1.5 uppercase">
                  <BookOpen className="h-4 w-4 text-rose-700" />
                  4. {isTa ? 'நன்மைகள் & தேர்வுச் சுருக்கம்:' : 'Advantages & University Summary:'}
                </h5>
                <p className="text-stone-800 text-sm whitespace-pre-line leading-relaxed pl-1 font-medium">
                  {ansObj.advantages_disadvantages}
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 text-stone-800 text-sm whitespace-pre-line leading-relaxed font-medium">
            {rawString}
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

      {/* Notebook Ruled Page Content (Fixed dark ink on cream paper) */}
      <div className="relative pl-8 sm:pl-11 pr-5 py-5 text-[#1F2347] text-sm sm:text-base leading-[28px] min-h-[300px]">
        {/* 12-Mark 3-Page Flow */}
        {is12Mark && ansObj && (
          <div className="space-y-4 animate-fade-in">
            {currentPage === 1 && (
              <>
                {ansObj.introduction && (
                  <div>
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-blue-300 decoration-2 underline-offset-4">
                      1. {isTa ? 'கோட்பாட்டு வரையறை & அறிமுகம்:' : 'Theoretical Definition & Introduction:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      <span className="bg-yellow-200/75 text-[#1F2347] px-1 py-0.5 rounded font-semibold">
                        {ansObj.introduction}
                      </span>
                    </p>
                  </div>
                )}
                {ansObj.architecture_types && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-indigo-300 decoration-2 underline-offset-4">
                      2. {isTa ? 'கட்டமைப்பு பிரிவுகள் & வகைகள்:' : 'Architectural Scope & Types:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {ansObj.architecture_types}
                    </p>
                  </div>
                )}
              </>
            )}

            {currentPage === 2 && (
              <>
                {ansObj.concrete_example && (
                  <div>
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-amber-400 decoration-2 underline-offset-4">
                      3. {isTa ? 'நிஜ உலக பயன்பாடுகள் & உதாரணம்:' : 'Concrete Real-World Relevance:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {ansObj.concrete_example}
                    </p>
                  </div>
                )}
                {ansObj.operations && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#065f46] text-base sm:text-lg underline decoration-emerald-400 decoration-2 underline-offset-4">
                      4. {isTa ? 'செயல்பாட்டு விதிகள் & ஃபார்முலா:' : 'Core Operations & Formulas:'}
                    </h5>
                    <div className="my-2 p-3 rounded-xl border border-emerald-300 bg-emerald-50/70 text-[#065f46] font-bold shadow-2xs leading-[26px]">
                      {ansObj.operations}
                    </div>
                  </div>
                )}
                {ansObj.program_code && ansObj.program_code.trim().length > 5 && (
                  <div className="my-2 rounded-xl bg-stone-900 p-3 text-emerald-300 font-mono text-xs overflow-x-auto shadow-inner leading-normal font-sans">
                    <div className="flex items-center justify-between pb-1 border-b border-stone-800 text-stone-400">
                      <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">
                        {isTa ? 'நிரல் குறியீடு' : 'Program Code'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(ansObj.program_code)}
                        className="text-[10px] text-teal-400 hover:text-teal-300 flex items-center gap-1"
                      >
                        {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        {copiedCode ? (isTa ? 'நகலெடுக்கப்பட்டது' : 'Copied') : (isTa ? 'நகலெடு' : 'Copy')}
                      </button>
                    </div>
                    <pre className="mt-1">{ansObj.program_code}</pre>
                  </div>
                )}
              </>
            )}

            {currentPage === 3 && (
              <>
                {ansObj.numerical_problem && (
                  <div>
                    <h5 className="font-bold text-[#065f46] text-base sm:text-lg underline decoration-teal-400 decoration-2 underline-offset-4">
                      5. {isTa ? 'கணக்கீடு & மாதிரி தீர்வு:' : 'Numerical Problem & Derivation:'}
                    </h5>
                    <div className="my-2 p-3 rounded-xl border border-teal-200 bg-teal-50/60 text-[#1F2347] font-medium shadow-2xs leading-[26px]">
                      {ansObj.numerical_problem}
                    </div>
                  </div>
                )}
                {ansObj.tradeoffs_complexity && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-rose-300 decoration-2 underline-offset-4">
                      6. {isTa ? 'நன்மைகள், வரம்புகள் & தேர்வு உத்தி:' : 'Advantages & Exam Strategy:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {ansObj.tradeoffs_complexity}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 8-Mark 2-Page Flow */}
        {is8Mark && ansObj && (
          <div className="space-y-4 animate-fade-in">
            {currentPage === 1 ? (
              <>
                {ansObj.definition && (
                  <div>
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-blue-300 decoration-2 underline-offset-4">
                      1. {isTa ? 'வரையறை & அடிப்படைக் கருத்து:' : 'Definition & Core Concept:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      <span className="bg-yellow-200/75 text-[#1F2347] px-1 py-0.5 rounded font-semibold">
                        {ansObj.definition}
                      </span>
                    </p>
                  </div>
                )}
                {ansObj.architecture_structure && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-indigo-300 decoration-2 underline-offset-4">
                      2. {isTa ? 'கட்டமைப்பு விளக்கம்:' : 'Architecture & Structure:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {ansObj.architecture_structure}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                {ansObj.operations && (
                  <div>
                    <h5 className="font-bold text-[#065f46] text-base sm:text-lg underline decoration-emerald-400 decoration-2 underline-offset-4">
                      3. {isTa ? 'செயல்பாடுகள் & ஃபார்முலா:' : 'Core Operations & Formulas:'}
                    </h5>
                    <div className="my-2 p-3 rounded-xl border border-emerald-300 bg-emerald-50/70 text-[#065f46] font-bold shadow-2xs leading-[26px]">
                      {ansObj.operations}
                    </div>
                  </div>
                )}
                {ansObj.program_code && ansObj.program_code.trim().length > 5 && (
                  <div className="my-2 rounded-xl bg-stone-900 p-3 text-emerald-300 font-mono text-xs overflow-x-auto shadow-inner leading-normal font-sans">
                    <div className="flex items-center justify-between pb-1 border-b border-stone-800 text-stone-400">
                      <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">
                        {isTa ? 'நிரல் குறியீடு' : 'Program Code'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(ansObj.program_code)}
                        className="text-[10px] text-teal-400 hover:text-teal-300 flex items-center gap-1"
                      >
                        {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        {copiedCode ? (isTa ? 'நகலெடுக்கப்பட்டது' : 'Copied') : (isTa ? 'நகலெடு' : 'Copy')}
                      </button>
                    </div>
                    <pre className="mt-1">{ansObj.program_code}</pre>
                  </div>
                )}
                {ansObj.advantages_disadvantages && (
                  <div className="pt-2">
                    <h5 className="font-bold text-[#1e3a8a] text-base sm:text-lg underline decoration-rose-300 decoration-2 underline-offset-4">
                      4. {isTa ? 'நன்மைகள் & தேர்வுச் சுருக்கம்:' : 'Advantages & University Summary:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {ansObj.advantages_disadvantages}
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
            {ansObj ? (
              <>
                {ansObj.definition && (
                  <div>
                    <h5 className="font-bold text-[#1e3a8a] text-base underline decoration-blue-300 decoration-2 underline-offset-4">
                      {isTa ? 'வரையறை & விளக்கம்:' : 'Definition & Core Concept:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      <span className="bg-yellow-200/75 text-[#1F2347] px-1 py-0.5 rounded font-semibold">
                        {ansObj.definition}
                      </span>
                    </p>
                  </div>
                )}
                {ansObj.key_points && (
                  <div className="pt-1">
                    <h5 className="font-bold text-[#065f46] text-sm underline decoration-emerald-300 decoration-2 underline-offset-4">
                      {isTa ? 'முக்கிய குறிப்புகள்:' : 'Key Principles:'}
                    </h5>
                    <p className="font-medium whitespace-pre-line pt-1 text-[#1F2347]">
                      {ansObj.key_points}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="font-medium whitespace-pre-line text-[#1F2347]">
                <span className="bg-yellow-200/75 text-[#1F2347] px-1 py-0.5 rounded font-semibold">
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
