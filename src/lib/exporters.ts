import * as XLSX from 'xlsx';
import { formatP, generateApaReport } from './apaReport.ts';
import type { FullAnalysisResult, Language } from '../types.ts';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function csvEscape(v: string | number | boolean): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportDescriptiveCsv(analysis: FullAnalysisResult, lang: Language): void {
  const headers =
    lang === 'tr'
      ? ['Değişken', 'N', 'Eksik', 'Ortalama (M)', 'SS (SD)', 'Medyan', 'IQR', 'Min', 'Maks', 'Çarpıklık', 'Basıklık', 'Normal mi?']
      : ['Variable', 'N', 'Missing', 'Mean (M)', 'SD', 'Median', 'IQR', 'Min', 'Max', 'Skewness', 'Kurtosis', 'Normal'];
  const rows = analysis.descriptives.map((d) => [
    d.column,
    d.n,
    d.missing,
    d.mean.toFixed(3),
    d.sd.toFixed(3),
    d.median.toFixed(3),
    d.iqr.toFixed(3),
    d.min.toFixed(3),
    d.max.toFixed(3),
    d.skewness.toFixed(3),
    d.kurtosis.toFixed(3),
    d.isNormal ? (lang === 'tr' ? 'Evet' : 'Yes') : lang === 'tr' ? 'Hayır' : 'No',
  ]);
  const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'statpilot-descriptives.csv');
}

export function exportExcelWorkbook(analysis: FullAnalysisResult, lang: Language): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Descriptives
  const descSheet = XLSX.utils.json_to_sheet(
    analysis.descriptives.map((d) => ({
      Variable: d.column,
      N: d.n,
      Missing: d.missing,
      Mean: Number(d.mean.toFixed(4)),
      SD: Number(d.sd.toFixed(4)),
      Median: Number(d.median.toFixed(4)),
      IQR: Number(d.iqr.toFixed(4)),
      Min: Number(d.min.toFixed(4)),
      Max: Number(d.max.toFixed(4)),
      Skewness: Number(d.skewness.toFixed(4)),
      Kurtosis: Number(d.kurtosis.toFixed(4)),
      Jarque_Bera: Number(d.jarqueBera.toFixed(4)),
      Normal_PlusMinus1_5: d.isNormal ? 'Yes' : 'No',
    }))
  );
  XLSX.utils.book_append_sheet(wb, descSheet, '1_Descriptives');

  // Sheet 2: Reliability
  if (analysis.reliability) {
    const relRows = [
      {
        Item: 'OVERALL CRONBACH ALPHA',
        Mean: '',
        SD: '',
        Corrected_Item_Total_r: '',
        Alpha_If_Deleted: Number(analysis.reliability.alpha.toFixed(4)),
      },
      ...analysis.reliability.itemStats.map((item) => ({
        Item: item.name,
        Mean: Number(item.mean.toFixed(4)),
        SD: Number(item.sd.toFixed(4)),
        Corrected_Item_Total_r: Number(item.correctedItemTotalR.toFixed(4)),
        Alpha_If_Deleted: Number(item.alphaIfDeleted.toFixed(4)),
      })),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(relRows), '2_Reliability_Alpha');
  }

  // Sheet 3: Group Tests
  const groupRows = [
    ...analysis.twoGroupTests.map((t) => ({
      Test_Type: 'Two-Group (Welch t / Mann-Whitney U)',
      Group_Variable: t.groupVar,
      Dependent_Variable: t.dependentVar,
      Recommended: t.recommendedTest,
      Stat_Primary:
        t.recommendedTest === 'welchT'
          ? `t(${t.welchT.df.toFixed(1)}) = ${t.welchT.t.toFixed(3)}`
          : `U = ${t.mannWhitney.u.toFixed(1)}, z = ${t.mannWhitney.z.toFixed(3)}`,
      p_value: Number((t.recommendedTest === 'welchT' ? t.welchT.p : t.mannWhitney.p).toFixed(5)),
      Effect_Size:
        t.recommendedTest === 'welchT'
          ? `d = ${t.welchT.cohensD.toFixed(3)}`
          : `r = ${t.mannWhitney.rankBiserialR.toFixed(3)}`,
      Significant_005: (t.recommendedTest === 'welchT' ? t.welchT.significant : t.mannWhitney.significant)
        ? 'Yes'
        : 'No',
    })),
    ...analysis.multiGroupTests.map((m) => ({
      Test_Type: 'Multi-Group (ANOVA / Kruskal-Wallis)',
      Group_Variable: m.groupVar,
      Dependent_Variable: m.dependentVar,
      Recommended: m.recommendedTest,
      Stat_Primary:
        m.recommendedTest === 'anova'
          ? `F(${m.anova.dfBetween}, ${m.anova.dfWithin}) = ${m.anova.f.toFixed(3)}`
          : `H(${m.kruskalWallis.df}) = ${m.kruskalWallis.h.toFixed(3)}`,
      p_value: Number((m.recommendedTest === 'anova' ? m.anova.p : m.kruskalWallis.p).toFixed(5)),
      Effect_Size: m.recommendedTest === 'anova' ? `eta2 = ${m.anova.etaSquared.toFixed(3)}` : '',
      Significant_005: (m.recommendedTest === 'anova' ? m.anova.significant : m.kruskalWallis.significant)
        ? 'Yes'
        : 'No',
    })),
  ];
  if (groupRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(groupRows), '3_Group_Tests');
  }

  // Sheet 4: Correlations
  if (analysis.correlations.length > 0) {
    const corrRows = analysis.correlations.map((c) => ({
      Variable_X: c.varX,
      Variable_Y: c.varY,
      N: c.n,
      Pearson_r: Number(c.pearsonR.toFixed(4)),
      Pearson_p: Number(c.pearsonP.toFixed(5)),
      Spearman_rho: Number(c.spearmanRho.toFixed(4)),
      Spearman_p: Number(c.spearmanP.toFixed(5)),
      Recommended: c.recommendedTest,
      Significant_005: c.significant ? 'Yes' : 'No',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(corrRows), '4_Correlations');
  }

  // Sheet 5: Regression & Chi-Square
  const advRows = [
    ...analysis.regressions.map((r) => ({
      Type: 'OLS Simple Regression',
      Var_A: r.predictor,
      Var_B: r.outcome,
      N: r.n,
      Statistic: `F(1, ${r.df}) = ${r.fStat.toFixed(3)}, B = ${r.slope.toFixed(3)}`,
      R2_or_V: `R2 = ${r.rSquared.toFixed(3)}`,
      p_value: Number(r.p.toFixed(5)),
    })),
    ...analysis.chiSquares.map((chi) => ({
      Type: 'Chi-Square Independence',
      Var_A: chi.varA,
      Var_B: chi.varB,
      N: chi.n,
      Statistic: `chi2(${chi.df}) = ${chi.chi2.toFixed(3)}`,
      R2_or_V: `V = ${chi.cramersV.toFixed(3)}`,
      p_value: Number(chi.p.toFixed(5)),
    })),
  ];
  if (advRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(advRows), '5_Regression_ChiSq');
  }

  // Sheet 6: APA Commentary
  const apa = generateApaReport(analysis, lang);
  const apaRows = apa.flatMap((sec) =>
    sec.paragraphs.map((text, idx) => ({
      Section: idx === 0 ? sec.title : '',
      APA_7_Commentary: text,
    }))
  );
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(apaRows), '6_APA_Commentary');

  XLSX.writeFile(wb, `statpilot-analysis-${lang}.xlsx`);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportApaWordDoc(analysis: FullAnalysisResult, lang: Language): void {
  const apa = generateApaReport(analysis, lang);
  const descRows = analysis.descriptives
    .map(
      (d) => `
      <tr>
        <td>${escapeHtml(d.column)}</td>
        <td>${d.n}</td>
        <td>${d.mean.toFixed(2)}</td>
        <td>${d.sd.toFixed(2)}</td>
        <td>${d.median.toFixed(2)}</td>
        <td>${d.iqr.toFixed(2)}</td>
        <td>${d.skewness.toFixed(2)}</td>
        <td>${d.kurtosis.toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const twoGroupRows = analysis.twoGroupTests
    .map(
      (t) => `
      <tr>
        <td>${escapeHtml(t.dependentVar)} (${escapeHtml(t.groupVar)})</td>
        <td>${escapeHtml(t.groupA.name)}: ${t.groupA.mean.toFixed(2)} (${t.groupA.sd.toFixed(2)})</td>
        <td>${escapeHtml(t.groupB.name)}: ${t.groupB.mean.toFixed(2)} (${t.groupB.sd.toFixed(2)})</td>
        <td>${t.recommendedTest === 'welchT' ? `<i>t</i>(${t.welchT.df.toFixed(1)}) = ${t.welchT.t.toFixed(2)}` : `<i>U</i> = ${t.mannWhitney.u.toFixed(1)}`}</td>
        <td><i>p</i> ${formatP(t.recommendedTest === 'welchT' ? t.welchT.p : t.mannWhitney.p)}</td>
        <td>${t.recommendedTest === 'welchT' ? `<i>d</i> = ${t.welchT.cohensD.toFixed(2)}` : `<i>r</i> = ${t.mannWhitney.rankBiserialR.toFixed(2)}`}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="${lang}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(analysis.datasetName)}</title>
<style>
  @page { size: A4; margin: 2.5cm; }
  body { font-family: "Times New Roman", serif; font-size: 12pt; line-height: 1.5; color: #111; }
  h1 { font-size: 14pt; margin-bottom: 4pt; }
  h2 { font-size: 12pt; margin-top: 16pt; margin-bottom: 6pt; }
  p { margin: 0 0 8pt 0; text-align: justify; }
  .note { font-size: 10pt; font-style: italic; margin-top: 4pt; color: #333; }
  table { width: 100%; border-collapse: collapse; margin: 10pt 0; font-size: 10.5pt; }
  th { border-top: 1.5pt solid #000; border-bottom: 0.75pt solid #000; padding: 4pt 6pt; text-align: left; font-weight: bold; }
  td { padding: 3.5pt 6pt; text-align: left; }
  tr:last-child td { border-bottom: 1.5pt solid #000; }
</style>
</head>
<body>
  <h1>${lang === 'tr' ? 'StatPilot — APA 7 İstatistiksel Analiz Raporu' : 'StatPilot — APA 7 Statistical Analysis Report'}</h1>
  <p><strong>${lang === 'tr' ? 'Veri Seti' : 'Dataset'}:</strong> ${escapeHtml(analysis.datasetName)} &nbsp;|&nbsp; <strong><i>N</i> = ${analysis.rowCount}</strong></p>

  <h2>${lang === 'tr' ? 'Tablo 1. Tanımlayıcı İstatistikler ve Normallik Bulguları' : 'Table 1. Descriptive Statistics and Normality Coefficients'}</h2>
  <table>
    <thead>
      <tr>
        <th>${lang === 'tr' ? 'Değişken' : 'Variable'}</th>
        <th><i>n</i></th>
        <th><i>M</i></th>
        <th><i>SD</i></th>
        <th><i>Mdn</i></th>
        <th>IQR</th>
        <th>${lang === 'tr' ? 'Çarpıklık' : 'Skewness'}</th>
        <th>${lang === 'tr' ? 'Basıklık' : 'Kurtosis'}</th>
      </tr>
    </thead>
    <tbody>${descRows}</tbody>
  </table>
  <p class="note">${lang === 'tr' ? 'Not. Çarpıklık ve basıklık değerlerinin ±1.50 aralığında olması normal dağılım varsayımının karşılandığına işaret etmektedir.' : 'Note. Skewness and kurtosis values within ±1.50 indicate acceptable univariate normality.'}</p>

  ${
    twoGroupRows
      ? `<h2>${lang === 'tr' ? 'Tablo 2. İki Grup Karşılaştırma Bulguları' : 'Table 2. Two-Group Comparison Summary'}</h2>
         <table>
           <thead>
             <tr>
               <th>${lang === 'tr' ? 'Değişken (Grup)' : 'Variable (Group)'}</th>
               <th>${lang === 'tr' ? 'Grup A M (SD)' : 'Group A M (SD)'}</th>
               <th>${lang === 'tr' ? 'Grup B M (SD)' : 'Group B M (SD)'}</th>
               <th>${lang === 'tr' ? 'Test İstatistiği' : 'Statistic'}</th>
               <th><i>p</i></th>
               <th>${lang === 'tr' ? 'Etki Büyüklüğü' : 'Effect Size'}</th>
             </tr>
           </thead>
           <tbody>${twoGroupRows}</tbody>
         </table>`
      : ''
  }

  ${apa
    .map(
      (sec) => `
      <h2>${escapeHtml(sec.title)}</h2>
      ${sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
    `
    )
    .join('')}

  <p class="note">${lang === 'tr' ? 'Bu rapor %100 tarayıcı içinde (sıfır veri yükleme) StatPilot tarafından üretilmiştir.' : 'Generated 100% locally in-browser (zero upload) with StatPilot.'}</p>
</body>
</html>`;

  downloadBlob(
    new Blob(['\uFEFF', html], { type: 'application/msword;charset=utf-8' }),
    `statpilot-apa7-report-${lang}.doc`
  );
}
