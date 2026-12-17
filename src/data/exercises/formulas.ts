// Formula sheets shown inside a practice session (the "דף נוסחאות" button).
// Every formula is LaTeX, rendered by KaTeX.

import type { ExerciseSubject } from "./types";

export interface FormulaSection {
  title: string;
  items: { name: string; tex: string }[];
}

const MATH: FormulaSection[] = [
  {
    title: "אלגברה",
    items: [
      { name: "נוסחת השורשים", tex: String.raw`x_{1,2}=\frac{-b\pm\sqrt{b^2-4ac}}{2a}` },
      { name: "נוסחאות הכפל המקוצר", tex: String.raw`(a\pm b)^2=a^2\pm 2ab+b^2,\quad a^2-b^2=(a-b)(a+b)` },
      { name: "חוקי חזקות", tex: String.raw`a^m\cdot a^n=a^{m+n},\quad \frac{a^m}{a^n}=a^{m-n},\quad (a^m)^n=a^{mn}` },
      { name: "לוגריתמים", tex: String.raw`\log_a(xy)=\log_a x+\log_a y,\quad \log_a x^n=n\log_a x` },
      { name: "גדילה ודעיכה", tex: String.raw`M_t=M_0\cdot q^t` },
    ],
  },
  {
    title: "סדרות",
    items: [
      { name: "סדרה חשבונית: האיבר הכללי", tex: String.raw`a_n=a_1+(n-1)d` },
      { name: "סדרה חשבונית: סכום", tex: String.raw`S_n=\frac{n\left(2a_1+(n-1)d\right)}{2}=\frac{n(a_1+a_n)}{2}` },
      { name: "סדרה הנדסית: האיבר הכללי", tex: String.raw`a_n=a_1\cdot q^{n-1}` },
      { name: "סדרה הנדסית: סכום", tex: String.raw`S_n=\frac{a_1(q^n-1)}{q-1}` },
      { name: "סדרה הנדסית אינסופית מתכנסת", tex: String.raw`S=\frac{a_1}{1-q},\quad |q|<1` },
    ],
  },
  {
    title: "גאומטריה אנליטית",
    items: [
      { name: "מרחק בין שתי נקודות", tex: String.raw`d=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}` },
      { name: "אמצע קטע", tex: String.raw`\left(\frac{x_1+x_2}{2},\ \frac{y_1+y_2}{2}\right)` },
      { name: "שיפוע ומשוואת ישר", tex: String.raw`m=\frac{y_2-y_1}{x_2-x_1},\quad y-y_1=m(x-x_1)` },
      { name: "ישרים מאונכים", tex: String.raw`m_1\cdot m_2=-1` },
      { name: "משוואת מעגל", tex: String.raw`(x-a)^2+(y-b)^2=R^2` },
    ],
  },
  {
    title: "טריגונומטריה",
    items: [
      { name: "זהות היסוד", tex: String.raw`\sin^2\alpha+\cos^2\alpha=1` },
      { name: "משפט הסינוסים", tex: String.raw`\frac{a}{\sin\alpha}=\frac{b}{\sin\beta}=\frac{c}{\sin\gamma}=2R` },
      { name: "משפט הקוסינוסים", tex: String.raw`c^2=a^2+b^2-2ab\cos\gamma` },
      { name: "שטח משולש", tex: String.raw`S=\frac{1}{2}ab\sin\gamma` },
      { name: "זווית כפולה", tex: String.raw`\sin 2\alpha=2\sin\alpha\cos\alpha,\quad \cos 2\alpha=\cos^2\alpha-\sin^2\alpha` },
    ],
  },
  {
    title: "חשבון דיפרנציאלי ואינטגרלי",
    items: [
      { name: "נגזרת של חזקה", tex: String.raw`(x^n)'=n x^{n-1}` },
      { name: "מכפלה ומנה", tex: String.raw`(uv)'=u'v+uv',\quad \left(\frac{u}{v}\right)'=\frac{u'v-uv'}{v^2}` },
      { name: "כלל השרשרת", tex: String.raw`\left[f(g(x))\right]'=f'(g(x))\cdot g'(x)` },
      { name: "נגזרות יסודיות", tex: String.raw`(\sin x)'=\cos x,\quad (\cos x)'=-\sin x,\quad (e^x)'=e^x,\quad (\ln x)'=\frac{1}{x}` },
      { name: "משיק לגרף בנקודה", tex: String.raw`y-f(x_0)=f'(x_0)(x-x_0)` },
      { name: "אינטגרל של חזקה", tex: String.raw`\int x^n\,dx=\frac{x^{n+1}}{n+1}+C,\quad n\ne -1` },
      { name: "שטח בין גרף לציר", tex: String.raw`S=\int_a^b f(x)\,dx=F(b)-F(a)` },
    ],
  },
  {
    title: "הסתברות וסטטיסטיקה",
    items: [
      { name: "הסתברות מותנית", tex: String.raw`P(A\mid B)=\frac{P(A\cap B)}{P(B)}` },
      { name: "נוסחת ברנולי (התפלגות בינומית)", tex: String.raw`P(X=k)=\binom{n}{k}p^k(1-p)^{n-k}` },
      { name: "ממוצע", tex: String.raw`\bar{x}=\frac{x_1+x_2+\dots+x_n}{n}` },
      { name: "סטיית תקן", tex: String.raw`s=\sqrt{\frac{(x_1-\bar{x})^2+\dots+(x_n-\bar{x})^2}{n}}` },
    ],
  },
  {
    title: "וקטורים ומספרים מרוכבים (5 יח״ל)",
    items: [
      { name: "מכפלה סקלרית", tex: String.raw`\vec{u}\cdot\vec{v}=|\vec{u}||\vec{v}|\cos\alpha=x_1x_2+y_1y_2+z_1z_2` },
      { name: "אורך וקטור", tex: String.raw`|\vec{u}|=\sqrt{x^2+y^2+z^2}` },
      { name: "הצגה קוטבית", tex: String.raw`z=r(\cos\theta+i\sin\theta),\quad r=\sqrt{a^2+b^2}` },
      { name: "משפט דה-מואבר", tex: String.raw`z^n=r^n(\cos n\theta+i\sin n\theta)` },
    ],
  },
];

const PHYSICS: FormulaSection[] = [
  {
    title: "קינמטיקה",
    items: [
      { name: "מהירות בתאוצה קבועה", tex: String.raw`v=v_0+at` },
      { name: "מקום בתאוצה קבועה", tex: String.raw`x=x_0+v_0t+\frac{1}{2}at^2` },
      { name: "קשר בלי זמן", tex: String.raw`v^2=v_0^2+2a\,\Delta x` },
      { name: "תאוצה צנטריפטלית", tex: String.raw`a_R=\frac{v^2}{R}=\omega^2R,\quad v=\frac{2\pi R}{T}` },
    ],
  },
  {
    title: "דינמיקה",
    items: [
      { name: "החוק השני של ניוטון", tex: String.raw`\sum\vec{F}=m\vec{a}` },
      { name: "כובד", tex: String.raw`W=mg` },
      { name: "חיכוך", tex: String.raw`f_k=\mu_kN,\quad f_s\le\mu_sN` },
      { name: "חוק הוק", tex: String.raw`F=-k\,\Delta x` },
      { name: "חוק הכבידה העולמי", tex: String.raw`F=G\frac{m_1m_2}{r^2}` },
    ],
  },
  {
    title: "עבודה, אנרגיה ותנע",
    items: [
      { name: "עבודה", tex: String.raw`W=F\,\Delta x\cos\alpha` },
      { name: "אנרגיה קינטית", tex: String.raw`E_k=\frac{1}{2}mv^2` },
      { name: "אנרגיה פוטנציאלית כובדית ואלסטית", tex: String.raw`U_g=mgh,\quad U_{sp}=\frac{1}{2}k\,\Delta x^2` },
      { name: "משפט עבודה-אנרגיה", tex: String.raw`W_{total}=\Delta E_k` },
      { name: "הספק", tex: String.raw`P=\frac{W}{t}=Fv` },
      { name: "תנע ומתקף", tex: String.raw`\vec{p}=m\vec{v},\quad \vec{J}=\vec{F}\,\Delta t=\Delta\vec{p}` },
    ],
  },
  {
    title: "תנועה הרמונית",
    items: [
      { name: "זמן מחזור של מסה על קפיץ", tex: String.raw`T=2\pi\sqrt{\frac{m}{k}}` },
      { name: "זמן מחזור של מטוטלת פשוטה", tex: String.raw`T=2\pi\sqrt{\frac{L}{g}}` },
      { name: "תדירות", tex: String.raw`f=\frac{1}{T},\quad \omega=2\pi f` },
    ],
  },
  {
    title: "חשמל",
    items: [
      { name: "חוק קולון", tex: String.raw`F=k\frac{q_1q_2}{r^2}` },
      { name: "שדה חשמלי", tex: String.raw`E=\frac{F}{q},\quad E=k\frac{Q}{r^2}` },
      { name: "פוטנציאל ואנרגיה", tex: String.raw`V=k\frac{Q}{r},\quad U=qV` },
      { name: "זרם וחוק אוהם", tex: String.raw`I=\frac{\Delta q}{\Delta t},\quad V=IR` },
      { name: "חיבור נגדים", tex: String.raw`R_{series}=R_1+R_2,\quad \frac{1}{R_{parallel}}=\frac{1}{R_1}+\frac{1}{R_2}` },
      { name: "מקור עם התנגדות פנימית", tex: String.raw`V=\varepsilon-Ir` },
      { name: "הספק חשמלי", tex: String.raw`P=IV=I^2R=\frac{V^2}{R}` },
    ],
  },
  {
    title: "מגנטיות והשראה",
    items: [
      { name: "כוח על מטען נע", tex: String.raw`F=qvB\sin\alpha` },
      { name: "כוח על תיל נושא זרם", tex: String.raw`F=BIL\sin\alpha` },
      { name: "שטף מגנטי", tex: String.raw`\Phi=BA\cos\alpha` },
      { name: "חוק פאראדיי", tex: String.raw`\varepsilon=-N\frac{\Delta\Phi}{\Delta t}` },
    ],
  },
  {
    title: "גלים, אור ופיזיקה מודרנית",
    items: [
      { name: "מהירות גל", tex: String.raw`v=\lambda f` },
      { name: "חוק סנל", tex: String.raw`n_1\sin\theta_1=n_2\sin\theta_2` },
      { name: "אנרגיית פוטון", tex: String.raw`E=hf=\frac{hc}{\lambda}` },
      { name: "האפקט הפוטואלקטרי", tex: String.raw`E_{k,max}=hf-B` },
      { name: "דעיכה רדיואקטיבית", tex: String.raw`N=N_0\left(\frac{1}{2}\right)^{t/T_{1/2}}` },
    ],
  },
];

export const FORMULA_SHEETS: Partial<Record<ExerciseSubject, FormulaSection[]>> = {
  מתמטיקה: MATH,
  פיזיקה: PHYSICS,
};
