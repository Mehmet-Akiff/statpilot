import type { ApaSection, FullAnalysisResult, Language } from '../types.ts';

export function formatP(p: number): string {
  if (p < 0.001) return '< .001';
  return `= ${p.toFixed(3).replace(/^0/, '')}`;
}

function fmt(n: number, digits = 2): string {
  return Number.isFinite(n) ? n.toFixed(digits) : '0.00';
}

function alphaLabel(interp: string, lang: Language): string {
  if (lang === 'tr') {
    const map: Record<string, string> = {
      excellent: 'mükemmel düzeyde güvenilir',
      good: 'yüksek düzeyde güvenilir',
      acceptable: 'kabul edilebilir düzeyde güvenilir',
      questionable: 'sorgulanabilir düzeyde güvenilir',
      poor: 'düşük güvenilirlik düzeyinde',
    };
    return map[interp] ?? 'düşük güvenilirlik düzeyinde';
  }
  const map: Record<string, string> = {
    excellent: 'excellent internal consistency',
    good: 'good internal consistency',
    acceptable: 'acceptable internal consistency',
    questionable: 'questionable internal consistency',
    poor: 'poor internal consistency',
  };
  return map[interp] ?? 'low internal consistency';
}

function effectLabelD(d: number, lang: Language): string {
  const abs = Math.abs(d);
  if (lang === 'tr') {
    if (abs >= 0.8) return 'büyük';
    if (abs >= 0.5) return 'orta';
    if (abs >= 0.2) return 'küçük';
    return 'ihmal edilebilir';
  }
  if (abs >= 0.8) return 'large';
  if (abs >= 0.5) return 'medium';
  if (abs >= 0.2) return 'small';
  return 'negligible';
}

function corrStrength(r: number, lang: Language): string {
  const abs = Math.abs(r);
  const dir = r >= 0 ? (lang === 'tr' ? 'pozitif' : 'positive') : lang === 'tr' ? 'negatif' : 'negative';
  if (lang === 'tr') {
    if (abs >= 0.7) return `${dir} yönlü güçlü`;
    if (abs >= 0.4) return `${dir} yönlü orta düzeyde`;
    if (abs >= 0.2) return `${dir} yönlü zayıf`;
    return 'çok zayıf / ihmal edilebilir';
  }
  if (abs >= 0.7) return `strong ${dir}`;
  if (abs >= 0.4) return `moderate ${dir}`;
  if (abs >= 0.2) return `weak ${dir}`;
  return 'very weak / negligible';
}

export function generateApaReport(
  analysis: FullAnalysisResult,
  lang: Language
): ApaSection[] {
  const sections: ApaSection[] = [];

  // 1. Descriptive Statistics & Normality (FREE preview)
  if (analysis.descriptives.length > 0) {
    const normalCount = analysis.descriptives.filter((d) => d.isNormal).length;
    const totalCount = analysis.descriptives.length;
    const first = analysis.descriptives[0];
    const paragraphs: string[] = [];

    if (lang === 'tr') {
      paragraphs.push(
        `Çalışma kapsamında toplam N = ${analysis.rowCount} katılımcıdan elde edilen ${analysis.columnCount} değişken analiz edilmiştir. Değişkenlerin normal dağılım varsayımını test etmek amacıyla çarpıklık (skewness) ve basıklık (kurtosis) katsayıları incelenmiştir (Tabachnick & Fidell, 2013; ±1.50 kabul eşiği).`
      );
      paragraphs.push(
        `İncelenen ${totalCount} sürekli/Likert değişkenin ${normalCount} tanesi normal dağılım ölçütünü karşılamaktadır. Örnek olarak "${first.column}" değişkeninin ortalaması M = ${fmt(first.mean)} (SD = ${fmt(first.sd)}, Medyan = ${fmt(first.median)}, IQR = ${fmt(first.iqr)}, Çarpıklık = ${fmt(first.skewness)}, Basıklık = ${fmt(first.kurtosis)}) olarak hesaplanmıştır.`
      );
    } else {
      paragraphs.push(
        `Data from N = ${analysis.rowCount} participants across ${analysis.columnCount} variables were analyzed. Normality assumptions were evaluated using skewness and excess kurtosis coefficients following Tabachnick and Fidell's (2013) ±1.50 threshold.`
      );
      paragraphs.push(
        `${normalCount} of ${totalCount} numeric/Likert variables met the normality criterion. For example, "${first.column}" yielded M = ${fmt(first.mean)}, SD = ${fmt(first.sd)}, Mdn = ${fmt(first.median)}, IQR = ${fmt(first.iqr)} (skewness = ${fmt(first.skewness)}, kurtosis = ${fmt(first.kurtosis)}).`
      );
    }

    sections.push({
      id: 'descriptives',
      title:
        lang === 'tr'
          ? '1. Tanımlayıcı İstatistikler ve Normallik Değerlendirmesi'
          : '1. Descriptive Statistics and Normality Assessment',
      paragraphs,
      isFreePreview: true,
    });
  }

  // 2. Reliability Analysis (Cronbach's Alpha)
  if (analysis.reliability) {
    const r = analysis.reliability;
    const text =
      lang === 'tr'
        ? `Araştırmada kullanılan ${r.k} maddelik ölçeğin iç tutarlılık güvenilirliği Cronbach Alfa (α) katsayısı ile değerlendirilmiştir (n = ${r.n}). Analiz sonucunda ölçeğin α = ${fmt(r.alpha, 3)} değerine sahip olduğu ve ${alphaLabel(r.interpretation, 'tr')} olduğu belirlenmiştir (George & Mallery, 2019).`
        : `Internal consistency of the ${r.k}-item scale was assessed using Cronbach's alpha (n = ${r.n}). The scale demonstrated ${alphaLabel(r.interpretation, 'en')} (α = ${fmt(r.alpha, 3)}; George & Mallery, 2019).`;

    sections.push({
      id: 'reliability',
      title: lang === 'tr' ? '2. Güvenilirlik Analizi (Cronbach’s Alpha)' : '2. Reliability Analysis (Cronbach’s Alpha)',
      paragraphs: [text],
      isFreePreview: false,
    });
  }

  // 3. Two-Group Comparisons
  if (analysis.twoGroupTests.length > 0) {
    const paragraphs = analysis.twoGroupTests.map((t) => {
      if (t.recommendedTest === 'welchT') {
        if (lang === 'tr') {
          return t.welchT.significant
            ? `"${t.groupVar}" değişkenine göre "${t.dependentVar}" puanlarını karşılaştırmak için yapılan Welch bağımsız örneklemler t-testi sonucunda ${t.groupA.name} (M = ${fmt(t.groupA.mean)}, SD = ${fmt(t.groupA.sd)}, n = ${t.groupA.n}) ile ${t.groupB.name} (M = ${fmt(t.groupB.mean)}, SD = ${fmt(t.groupB.sd)}, n = ${t.groupB.n}) grupları arasında istatistiksel olarak anlamlı bir fark bulunmuştur, t(${fmt(t.welchT.df, 1)}) = ${fmt(t.welchT.t)}, p ${formatP(t.welchT.p)}, d = ${fmt(t.welchT.cohensD)} (${effectLabelD(t.welchT.cohensD, 'tr')} etki büyüklüğü).`
            : `"${t.groupVar}" değişkenine göre "${t.dependentVar}" puanlarında ${t.groupA.name} (M = ${fmt(t.groupA.mean)}, SD = ${fmt(t.groupA.sd)}) ve ${t.groupB.name} (M = ${fmt(t.groupB.mean)}, SD = ${fmt(t.groupB.sd)}) grupları arasında istatistiksel olarak anlamlı bir fark saptanmamıştır, t(${fmt(t.welchT.df, 1)}) = ${fmt(t.welchT.t)}, p ${formatP(t.welchT.p)}, d = ${fmt(t.welchT.cohensD)}.`;
        }
        return t.welchT.significant
          ? `A Welch independent-samples t-test revealed a statistically significant difference in "${t.dependentVar}" between ${t.groupA.name} (M = ${fmt(t.groupA.mean)}, SD = ${fmt(t.groupA.sd)}, n = ${t.groupA.n}) and ${t.groupB.name} (M = ${fmt(t.groupB.mean)}, SD = ${fmt(t.groupB.sd)}, n = ${t.groupB.n}), t(${fmt(t.welchT.df, 1)}) = ${fmt(t.welchT.t)}, p ${formatP(t.welchT.p)}, d = ${fmt(t.welchT.cohensD)} (${effectLabelD(t.welchT.cohensD, 'en')} effect).`
          : `A Welch independent-samples t-test indicated no statistically significant difference in "${t.dependentVar}" between ${t.groupA.name} (M = ${fmt(t.groupA.mean)}, SD = ${fmt(t.groupA.sd)}) and ${t.groupB.name} (M = ${fmt(t.groupB.mean)}, SD = ${fmt(t.groupB.sd)}), t(${fmt(t.welchT.df, 1)}) = ${fmt(t.welchT.t)}, p ${formatP(t.welchT.p)}, d = ${fmt(t.welchT.cohensD)}.`;
      }
      if (lang === 'tr') {
        return `Parametrik olmayan Mann-Whitney U testi sonucunda "${t.groupVar}" değişkenine göre "${t.dependentVar}" puanları ${t.groupA.name} (Mdn = ${fmt(t.groupA.median)}, Sıra Ort. = ${fmt(t.groupA.meanRank)}) ve ${t.groupB.name} (Mdn = ${fmt(t.groupB.median)}, Sıra Ort. = ${fmt(t.groupB.meanRank)}) arasında ${t.mannWhitney.significant ? 'anlamlı biçimde farklılaşmıştır' : 'anlamlı bir fark göstermemiştir'}, U = ${fmt(t.mannWhitney.u, 1)}, z = ${fmt(t.mannWhitney.z)}, p ${formatP(t.mannWhitney.p)}, r = ${fmt(t.mannWhitney.rankBiserialR)}.`;
      }
      return `A Mann-Whitney U test showed that "${t.dependentVar}" scores ${t.mannWhitney.significant ? 'differed significantly' : 'did not differ significantly'} between ${t.groupA.name} (Mdn = ${fmt(t.groupA.median)}, mean rank = ${fmt(t.groupA.meanRank)}) and ${t.groupB.name} (Mdn = ${fmt(t.groupB.median)}, mean rank = ${fmt(t.groupB.meanRank)}), U = ${fmt(t.mannWhitney.u, 1)}, z = ${fmt(t.mannWhitney.z)}, p ${formatP(t.mannWhitney.p)}, r = ${fmt(t.mannWhitney.rankBiserialR)}.`;
    });

    sections.push({
      id: 'two-group',
      title:
        lang === 'tr'
          ? '3. İki Grup Karşılaştırmaları (Welch t-Testi / Mann-Whitney U)'
          : '3. Two-Group Comparisons (Welch t-Test / Mann-Whitney U)',
      paragraphs,
      isFreePreview: false,
    });
  }

  // 4. Multi-Group Comparisons (ANOVA / Kruskal-Wallis)
  if (analysis.multiGroupTests.length > 0) {
    const paragraphs = analysis.multiGroupTests.map((m) => {
      if (m.recommendedTest === 'anova') {
        if (lang === 'tr') {
          return `"${m.groupVar}" grupları arasında "${m.dependentVar}" puanlarını karşılaştıran tek yönlü varyans analizi (ANOVA) sonucunda gruplar arasında ${m.anova.significant ? 'istatistiksel olarak anlamlı bir fark bulunmuştur' : 'istatistiksel olarak anlamlı bir fark saptanmamıştır'}, F(${m.anova.dfBetween}, ${m.anova.dfWithin}) = ${fmt(m.anova.f)}, p ${formatP(m.anova.p)}, η² = ${fmt(m.anova.etaSquared, 3)}.`;
        }
        return `A one-way ANOVA examining "${m.dependentVar}" across "${m.groupVar}" groups showed ${m.anova.significant ? 'a statistically significant effect' : 'no statistically significant difference'}, F(${m.anova.dfBetween}, ${m.anova.dfWithin}) = ${fmt(m.anova.f)}, p ${formatP(m.anova.p)}, η² = ${fmt(m.anova.etaSquared, 3)}.`;
      }
      if (lang === 'tr') {
        return `Kruskal-Wallis H testi sonucunda "${m.groupVar}" kategorilerine göre "${m.dependentVar}" puanları arasında ${m.kruskalWallis.significant ? 'anlamlı fark bulunmuştur' : 'anlamlı fark saptanmamıştır'}, H(${m.kruskalWallis.df}) = ${fmt(m.kruskalWallis.h)}, p ${formatP(m.kruskalWallis.p)}.`;
      }
      return `A Kruskal-Wallis H test revealed ${m.kruskalWallis.significant ? 'a significant difference' : 'no significant difference'} in "${m.dependentVar}" across "${m.groupVar}" categories, H(${m.kruskalWallis.df}) = ${fmt(m.kruskalWallis.h)}, p ${formatP(m.kruskalWallis.p)}.`;
    });

    sections.push({
      id: 'multi-group',
      title:
        lang === 'tr'
          ? '4. Çoklu Grup Karşılaştırmaları (Tek Yönlü ANOVA / Kruskal-Wallis)'
          : '4. Multi-Group Comparisons (One-Way ANOVA / Kruskal-Wallis)',
      paragraphs,
      isFreePreview: false,
    });
  }

  // 5. Correlations
  if (analysis.correlations.length > 0) {
    const paragraphs = analysis.correlations.slice(0, 6).map((c) => {
      const val = c.recommendedTest === 'pearson' ? c.pearsonR : c.spearmanRho;
      const pVal = c.recommendedTest === 'pearson' ? c.pearsonP : c.spearmanP;
      const sym = c.recommendedTest === 'pearson' ? 'r' : 'rₛ';
      if (lang === 'tr') {
        return `"${c.varX}" ve "${c.varY}" değişkenleri arasındaki ilişki ${c.recommendedTest === 'pearson' ? 'Pearson' : 'Spearman'} korelasyon analizi ile incelenmiş (n = ${c.n}); ${corrStrength(val, 'tr')} ve ${c.significant ? 'istatistiksel olarak anlamlı bir ilişki bulunmuştur' : 'istatistiksel olarak anlamlı olmayan bir ilişki gözlenmiştir'}, ${sym}(${c.pearsonDf}) = ${fmt(val, 3)}, p ${formatP(pVal)}.`;
      }
      return `A ${c.recommendedTest === 'pearson' ? 'Pearson' : 'Spearman'} correlation (n = ${c.n}) between "${c.varX}" and "${c.varY}" indicated a ${corrStrength(val, 'en')}, ${c.significant ? 'statistically significant' : 'statistically non-significant'} association, ${sym}(${c.pearsonDf}) = ${fmt(val, 3)}, p ${formatP(pVal)}.`;
    });

    sections.push({
      id: 'correlations',
      title:
        lang === 'tr'
          ? '5. Korelasyon Analizleri (Pearson r / Spearman ρ)'
          : '5. Correlation Analyses (Pearson r / Spearman ρ)',
      paragraphs,
      isFreePreview: false,
    });
  }

  // 6. Simple Linear Regression
  if (analysis.regressions.length > 0) {
    const paragraphs = analysis.regressions.map((reg) => {
      if (lang === 'tr') {
        return `"${reg.predictor}" değişkeninin "${reg.outcome}" üzerindeki etkisini test etmek amacıyla basit doğrusal regresyon analizi yapılmıştır. Kurulan model ${reg.significant ? 'istatistiksel olarak anlamlıdır' : 'anlamlı değildir'}, F(1, ${reg.df}) = ${fmt(reg.fStat)}, p ${formatP(reg.p)}, R² = ${fmt(reg.rSquared, 3)} (Düzeltilmiş R² = ${fmt(reg.adjRSquared, 3)}). "${reg.predictor}" değişkeni, "${reg.outcome}" puanındaki varyansın %${fmt(reg.rSquared * 100, 1)}'ini açıklamaktadır (B = ${fmt(reg.slope, 3)}, SE = ${fmt(reg.seSlope, 3)}, t = ${fmt(reg.t)}, p ${formatP(reg.p)}).`;
      }
      return `Simple linear regression tested whether "${reg.predictor}" predicts "${reg.outcome}". The overall regression model was ${reg.significant ? 'statistically significant' : 'not statistically significant'}, F(1, ${reg.df}) = ${fmt(reg.fStat)}, p ${formatP(reg.p)}, R² = ${fmt(reg.rSquared, 3)} (Adjusted R² = ${fmt(reg.adjRSquared, 3)}), accounting for ${fmt(reg.rSquared * 100, 1)}% of the variance (B = ${fmt(reg.slope, 3)}, SE = ${fmt(reg.seSlope, 3)}, t = ${fmt(reg.t)}, p ${formatP(reg.p)}).`;
    });

    sections.push({
      id: 'regression',
      title:
        lang === 'tr'
          ? '6. Basit Doğrusal Regresyon Bulguları'
          : '6. Simple Linear Regression Findings',
      paragraphs,
      isFreePreview: false,
    });
  }

  // 7. Chi-Square Independence
  if (analysis.chiSquares.length > 0) {
    const paragraphs = analysis.chiSquares.map((chi) => {
      if (lang === 'tr') {
        return `"${chi.varA}" ile "${chi.varB}" kategorik değişkenleri arasındaki bağımsızlık Ki-Kare testi ile değerlendirilmiştir (n = ${chi.n}). Analiz sonucunda değişkenler arasında ${chi.significant ? 'istatistiksel olarak anlamlı bir ilişki saptanmıştır' : 'anlamlı bir ilişki bulunmamıştır'}, χ²(${chi.df}, N = ${chi.n}) = ${fmt(chi.chi2)}, p ${formatP(chi.p)}, Cramér’s V = ${fmt(chi.cramersV, 3)}.`;
      }
      return `A chi-square test of independence examined the association between "${chi.varA}" and "${chi.varB}" (n = ${chi.n}). The relation was ${chi.significant ? 'statistically significant' : 'not statistically significant'}, χ²(${chi.df}, N = ${chi.n}) = ${fmt(chi.chi2)}, p ${formatP(chi.p)}, Cramér’s V = ${fmt(chi.cramersV, 3)}.`;
    });

    sections.push({
      id: 'chisq',
      title:
        lang === 'tr'
          ? '7. Ki-Kare Bağımsızlık Testi Bulguları'
          : '7. Chi-Square Test of Independence',
      paragraphs,
      isFreePreview: false,
    });
  }

  return sections;
}
