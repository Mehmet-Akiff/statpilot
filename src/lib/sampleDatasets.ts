import type { Language } from '../types.ts';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampLikert(v: number): number {
  return Math.max(1, Math.min(5, Math.round(v)));
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function getSampleDataset(lang: Language): {
  title: string;
  subtitle: string;
  rows: Record<string, unknown>[];
} {
  const rng = mulberry32(20261219);
  const rows: Record<string, unknown>[] = [];

  if (lang === 'tr') {
    const genders = ['Kadın', 'Erkek'];
    const classes = ['1-2. Sınıf', '3. Sınıf', '4. Sınıf / YL'];
    for (let i = 1; i <= 120; i++) {
      const gender = genders[i % 2];
      const cls = classes[i % 3];
      const classBoost = cls === '4. Sınıf / YL' ? 0.55 : cls === '3. Sınıf' ? 0.25 : -0.25;
      const genderBoost = gender === 'Kadın' ? 0.35 : -0.15;
      const latent = 3.15 + classBoost + genderBoost + gaussian(rng) * 0.65;
      const gpa = Math.max(1.8, Math.min(4.0, Number((2.35 + (latent - 2.4) * 0.58 + gaussian(rng) * 0.24).toFixed(2))));
      const studyHours = Math.max(2, Math.round(6 + latent * 3.1 + gaussian(rng) * 2.2));

      rows.push({
        Katilimci_ID: `K${String(i).padStart(3, '0')}`,
        Cinsiyet: gender,
        Sinif_Duzeyi: cls,
        GPA_Not_Ortalamasi: gpa,
        Haftalik_Calisma_Saati: studyHours,
        M1_AI_Verimlilik: clampLikert(latent + gaussian(rng) * 0.48),
        M2_Oz_Yeterlik: clampLikert(latent + gaussian(rng) * 0.45),
        M3_Kaynak_Erisimi: clampLikert(latent + gaussian(rng) * 0.52),
        M4_Akademik_Guven: clampLikert(latent + gaussian(rng) * 0.46),
        M5_Zaman_Yonetimi: clampLikert(latent + gaussian(rng) * 0.5),
        M6_Arastirma_Hizi: clampLikert(latent + gaussian(rng) * 0.44),
        M7_Yazim_Kalitesi: clampLikert(latent + gaussian(rng) * 0.49),
        M8_Genel_Memnuniyet: clampLikert(latent + gaussian(rng) * 0.42),
      });
    }
    return {
      title: 'Üniversite Öğrencilerinde AI Kullanımı ve Akademik Öz-Yeterlik Anketi (N=120)',
      subtitle: '8 Likert madde + Cinsiyet + Sınıf Düzeyi + GPA + Haftalık Çalışma Saati',
      rows,
    };
  }

  const workModes = ['Remote', 'Hybrid', 'On-site'];
  const roles = ['Engineering', 'Operations'];
  for (let i = 1; i <= 120; i++) {
    const mode = workModes[i % 3];
    const role = roles[i % 2];
    const modeBoost = mode === 'Remote' ? 0.5 : mode === 'Hybrid' ? 0.25 : -0.3;
    const roleBoost = role === 'Engineering' ? 0.3 : -0.15;
    const latent = 3.2 + modeBoost + roleBoost + gaussian(rng) * 0.6;
    const productivityScore = Math.max(42, Math.min(99, Number((58 + (latent - 2.2) * 14 + gaussian(rng) * 5.2).toFixed(1))));
    const tenureMonths = Math.max(3, Math.round(14 + latent * 8 + gaussian(rng) * 6));

    rows.push({
      Participant_ID: `P${String(i).padStart(3, '0')}`,
      Department: role,
      Work_Mode: mode,
      Productivity_Index: productivityScore,
      Tenure_Months: tenureMonths,
      Q1_Focus_Quality: clampLikert(latent + gaussian(rng) * 0.45),
      Q2_Autonomy: clampLikert(latent + gaussian(rng) * 0.48),
      Q3_Team_Clarity: clampLikert(latent + gaussian(rng) * 0.5),
      Q4_WorkLife_Balance: clampLikert(latent + gaussian(rng) * 0.44),
      Q5_Tooling_Satisfaction: clampLikert(latent + gaussian(rng) * 0.47),
      Q6_Async_Speed: clampLikert(latent + gaussian(rng) * 0.46),
      Q7_Manager_Support: clampLikert(latent + gaussian(rng) * 0.5),
      Q8_Overall_Satisfaction: clampLikert(latent + gaussian(rng) * 0.4),
    });
  }

  return {
    title: 'Remote Work Productivity & Employee Satisfaction Survey (N=120)',
    subtitle: '8 Likert items + Department + Work Mode + Productivity Index + Tenure',
    rows,
  };
}
