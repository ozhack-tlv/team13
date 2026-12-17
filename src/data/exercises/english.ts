import type { Exercise } from "./types";

// English practice exercises in the style of the Israeli Bagrut modules.
// 3 units = Modules A-C, 4 units = Modules C-E, 5 units = Modules E-G.
// Questions and options are in English; hints and solutions are in Hebrew.
// Every reading exercise repeats its full passage, so each exercise stands alone.
export const ENGLISH_EXERCISES: Exercise[] = [
  // ---------- 3 units: reading comprehension ----------
  {
    id: "eng-ex-001",
    subject: "אנגלית",
    grade: "י'",
    units: 3,
    topic: "הבנת הנקרא",
    subtopic: "איתור פרט בטקסט",
    difficulty: "בסיסי",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

Maya is sixteen years old. Every Friday she goes to the animal shelter near her home. She gives the dogs food and water, and then she takes them for a walk in the park. Maya does not get any money for this work. She says, "The dogs are always happy to see me, and that makes me happy too." Next year she wants to bring her friends to help.

What does Maya do after she gives the dogs food and water?`,
    options: [
      "She washes them at the shelter.",
      "She takes them to her home.",
      "She takes them for a walk in the park.",
      "She plays with them and her friends.",
    ],
    correctAnswer: "She takes them for a walk in the park.",
    hints: [
      String.raw`חפשו בטקסט את המילים "food and water" וקראו את המשך המשפט.`,
      String.raw`המילים "and then" מסמנות מה קורה אחר כך. קראו מה כתוב מיד אחריהן.`,
    ],
    fullSolution: String.raw`התשובה נמצאת במשפט השלישי: "She gives the dogs food and water, and then she takes them for a walk in the park." המילים "and then" מראות את סדר הפעולות: קודם אוכל ומים, ואחר כך טיול בפארק.

התשובה "She takes them to her home" מפתה כי המילה "home" מופיעה בטקסט, אבל שם כתוב רק שהמקלט נמצא ליד הבית של מאיה ("near her home"). היא לא לוקחת את הכלבים הביתה.

בשאלות של איתור פרט כדאי תמיד לחזור למשפט המדויק בטקסט, ולא להסתפק במילה מוכרת שמופיעה באחת התשובות.`,
  },
  {
    id: "eng-ex-002",
    subject: "אנגלית",
    grade: "י'",
    units: 3,
    topic: "הבנת הנקרא",
    subtopic: "הסקת מסקנות",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

Maya is sixteen years old. Every Friday she goes to the animal shelter near her home. She gives the dogs food and water, and then she takes them for a walk in the park. Maya does not get any money for this work. She says, "The dogs are always happy to see me, and that makes me happy too." Next year she wants to bring her friends to help.

Why does Maya work at the animal shelter?`,
    options: [
      "Because being with the dogs makes her happy.",
      "Because she needs money.",
      "Because her friends work there too.",
      "Because the shelter is far from her home.",
    ],
    correctAnswer: "Because being with the dogs makes her happy.",
    hints: [
      String.raw`הסיבה לא כתובה במילה "because". חפשו את המשפט שבו מאיה עצמה מדברת.`,
      String.raw`שימו לב למשפט "Maya does not get any money for this work" ולמילים "that makes me happy too". איזו תשובה מתאימה לשניהם?`,
    ],
    fullSolution: String.raw`מאיה אומרת: "The dogs are always happy to see me, and that makes me happy too." מכאן אפשר להסיק שהיא עובדת במקלט כי זה גורם לה שמחה.

התשובה "Because she needs money" אינה נכונה, כי בטקסט כתוב במפורש: "Maya does not get any money for this work." זו עבודה בהתנדבות.

גם התשובה על החברים אינה נכונה: החברים עדיין לא עובדים שם. מאיה רק רוצה להביא אותם בשנה הבאה ("Next year she wants to bring her friends").`,
  },
  {
    id: "eng-ex-003",
    subject: "אנגלית",
    grade: "י'",
    units: 3,
    topic: "הבנת הנקרא",
    subtopic: "רעיון מרכזי",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

Last month our school opened a new garden behind the sports hall. The students of Grade 10 planted tomatoes, cucumbers and herbs there. At first, some students thought the project was boring. However, when the first vegetables grew, everybody wanted to help. Now the school cafeteria uses the vegetables in its salads, and the students are planning to plant fruit trees next spring.

What is the main idea of the text?`,
    options: [
      "Students do not like to eat vegetables.",
      "A school garden became a successful project.",
      "The school cafeteria sells expensive salads.",
      "Grade 10 students study in the sports hall.",
    ],
    correctAnswer: "A school garden became a successful project.",
    hints: [
      "רעיון מרכזי הוא משפט שמסכם את כל הטקסט, ולא פרט אחד מתוכו. שאלו את עצמכם: על מה מדבר כל משפט בטקסט?",
      String.raw`כל המשפטים עוסקים באותו מקום שנפתח בבית הספר. שימו לב גם לסוף הטקסט: "everybody wanted to help" והתוכניות לאביב הבא.`,
    ],
    fullSolution: String.raw`כל הטקסט מספר על הגינה החדשה של בית הספר: מי שתל בה, מה חשבו התלמידים בהתחלה, ומה קורה היום. בסוף כולם רוצים לעזור, הקפיטריה משתמשת בירקות, ויש תוכניות להמשך. לכן הרעיון המרכזי הוא "A school garden became a successful project."

התשובה על הקפיטריה מפתה כי הקפיטריה באמת נזכרת בטקסט, אבל זה פרט אחד בלבד, ובטקסט לא כתוב שהסלטים יקרים.

התשובה "Students do not like to eat vegetables" אינה מופיעה בטקסט כלל. כתוב רק שחלק מהתלמידים חשבו בהתחלה שהפרויקט משעמם ("boring").`,
  },
  {
    id: "eng-ex-004",
    subject: "אנגלית",
    grade: 'י"א',
    units: 3,
    topic: "הבנת הנקרא",
    subtopic: "השוואה בין התחלה לסוף",
    difficulty: "רמת בגרות",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

Last month our school opened a new garden behind the sports hall. The students of Grade 10 planted tomatoes, cucumbers and herbs there. At first, some students thought the project was boring. However, when the first vegetables grew, everybody wanted to help. Now the school cafeteria uses the vegetables in its salads, and the students are planning to plant fruit trees next spring.

How did the students' feelings about the garden change?`,
    options: [
      "At first everybody was excited, but later the students got bored.",
      "The students liked the project from the first day.",
      "The students never wanted to help in the garden.",
      "At first some students were not interested, but later everybody wanted to take part.",
    ],
    correctAnswer: "At first some students were not interested, but later everybody wanted to take part.",
    hints: [
      String.raw`חפשו בטקסט את הביטוי "At first" ואת המילה "However". הן מחלקות את הסיפור ל"לפני" ו"אחרי".`,
      String.raw`המילה "However" מסמנת ניגוד. מה חשבו חלק מהתלמידים לפניה, ומה רצו כולם אחריה?`,
    ],
    fullSolution: String.raw`הטקסט מתאר שינוי. לפני: "At first, some students thought the project was boring." אחרי: "However, when the first vegetables grew, everybody wanted to help." כלומר בהתחלה חלק מהתלמידים לא התעניינו, ואחר כך כולם רצו להשתתף.

התשובה הראשונה מפתה כי גם היא מתארת שינוי ומשתמשת במילים "At first", אבל הסדר בה הפוך: בטקסט השעמום היה בהתחלה וההתלהבות באה אחר כך.

המילה "However" היא מילת קישור של ניגוד. כשרואים אותה בטקסט, כדאי לבדוק מה משתנה בין המשפט שלפניה למשפט שאחריה.`,
  },

  // ---------- 3 units: vocabulary ----------
  {
    id: "eng-ex-005",
    subject: "אנגלית",
    grade: "י'",
    units: 3,
    topic: "אוצר מילים",
    subtopic: "שמות תואר",
    difficulty: "בסיסי",
    type: "multiple_choice",
    question: String.raw`Choose the correct word to complete the sentence.

This bag costs a lot of money. It is very ______.`,
    options: ["cheap", "expensive", "empty", "quiet"],
    correctAnswer: "expensive",
    hints: [
      String.raw`המשפט הראשון מסביר את השני. מה המשמעות של "costs a lot of money"?`,
      "מחפשים שם תואר שמתאר דבר שהמחיר שלו גבוה. שימו לב שאחת התשובות היא בדיוק ההפך.",
    ],
    fullSolution: String.raw`המשפט "This bag costs a lot of money" אומר שהתיק עולה הרבה כסף. המילה שמתארת דבר כזה היא "expensive" (יקר).

המילה "cheap" (זול) היא ההפך, ולכן היא לא מתאימה. היא מפתה כי גם היא קשורה למחיר.

המילים "empty" (ריק) ו-"quiet" (שקט) לא קשורות לכסף בכלל.`,
  },
  {
    id: "eng-ex-006",
    subject: "אנגלית",
    grade: 'י"א',
    units: 3,
    topic: "אוצר מילים",
    subtopic: "מילים שמתבלבלים ביניהן",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Choose the correct word to complete the sentence.

I forgot my pen at home. Can I ______ yours for a minute?`,
    options: ["lend", "spend", "earn", "borrow"],
    correctAnswer: "borrow",
    hints: [
      "הדובר רוצה לקבל את העט לזמן קצר ולהחזיר אותו. באנגלית יש שני פעלים שונים: אחד למי שנותן ואחד למי שמקבל.",
      String.raw`הנושא של המשפט הוא "I", והוא זה שמקבל את העט. איזה פועל מתאר לקיחה של משהו לזמן קצר?`,
    ],
    fullSolution: String.raw`הפועל הנכון הוא "borrow": לקחת משהו ממישהו לזמן קצר ולהחזיר אותו. הדובר שכח את העט שלו ורוצה לקחת את העט של החבר לדקה: "Can I borrow yours for a minute?"

הפועל "lend" מפתה מאוד, כי בעברית משתמשים באותו שורש (להשאיל / לשאול). אבל "lend" הוא הצד שנותן: "Can you lend me your pen?" כאן הנושא הוא "I", הצד שמקבל, ולכן צריך "borrow".

"spend" פירושו להוציא כסף או זמן, ו-"earn" פירושו להרוויח. שניהם לא מתאימים לעט.`,
  },

  // ---------- 3 units: grammar ----------
  {
    id: "eng-ex-007",
    subject: "אנגלית",
    grade: "י'",
    units: 3,
    topic: "דקדוק: זמנים",
    subtopic: "Present Simple",
    difficulty: "בסיסי",
    type: "multiple_choice",
    question: String.raw`Choose the correct form to complete the sentence.

My brother ______ football every Saturday.`,
    options: ["plays", "play", "is playing", "playing"],
    correctAnswer: "plays",
    hints: [
      String.raw`שימו לב לביטוי הזמן "every Saturday". האם זו פעולה שקורה עכשיו או פעולה שחוזרת על עצמה?`,
      String.raw`זו פעולה קבועה, ולכן צריך Present Simple. הנושא "My brother" הוא גוף שלישי יחיד (he). מה מוסיפים לפועל בגוף הזה?`,
    ],
    fullSolution: String.raw`הביטוי "every Saturday" מתאר הרגל, פעולה שחוזרת כל שבוע. להרגלים משתמשים ב-Present Simple.

הנושא "My brother" הוא גוף שלישי יחיד (he), ולכן מוסיפים s לפועל: "My brother plays football every Saturday."

התשובה "play" מפתה, אבל היא מתאימה רק ל-I / you / we / they. התשובה "is playing" היא Present Progressive, שמתאר פעולה שקורה ברגע זה, ולא הרגל קבוע.`,
  },
  {
    id: "eng-ex-008",
    subject: "אנגלית",
    grade: "י'",
    units: 3,
    topic: "דקדוק: זמנים",
    subtopic: "Past Simple",
    difficulty: "בסיסי",
    type: "open_guided",
    question: String.raw`Complete the sentence with the correct form of the verb in brackets.

Yesterday we ______ (go) to the beach after school.`,
    correctAnswer: "went",
    acceptedAnswers: ["went", "Went", "went.", "we went", "Yesterday we went to the beach after school.", "Yesterday we went to the beach after school"],
    hints: [
      String.raw`המילה "Yesterday" מראה מתי הפעולה קרתה. באיזה זמן משתמשים לפעולה שהסתיימה בעבר?`,
      String.raw`צריך Past Simple, אבל הפועל "go" הוא פועל חריג: לא מוסיפים לו ed. היזכרו בצורה השנייה שלו ברשימת הפעלים החריגים.`,
    ],
    fullSolution: String.raw`המילה "Yesterday" מציינת זמן שהסתיים בעבר, ולכן משתמשים ב-Past Simple.

הפועל "go" הוא פועל חריג (irregular verb). צורת העבר שלו היא "went", ולא "goed". המשפט המלא: "Yesterday we went to the beach after school."

טעות נפוצה היא לכתוב "gone". זו הצורה השלישית של הפועל (go / went / gone), והיא מופיעה רק אחרי "have" או "has", למשל "They have gone home."`,
  },
  {
    id: "eng-ex-009",
    subject: "אנגלית",
    grade: "י'",
    units: 3,
    topic: "דקדוק: זמנים",
    subtopic: "Present Progressive",
    difficulty: "תרגול",
    type: "open_guided",
    question: String.raw`Complete the sentence with the correct form of the verb in brackets.

Be quiet! The baby ______ (sleep) now.`,
    correctAnswer: "is sleeping",
    acceptedAnswers: ["is sleeping", "Is sleeping", "is sleeping.", "'s sleeping", "The baby is sleeping now.", "The baby is sleeping now", "The baby's sleeping now."],
    hints: [
      String.raw`שימו לב למילה "now" ולבקשה "Be quiet!". הפעולה קורה ברגע זה.`,
      String.raw`לפעולה שקורה עכשיו משתמשים ב-Present Progressive: צורה של "be" שמתאימה לנושא, ואחריה הפועל עם ing.`,
    ],
    fullSolution: String.raw`המילה "now" מראה שהפעולה קורה ברגע הדיבור, ולכן משתמשים ב-Present Progressive: am / is / are ואחריו פועל עם ing.

הנושא "The baby" הוא גוף שלישי יחיד, ולכן בוחרים ב-"is": "The baby is sleeping now."

התשובה "sleeps" היא Present Simple, שמתאים להרגלים (למשל "The baby sleeps ten hours every night"), ולא לפעולה שקורה ברגע זה. גם "sleeping" לבד אינו מספיק, כי חסר הפועל "is".`,
  },

  // ---------- 3 units: connectors and writing ----------
  {
    id: "eng-ex-010",
    subject: "אנגלית",
    grade: "י'",
    units: 3,
    topic: "מילות קישור",
    subtopic: "סיבה, תוצאה וניגוד",
    difficulty: "בסיסי",
    type: "open_guided",
    question: String.raw`Complete the sentence with ONE of these connectors: because, but, so.

I stayed at home ______ I was sick.`,
    correctAnswer: "because",
    acceptedAnswers: ["because", "Because", "because.", "I stayed at home because I was sick.", "I stayed at home because I was sick"],
    hints: [
      "בדקו מה הקשר בין שני חלקי המשפט: האם החלק השני הוא סיבה, תוצאה או ניגוד?",
      String.raw`החלק "I was sick" מסביר למה הדובר נשאר בבית. איזו מילת קישור באה לפני סיבה?`,
    ],
    fullSolution: String.raw`החלק השני של המשפט, "I was sick", הוא הסיבה לחלק הראשון, "I stayed at home". לפני סיבה משתמשים ב-"because" (כי): "I stayed at home because I was sick."

המילה "so" (לכן) מפתה, כי גם היא מקשרת בין סיבה לתוצאה. אבל היא באה לפני התוצאה, ולכן הסדר צריך להיות הפוך: "I was sick, so I stayed at home."

המילה "but" (אבל) מציינת ניגוד, ואין כאן ניגוד בין שני החלקים.`,
  },
  {
    id: "eng-ex-011",
    subject: "אנגלית",
    grade: 'י"ב',
    units: 3,
    topic: "כתיבה",
    subtopic: "מבנה משפט שלילה",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: "You are writing about your sister. Which sentence is written correctly?",
    options: [
      "She don't like coffee.",
      "She doesn't likes coffee.",
      "She doesn't like coffee.",
      "She not like coffee.",
    ],
    correctAnswer: "She doesn't like coffee.",
    hints: [
      String.raw`במשפט שלילה ב-Present Simple צריך פועל עזר. איזה פועל עזר מתאים לגוף "She"?`,
      String.raw`אחרי פועל העזר, הפועל הראשי חוזר לצורת הבסיס שלו. בדקו באיזו תשובה ה-s מופיעה רק פעם אחת.`,
    ],
    fullSolution: String.raw`במשפט שלילה ב-Present Simple משתמשים בפועל עזר: "don't" עם I / you / we / they, ו-"doesn't" עם he / she / it. הנושא כאן הוא "She", ולכן צריך "doesn't".

אחרי "doesn't" הפועל הראשי בא בצורת הבסיס, בלי s: "She doesn't like coffee." ה-s של הגוף השלישי כבר נמצאת בתוך "doesn't".

התשובה "She doesn't likes coffee" מפתה כי רגילים להוסיף s אחרי "She", אבל כך ה-s מופיעה פעמיים, וזו טעות. "She don't like coffee" שגויה כי "don't" אינו מתאים לגוף שלישי יחיד.`,
  },

  // ---------- 4 units: reading comprehension ----------
  {
    id: "eng-ex-012",
    subject: "אנגלית",
    grade: 'י"א',
    units: 4,
    topic: "הבנת הנקרא",
    subtopic: "סיבה ותוצאה",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

Many teenagers do not get enough sleep. Doctors recommend at least eight hours a night, but a recent survey found that most high school students sleep fewer than seven. One reason is the use of smartphones late at night. The light from the screen makes the brain think that it is still daytime, so it becomes harder to fall asleep. As a result, tired students find it difficult to concentrate in class, and their grades may suffer. Some schools have decided to deal with the problem by starting lessons an hour later. Teachers in these schools report that their students are more alert and arrive on time more often.

According to the text, why does using a smartphone late at night make it harder to fall asleep?`,
    options: [
      "Students receive too many messages from their friends.",
      "Teenagers need less sleep than doctors recommend.",
      "Phones make noises that wake students up.",
      "The light from the screen makes the brain think it is still daytime.",
    ],
    correctAnswer: "The light from the screen makes the brain think it is still daytime.",
    hints: [
      String.raw`חפשו את המשפט שבא מיד אחרי "the use of smartphones late at night".`,
      String.raw`במשפט הזה יש מילת קישור של תוצאה, "so". הסיבה כתובה לפניה והתוצאה אחריה.`,
    ],
    fullSolution: String.raw`התשובה נמצאת במשפט: "The light from the screen makes the brain think that it is still daytime, so it becomes harder to fall asleep." המילה "so" מקשרת בין הסיבה (האור מהמסך) לבין התוצאה (קשה יותר להירדם).

התשובה על ההודעות מהחברים נשמעת הגיונית מהחיים, אבל היא אינה כתובה בטקסט. בשאלה שמתחילה במילים "According to the text" עונים רק לפי מה שכתוב.

גם התשובה על רעש אינה מופיעה בטקסט: הטקסט מדבר על אור ("light"), ולא על קול.`,
  },
  {
    id: "eng-ex-013",
    subject: "אנגלית",
    grade: 'י"א',
    units: 4,
    topic: "הבנת הנקרא",
    subtopic: "הסקת מסקנות",
    difficulty: "רמת בגרות",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

Many teenagers do not get enough sleep. Doctors recommend at least eight hours a night, but a recent survey found that most high school students sleep fewer than seven. One reason is the use of smartphones late at night. The light from the screen makes the brain think that it is still daytime, so it becomes harder to fall asleep. As a result, tired students find it difficult to concentrate in class, and their grades may suffer. Some schools have decided to deal with the problem by starting lessons an hour later. Teachers in these schools report that their students are more alert and arrive on time more often.

What can we understand from the last two sentences of the text?`,
    options: [
      "Starting the school day later seems to help students.",
      "Teachers prefer to finish the school day earlier.",
      "Students in these schools have stopped using smartphones.",
      "Most schools have already changed their timetables.",
    ],
    correctAnswer: "Starting the school day later seems to help students.",
    hints: [
      String.raw`קראו שוב מה החליטו "Some schools" ומה מדווחים המורים בבתי הספר האלה.`,
      String.raw`המורים מדווחים על שני שינויים חיוביים. שימו לב גם לכמות: בטקסט כתוב "Some schools". האם זה אותו דבר כמו "Most schools"?`,
    ],
    fullSolution: String.raw`בשני המשפטים האחרונים כתוב שחלק מבתי הספר התחילו את השיעורים שעה מאוחר יותר, ושהמורים שם מדווחים שהתלמידים "more alert" ומגיעים בזמן לעיתים קרובות יותר. מכאן מסיקים שהתחלה מאוחרת של יום הלימודים כנראה עוזרת לתלמידים.

התשובה "Most schools have already changed their timetables" מפתה, אבל בטקסט כתוב "Some schools" (חלק מבתי הספר), ולא רוב בתי הספר. זו הכללה שהטקסט אינו תומך בה.

גם התשובה על הסמארטפונים אינה נכונה: בתי הספר שינו את שעת ההתחלה, ולא נאמר שהתלמידים הפסיקו להשתמש בטלפונים.`,
  },
  {
    id: "eng-ex-014",
    subject: "אנגלית",
    grade: "י'",
    units: 4,
    topic: "הבנת הנקרא",
    subtopic: "הבנת מילה מתוך ההקשר",
    difficulty: "בסיסי",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

Many teenagers do not get enough sleep. Doctors recommend at least eight hours a night, but a recent survey found that most high school students sleep fewer than seven. One reason is the use of smartphones late at night. The light from the screen makes the brain think that it is still daytime, so it becomes harder to fall asleep. As a result, tired students find it difficult to concentrate in class, and their grades may suffer. Some schools have decided to deal with the problem by starting lessons an hour later. Teachers in these schools report that their students are more alert and arrive on time more often.

What does the word "alert" in the last sentence mean?`,
    options: [
      "tired and sleepy",
      "awake and able to pay attention",
      "afraid of their teachers",
      "busy with their phones",
    ],
    correctAnswer: "awake and able to pay attention",
    hints: [
      "גם בלי להכיר את המילה אפשר להבין אותה מההקשר. האם המשפט האחרון מתאר תוצאה טובה או רעה של השינוי?",
      String.raw`קודם בטקסט נאמר שתלמידים עייפים מתקשים להתרכז ("tired students find it difficult to concentrate"). אחרי שהשיעורים מתחילים מאוחר יותר המצב הפוך.`,
    ],
    fullSolution: String.raw`המשפט האחרון מתאר את התוצאה של התחלת השיעורים שעה מאוחר יותר. התלמידים ישנים יותר, ולכן הם ערניים ומסוגלים להקשיב. זו המשמעות של "alert": "awake and able to pay attention".

התשובה "tired and sleepy" מפתה כי המילה "tired" מופיעה בטקסט, אבל היא מתארת את הבעיה שהייתה לפני השינוי, ולא את התוצאה שלו. זו בדיוק המשמעות ההפוכה.

כשנתקלים במילה לא מוכרת בבחינה, כדאי לבדוק אם ההקשר חיובי או שלילי ולחפש בטקסט מילה מנוגדת או דומה.`,
  },

  // ---------- 4 units: vocabulary and connectors ----------
  {
    id: "eng-ex-015",
    subject: "אנגלית",
    grade: "י'",
    units: 4,
    topic: "אוצר מילים",
    subtopic: "פעלים של שינוי",
    difficulty: "בסיסי",
    type: "multiple_choice",
    question: String.raw`Choose the correct word to complete the sentence.

The new road will ______ the time it takes to get to the city centre from forty minutes to twenty.`,
    options: ["increase", "prevent", "reduce", "avoid"],
    correctAnswer: "reduce",
    hints: [
      String.raw`הסתכלו על המספרים בסוף המשפט: "from forty minutes to twenty". מה קורה לזמן הנסיעה?`,
      "הזמן נעשה קצר יותר. מחפשים פועל שפירושו להקטין, ולא פועל שפירושו למנוע לגמרי.",
    ],
    fullSolution: String.raw`לפי המשפט זמן הנסיעה יורד מארבעים דקות לעשרים. הפועל שמתאר הקטנה הוא "reduce" (להפחית): "The new road will reduce the time it takes..."

הפועל "increase" (להגדיל) הוא ההפך. הוא מפתה כי גם הוא מתאר שינוי בכמות, אבל המספרים במשפט יורדים.

הפעלים "prevent" (למנוע) ו-"avoid" (להימנע) מתארים מצב שבו משהו לא קורה בכלל. כאן הנסיעה עדיין נמשכת עשרים דקות, ולכן הם לא מתאימים.`,
  },
  {
    id: "eng-ex-016",
    subject: "אנגלית",
    grade: 'י"א',
    units: 4,
    topic: "אוצר מילים",
    subtopic: "מילים שמתבלבלים ביניהן",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Choose the correct word to complete the sentence.

Scientists are worried about the ______ of plastic on sea animals.`,
    options: ["affect", "effect", "reason", "result"],
    correctAnswer: "effect",
    hints: [
      String.raw`לפני החסר מופיעה המילה "the". איזה חלק דיבור חסר כאן, פועל או שם עצם?`,
      String.raw`שימו לב גם למילת היחס "on" שבאה אחר כך. איזה שם עצם בא בצירוף "... of something on something"?`,
    ],
    fullSolution: String.raw`אחרי "the" צריך שם עצם. שם העצם שפירושו השפעה הוא "effect", והוא בא עם מילת היחס "on": "the effect of plastic on sea animals".

המילה "affect" מפתה מאוד כי היא נשמעת כמעט אותו דבר, אבל היא פועל (להשפיע): "Plastic affects sea animals." כדאי לזכור: "affect" הוא הפועל, ו-"effect" הוא שם העצם.

"result" (תוצאה) אינו מתאים כי אחריו לא באה מילת היחס "on", ו-"reason" (סיבה) בא עם "for", ומשמעותו אינה מתאימה למשפט.`,
  },
  {
    id: "eng-ex-017",
    subject: "אנגלית",
    grade: 'י"א',
    units: 4,
    topic: "דקדוק: זמנים",
    subtopic: "Present Perfect",
    difficulty: "תרגול",
    type: "open_guided",
    question: String.raw`Complete the sentence with the correct form of the verb in brackets.

We ______ (know) each other since first grade.`,
    correctAnswer: "have known",
    acceptedAnswers: ["have known", "Have known", "have known.", "'ve known", "We have known each other since first grade.", "We have known each other since first grade", "We've known each other since first grade."],
    hints: [
      String.raw`שימו לב למילה "since". הפעולה התחילה בעבר. האם היא נמשכת גם היום?`,
      String.raw`למצב שהתחיל בעבר ונמשך עד עכשיו משתמשים ב-Present Perfect: "have" או "has" ואחריו הצורה השלישית של הפועל. הפועל "know" הוא פועל חריג.`,
    ],
    fullSolution: String.raw`המילה "since" (מאז) מראה שהמצב התחיל בעבר, בכיתה א', ונמשך עד היום. במקרה כזה משתמשים ב-Present Perfect: have / has ואחריו הצורה השלישית של הפועל (V3).

הנושא הוא "We", ולכן בוחרים ב-"have". הצורה השלישית של "know" היא "known" (know / knew / known). המשפט המלא: "We have known each other since first grade."

התשובה "knew" (Past Simple) מפתה, אבל היא מתאימה רק למצב שהסתיים. התשובה "know" מפתה בגלל העברית ("אנחנו מכירים"), אבל באנגלית אי אפשר להשתמש ב-Present Simple עם "since".`,
  },
  {
    id: "eng-ex-018",
    subject: "אנגלית",
    grade: 'י"א',
    units: 4,
    topic: "מילות קישור",
    subtopic: "ניגוד וויתור",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Choose the correct word to complete the sentence.

______ the heavy rain, the match continued.`,
    options: ["Despite", "Although", "However", "Because"],
    correctAnswer: "Despite",
    hints: [
      "קודם בדקו את המשמעות: המשחק נמשך בגלל הגשם, או אף על פי שירד גשם?",
      String.raw`עכשיו בדקו את המבנה: אחרי החסר בא צירוף שמני, "the heavy rain", בלי נושא ופועל. איזו מילת ניגוד באה לפני שם עצם?`,
    ],
    fullSolution: String.raw`יש ניגוד בין הגשם הכבד לבין העובדה שהמשחק נמשך. אחרי החסר בא צירוף שמני בלבד, "the heavy rain", בלי פועל. המילה שמביעה ניגוד ובאה לפני שם עצם היא "Despite": "Despite the heavy rain, the match continued."

המילה "Although" מפתה כי המשמעות שלה דומה, אבל אחריה חייב לבוא משפט שלם עם נושא ופועל: "Although it was raining heavily, the match continued."

"However" מקשרת בין שני משפטים נפרדים ואינה באה לפני שם עצם. "Because" מביעה סיבה, וגם אחריה צריך משפט שלם (לפני שם עצם כותבים "because of").`,
  },

  // ---------- 4 units: passive, reported speech, conditionals ----------
  {
    id: "eng-ex-019",
    subject: "אנגלית",
    grade: "י'",
    units: 4,
    topic: "דקדוק: סביל ודיבור עקיף",
    subtopic: "Passive: Present Simple",
    difficulty: "בסיסי",
    type: "open_guided",
    question: String.raw`Rewrite the sentence in the passive. Begin with the words given.

Active: The students clean the classroom every day.

Passive: The classroom ______`,
    correctAnswer: "The classroom is cleaned by the students every day.",
    acceptedAnswers: [
      "The classroom is cleaned by the students every day.",
      "The classroom is cleaned by the students every day",
      "the classroom is cleaned by the students every day",
      "The classroom is cleaned every day by the students.",
      "The classroom is cleaned every day by the students",
      "the classroom is cleaned every day by the students",
      "The classroom is cleaned every day.",
      "The classroom is cleaned every day",
      "is cleaned by the students every day.",
      "is cleaned by the students every day",
      "is cleaned every day by the students.",
      "is cleaned every day by the students",
      "is cleaned every day",
    ],
    hints: [
      String.raw`במשפט סביל המושא של המשפט הפעיל ("the classroom") הופך לנושא. קודם בדקו באיזה זמן הפועל "clean" במשפט המקורי.`,
      String.raw`המבנה של הסביל הוא צורה של "be" בזמן של המשפט המקורי, ואחריה הצורה השלישית של הפועל. את מי שעושה את הפעולה מוסיפים אחרי "by".`,
    ],
    fullSolution: String.raw`המשפט הפעיל הוא ב-Present Simple ("clean"). בסביל של Present Simple המבנה הוא am / is / are ואחריו הצורה השלישית של הפועל (V3).

הנושא החדש, "The classroom", הוא יחיד, ולכן בוחרים ב-"is". הצורה השלישית של "clean" היא "cleaned". את עושי הפעולה מוסיפים אחרי "by": "The classroom is cleaned by the students every day."

טעות נפוצה היא לכתוב "The classroom cleaned..." בלי "is". בלי הפועל "be" המשפט נשאר פעיל, כאילו הכיתה היא זו שמנקה. טעות אחרת היא "are cleaned": הפועל צריך להתאים לנושא החדש, שהוא יחיד, ולא ל-"the students".`,
  },
  {
    id: "eng-ex-020",
    subject: "אנגלית",
    grade: 'י"א',
    units: 4,
    topic: "דקדוק: סביל ודיבור עקיף",
    subtopic: "Passive: Past Simple",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Choose the correct form to complete the sentence.

This bridge ______ more than a hundred years ago.`,
    options: ["built", "is built", "was built", "has been built"],
    correctAnswer: "was built",
    hints: [
      "האם הגשר עשה את הפעולה בעצמו, או שמישהו אחר עשה אותה? לפי זה בחרו בין פעיל לסביל.",
      String.raw`עכשיו בחרו את הזמן: הביטוי "more than a hundred years ago" מציין זמן מוגדר שהסתיים בעבר.`,
    ],
    fullSolution: String.raw`הגשר לא בנה שום דבר. מישהו בנה אותו, ולכן צריך סביל. הביטוי "more than a hundred years ago" מציין זמן מוגדר בעבר, ולכן הזמן הוא Past Simple. סביל ב-Past Simple: was / were ואחריו V3, כלומר "This bridge was built more than a hundred years ago."

התשובה "built" מפתה כי היא באמת צורת עבר, אבל זו צורה פעילה, כאילו הגשר בנה משהו.

התשובה "has been built" היא סביל, אבל ב-Present Perfect, ואי אפשר להשתמש ב-Present Perfect יחד עם "ago". התשובה "is built" היא סביל בהווה, שאינו מתאים לפעולה שקרתה לפני מאה שנה.`,
  },
  {
    id: "eng-ex-021",
    subject: "אנגלית",
    grade: 'י"ב',
    units: 4,
    topic: "דקדוק: סביל ודיבור עקיף",
    subtopic: "Reported Speech",
    difficulty: "רמת בגרות",
    type: "open_guided",
    question: String.raw`Rewrite the sentence in reported speech. Begin with the words given.

Direct speech: Tom said, "I am tired."

Reported speech: Tom said that he ______`,
    correctAnswer: "Tom said that he was tired.",
    acceptedAnswers: [
      "Tom said that he was tired.",
      "Tom said that he was tired",
      "tom said that he was tired",
      "Tom said he was tired.",
      "Tom said he was tired",
      "tom said he was tired",
      "he was tired",
      "was tired.",
      "was tired",
    ],
    hints: [
      String.raw`בדיבור עקיף משתנים שני דברים: הכינוי "I" הופך ל-"he", והזמן של הפועל משתנה כי פועל הדיווח "said" הוא בעבר.`,
      String.raw`כשפועל הדיווח בעבר, הפועל "זז" צעד אחד אחורה. מהי צורת העבר של "am"?`,
    ],
    fullSolution: String.raw`בדיבור עקיף מדווחים על מה שמישהו אמר בלי לצטט אותו. פועל הדיווח "said" הוא בעבר, ולכן הפועל במשפט המדווח זז צעד אחד אחורה: Present Simple הופך ל-Past Simple, כלומר "am" הופך ל-"was".

גם הכינוי משתנה: טום דיבר על עצמו ("I"), ואנחנו מדברים עליו, ולכן "he". התשובה: "Tom said that he was tired." אפשר גם להשמיט את "that".

טעות נפוצה היא להשאיר את הפועל כמו בציטוט ולכתוב "Tom said that he am tired", או לשנות רק את הכינוי ולכתוב "he is tired". בבחינת הבגרות מצפים לשינוי הזמן כשפועל הדיווח בעבר.`,
  },
  {
    id: "eng-ex-022",
    subject: "אנגלית",
    grade: 'י"ב',
    units: 4,
    topic: "דקדוק: משפטי תנאי ומשפטי זיקה",
    subtopic: "Second Conditional",
    difficulty: "רמת בגרות",
    type: "open_guided",
    question: String.raw`Complete the sentence with the correct form of the verb in brackets.

If I ______ (have) more free time, I would learn to play the guitar.`,
    correctAnswer: "had",
    acceptedAnswers: ["had", "Had", "had.", "If I had more free time, I would learn to play the guitar.", "If I had more free time, I would learn to play the guitar"],
    hints: [
      String.raw`הסתכלו על החלק השני של המשפט: "I would learn". איזה סוג של משפט תנאי בנוי עם "would" ואחריו פועל בצורת הבסיס?`,
      String.raw`זה תנאי דמיוני על ההווה (Second Conditional). בחלק של "If" לא כותבים "would". באיזה זמן משתמשים שם?`,
    ],
    fullSolution: String.raw`המשפט מתאר מצב דמיוני בהווה: לדובר אין מספיק זמן פנוי, והוא מדמיין מה היה קורה אילו היה לו. זה Second Conditional, והמבנה שלו: If ואחריו Past Simple, ובחלק השני would ואחריו פועל בצורת הבסיס.

לכן בחלק של "If" כותבים את "have" ב-Past Simple: "If I had more free time, I would learn to play the guitar."

טעות נפוצה היא לכתוב "would have" גם אחרי "If". בחלק של התנאי לא משתמשים ב-"would". טעות אחרת היא "have" (Present Simple): היא מתאימה ל-First Conditional, שבו החלק השני בנוי עם "will", ולא עם "would".`,
  },

  // ---------- 5 units: reading comprehension ----------
  {
    id: "eng-ex-023",
    subject: "אנגלית",
    grade: 'י"א',
    units: 5,
    topic: "הבנת הנקרא",
    subtopic: "רעיון מרכזי",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

For decades, economists assumed that offering consumers more options would inevitably make them more satisfied. Recent research, however, challenges this assumption. In one well-known experiment, shoppers who were presented with twenty-four varieties of jam were far less likely to make a purchase than those who were shown only six. Psychologists attribute this to what they call choice overload: when the alternatives are too numerous, comparing them becomes exhausting, and people fear that whatever they pick will turn out to be a mistake. Consequently, some companies have deliberately reduced the range of products they offer, and several of them have reported higher sales. Critics point out, nevertheless, that the findings are not always repeated in later studies, and that many customers still value the freedom to choose.

What is the main idea of the text?`,
    options: [
      "Consumers always prefer shops that sell fewer products.",
      "Economists have proved that jam sells better in small shops.",
      "Having more options does not necessarily make consumers more satisfied.",
      "Companies should stop letting their customers choose.",
    ],
    correctAnswer: "Having more options does not necessarily make consumers more satisfied.",
    hints: [
      String.raw`שני המשפטים הראשונים מציגים הנחה ישנה ואת מה שהמחקר החדש עושה לה. שימו לב למילה "however".`,
      String.raw`היזהרו מתשובות עם מילים מוחלטות כמו "always" או "proved". המשפט האחרון בטקסט מראה שהתמונה אינה חד-משמעית.`,
    ],
    fullSolution: String.raw`הטקסט פותח בהנחה ישנה, שיותר אפשרויות מביאות ליותר שביעות רצון, ומיד אחריה כתוב: "Recent research, however, challenges this assumption." שאר הטקסט מביא ניסוי, הסבר פסיכולוגי ודוגמה מעולם העסקים שתומכים בכך. לכן הרעיון המרכזי הוא שיותר אפשרויות אינן בהכרח מביאות ליותר שביעות רצון.

התשובה "Consumers always prefer shops that sell fewer products" מפתה כי היא קרובה לנושא, אבל המילה "always" הופכת אותה לקיצונית מדי. המשפט האחרון אומר שהממצאים אינם חוזרים תמיד, ושלקוחות רבים עדיין מעריכים את חופש הבחירה.

התשובה על הריבה מתייחסת לדוגמה אחת בלבד, ולא לרעיון של הטקסט כולו. מלבד זאת הניסוי עוסק במספר סוגי הריבה שהוצגו לקונים, ולא בגודל החנות.`,
  },
  {
    id: "eng-ex-024",
    subject: "אנגלית",
    grade: 'י"ב',
    units: 5,
    topic: "הבנת הנקרא",
    subtopic: "מטרת הכותב",
    difficulty: "רמת בגרות",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

For decades, economists assumed that offering consumers more options would inevitably make them more satisfied. Recent research, however, challenges this assumption. In one well-known experiment, shoppers who were presented with twenty-four varieties of jam were far less likely to make a purchase than those who were shown only six. Psychologists attribute this to what they call choice overload: when the alternatives are too numerous, comparing them becomes exhausting, and people fear that whatever they pick will turn out to be a mistake. Consequently, some companies have deliberately reduced the range of products they offer, and several of them have reported higher sales. Critics point out, nevertheless, that the findings are not always repeated in later studies, and that many customers still value the freedom to choose.

Why does the writer mention the critics in the last sentence?`,
    options: [
      "To show that not everyone accepts the conclusions of the research.",
      "To prove that the jam experiment was dishonest.",
      "To explain why some companies reduced their range of products.",
      "To advise customers to buy fewer products.",
    ],
    correctAnswer: "To show that not everyone accepts the conclusions of the research.",
    hints: [
      String.raw`שימו לב למילת הקישור "nevertheless" במשפט האחרון. איזה קשר היא יוצרת בינו לבין מה שנכתב לפניו?`,
      String.raw`המבקרים מעלים שתי טענות: הממצאים "are not always repeated in later studies", ולקוחות עדיין מעריכים את חופש הבחירה. האם הם מחזקים את המחקר או מסייגים אותו?`,
    ],
    fullSolution: String.raw`המילה "nevertheless" (אף על פי כן) מסמנת ניגוד למה שנאמר קודם. עד המשפט האחרון הטקסט הציג ראיות לכך שריבוי אפשרויות מזיק. המשפט האחרון מוסיף הסתייגות: הממצאים אינם חוזרים תמיד במחקרים מאוחרים, ולקוחות רבים עדיין רוצים לבחור. הכותב מזכיר את המבקרים כדי להציג תמונה מאוזנת ולהראות שלא כולם מקבלים את המסקנות.

התשובה "To prove that the jam experiment was dishonest" מפתה כי המבקרים באמת מטילים ספק, אבל היא מרחיקה לכת. לומר שממצאים אינם חוזרים תמיד אינו אותו דבר כמו לומר שהניסוי היה לא ישר, והמבקרים גם אינם מוכיחים דבר, אלא רק מעירים ("point out").

התשובה על החברות מתייחסת למשפט שלפני האחרון. ההסבר לצמצום המוצרים הוא עומס הבחירה, ולא דברי המבקרים.`,
  },
  {
    id: "eng-ex-025",
    subject: "אנגלית",
    grade: 'י"ב',
    units: 5,
    topic: "הבנת הנקרא",
    subtopic: "מאזכרים (למה מתייחסת המילה)",
    difficulty: "רמת בגרות",
    type: "multiple_choice",
    question: String.raw`Read the text and answer the question.

For decades, economists assumed that offering consumers more options would inevitably make them more satisfied. Recent research, however, challenges this assumption. In one well-known experiment, shoppers who were presented with twenty-four varieties of jam were far less likely to make a purchase than those who were shown only six. Psychologists attribute this to what they call choice overload: when the alternatives are too numerous, comparing them becomes exhausting, and people fear that whatever they pick will turn out to be a mistake. Consequently, some companies have deliberately reduced the range of products they offer, and several of them have reported higher sales. Critics point out, nevertheless, that the findings are not always repeated in later studies, and that many customers still value the freedom to choose.

What does the word "this" refer to in the sentence that begins "Psychologists attribute this to..."?`,
    options: [
      "the economists' old assumption about consumers",
      "the fear of choosing the wrong product",
      "the decision of some companies to offer fewer products",
      "the fact that shoppers who saw more kinds of jam bought less",
    ],
    correctAnswer: "the fact that shoppers who saw more kinds of jam bought less",
    hints: [
      String.raw`מילה כמו "this" מתייחסת בדרך כלל למשהו שנאמר קודם, לרוב במשפט שלפניה. קראו שוב את המשפט הקודם.`,
      String.raw`הפועל "attribute ... to" פירושו לייחס תופעה לסיבה שלה. הסיבה היא "choice overload". מהי התופעה שהפסיכולוגים מנסים להסביר?`,
    ],
    fullSolution: String.raw`הפועל "attribute something to something" פירושו לומר שדבר אחד נגרם בגלל דבר אחר. הפסיכולוגים מייחסים את "this" לעומס בחירה ("choice overload"), כלומר "this" הוא התופעה שצריך להסביר. התופעה מתוארת במשפט הקודם: קונים שראו עשרים וארבעה סוגי ריבה קנו הרבה פחות מקונים שראו שישה.

התשובה "the fear of choosing the wrong product" מפתה כי הפחד מופיע באותו משפט. אבל הפחד הוא חלק מההסבר, והוא בא אחרי המילה "this". מאזכר כמו "this" מתייחס למה שנאמר לפניו.

ההנחה של הכלכלנים רחוקה מדי בטקסט, וההחלטה של החברות מופיעה רק במשפט הבא, ולכן שתיהן אינן יכולות להיות התשובה.`,
  },

  // ---------- 5 units: vocabulary and connectors ----------
  {
    id: "eng-ex-026",
    subject: "אנגלית",
    grade: 'י"א',
    units: 5,
    topic: "אוצר מילים",
    subtopic: "שמות תואר אקדמיים",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Choose the correct word to complete the sentence.

The government's decision was highly ______; half the country supported it and the other half protested against it.`,
    options: ["beneficial", "controversial", "reliable", "voluntary"],
    correctAnswer: "controversial",
    hints: [
      "החלק שאחרי הנקודה-פסיק מסביר את המילה החסרה. מה קורה כשחצי מהמדינה בעד וחצי נגד?",
      "מחפשים שם תואר שמתאר נושא שיש עליו ויכוח ציבורי וחילוקי דעות.",
    ],
    fullSolution: String.raw`החלק השני של המשפט מסביר את הראשון: חצי מהמדינה תמך בהחלטה וחצי מחה נגדה. ההחלטה עוררה מחלוקת, והמילה שמתארת זאת היא "controversial" (שנוי במחלוקת).

המילה "beneficial" (מועיל) מפתה כי היא מתאימה לחצי שתמך בהחלטה, אבל היא אינה מסבירה את המחאה של החצי השני.

"reliable" פירושו אמין, ו-"voluntary" פירושו התנדבותי או לא מחייב. אף אחת מהן אינה מתארת ויכוח בין שני מחנות.`,
  },
  {
    id: "eng-ex-027",
    subject: "אנגלית",
    grade: "י'",
    units: 5,
    topic: "אוצר מילים",
    subtopic: "שמות עצם אקדמיים",
    difficulty: "בסיסי",
    type: "multiple_choice",
    question: String.raw`Choose the correct word to complete the sentence.

Regular exercise has many ______, such as better sleep and a healthier heart.`,
    options: ["benefits", "drawbacks", "obstacles", "symptoms"],
    correctAnswer: "benefits",
    hints: [
      String.raw`הביטוי "such as" מביא דוגמאות למילה החסרה. האם הדוגמאות חיוביות או שליליות?`,
      "שינה טובה יותר ולב בריא יותר הם דברים טובים שמרוויחים מפעילות גופנית. מחפשים שם עצם חיובי.",
    ],
    fullSolution: String.raw`אחרי "such as" באות דוגמאות: "better sleep and a healthier heart". שתיהן תוצאות טובות, ולכן המילה החסרה היא "benefits" (יתרונות, תועלות).

המילה "drawbacks" (חסרונות) היא ההפך. היא מפתה כי שתי המילים מופיעות יחד לעיתים קרובות בחיבורים, אבל הדוגמאות במשפט חיוביות.

"obstacles" פירושו מכשולים, ו-"symptoms" פירושו סימנים של מחלה. המילה "symptoms" קשורה לבריאות, אבל שינה טובה ולב בריא אינם סימנים של מחלה.`,
  },
  {
    id: "eng-ex-028",
    subject: "אנגלית",
    grade: 'י"א',
    units: 5,
    topic: "מילות קישור",
    subtopic: "ניגוד, תוצאה והוספה",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Choose the correct connector to complete the sentence.

The museum is closed for renovation; ______, visitors can still see part of the collection online.`,
    options: ["therefore", "moreover", "nevertheless", "otherwise"],
    correctAnswer: "nevertheless",
    hints: [
      "בדקו את הקשר בין שני החלקים: המוזיאון סגור, ובכל זאת אפשר לראות חלק מהאוסף. האם זו תוצאה, תוספת או ניגוד?",
      String.raw`המילה "still" בחלק השני רומזת שקורה משהו שלא היינו מצפים לו. מחפשים מילת קישור שפירושה "אף על פי כן".`,
    ],
    fullSolution: String.raw`החלק הראשון אומר שהמוזיאון סגור, והחלק השני אומר שלמרות זאת אפשר לראות חלק מהאוסף באינטרנט. זה קשר של ניגוד וויתור, והמילה המתאימה היא "nevertheless" (אף על פי כן).

המילה "therefore" (לכן) מפתה, כי אפשר לחשוב שהאוסף עלה לאינטרנט בגלל הסגירה. אבל המילה "still" מראה שהמשפט מדגיש מה שעדיין אפשרי למרות הסגירה, ולא תוצאה שלה.

"moreover" (יתר על כן) מוסיפה מידע מאותו כיוון, ו-"otherwise" (אחרת) מתארת מה יקרה אם תנאי לא יתקיים. שתיהן אינן מביעות ניגוד.`,
  },

  // ---------- 5 units: grammar ----------
  {
    id: "eng-ex-029",
    subject: "אנגלית",
    grade: 'י"א',
    units: 5,
    topic: "דקדוק: זמנים",
    subtopic: "Past Perfect",
    difficulty: "רמת בגרות",
    type: "open_guided",
    question: String.raw`Complete the sentence with the correct form of the verb in brackets.

When we got to the station, we discovered that the train ______ (leave) ten minutes earlier.`,
    correctAnswer: "had left",
    acceptedAnswers: ["had left", "Had left", "had left.", "'d left", "had already left", "the train had left"],
    hints: [
      String.raw`יש במשפט שתי פעולות בעבר: ההגעה לתחנה והיציאה של הרכבת. איזו מהן קרתה קודם? שימו לב לביטוי "ten minutes earlier".`,
      String.raw`לפעולה שקרתה לפני פעולה אחרת בעבר משתמשים ב-Past Perfect: "had" ואחריו הצורה השלישית של הפועל. הפועל "leave" הוא פועל חריג.`,
    ],
    fullSolution: String.raw`במשפט יש שתי נקודות זמן בעבר. ההגעה לתחנה ("got", "discovered") כתובה ב-Past Simple. הרכבת יצאה עשר דקות לפני כן, כלומר זו פעולה מוקדמת יותר, "עבר של העבר". לפעולה כזו משתמשים ב-Past Perfect: had ואחריו V3.

הצורה השלישית של "leave" היא "left" (leave / left / left), ולכן התשובה היא "had left": "we discovered that the train had left ten minutes earlier."

התשובה "left" (Past Simple) מפתה, אבל הביטוי "ten minutes earlier" מדגיש שהיציאה קדמה להגעה, ולכן נדרש Past Perfect. התשובה "has left" שגויה כי Present Perfect קשור להווה, ואילו כל המשפט כאן מסופר בעבר.`,
  },
  {
    id: "eng-ex-030",
    subject: "אנגלית",
    grade: 'י"ב',
    units: 5,
    topic: "דקדוק: משפטי תנאי ומשפטי זיקה",
    subtopic: "Third Conditional",
    difficulty: "רמת בגרות",
    type: "open_guided",
    question: String.raw`Complete the sentence with the correct form of the verb in brackets.

If she had studied harder, she ______ (pass) the exam last week.`,
    correctAnswer: "would have passed",
    acceptedAnswers: ["would have passed", "Would have passed", "would have passed.", "would've passed", "she would have passed", "she would've passed"],
    hints: [
      String.raw`הסתכלו על החלק של "If": "had studied" הוא Past Perfect. האם המשפט מדבר על ההווה או על עבר שכבר אי אפשר לשנות?`,
      String.raw`זה Third Conditional, תנאי דמיוני על העבר. בחלק של התוצאה המבנה הוא "would" ואחריו "have" והצורה השלישית של הפועל.`,
    ],
    fullSolution: String.raw`המשפט מדבר על עבר שלא קרה: היא לא למדה מספיק, ולכן לא עברה את הבחינה בשבוע שעבר. זה Third Conditional. המבנה: If ואחריו Past Perfect ("had studied"), ובחלק של התוצאה would have ואחריו V3.

לכן התשובה היא "would have passed": "If she had studied harder, she would have passed the exam last week."

התשובה "would pass" מפתה, אבל היא שייכת ל-Second Conditional, שמדבר על מצב דמיוני בהווה או בעתיד ובא יחד עם Past Simple בחלק של "If". כאן החלק של "If" הוא ב-Past Perfect והמשפט מסתיים ב-"last week", ולכן מדובר בעבר.`,
  },
  {
    id: "eng-ex-031",
    subject: "אנגלית",
    grade: 'י"א',
    units: 5,
    topic: "דקדוק: משפטי תנאי ומשפטי זיקה",
    subtopic: "Relative Clauses",
    difficulty: "תרגול",
    type: "multiple_choice",
    question: String.raw`Choose the correct word to complete the sentence.

The scientist ______ research won the prize will speak at our school next week.`,
    options: ["who", "which", "whom", "whose"],
    correctAnswer: "whose",
    hints: [
      String.raw`בדקו מה בא מיד אחרי החסר: שם העצם "research". מה הקשר בין המדען לבין המחקר?`,
      String.raw`המחקר שייך למדען. נסו להחליף את החסר ב-"his" או ב-"her" ולראות אם מתקבל משפט הגיוני. איזו מילת זיקה מביעה שייכות?`,
    ],
    fullSolution: String.raw`אחרי החסר בא שם עצם, "research", והמחקר שייך למדען (אפשר לומר "his research" או "her research"). מילת הזיקה שמביעה שייכות היא "whose": "The scientist whose research won the prize will speak at our school next week."

המילה "who" מפתה כי מדובר באדם, אבל אחרי "who" צריך לבוא פועל, למשל "The scientist who won the prize". כאן בא שם עצם, ולכן "who" אינה מתאימה.

"which" מתייחסת לדברים ולא לאנשים, ו-"whom" משמשת כמושא (למשל "the scientist whom we met") ואינה מביעה שייכות.`,
  },
  {
    id: "eng-ex-032",
    subject: "אנגלית",
    grade: 'י"ב',
    units: 5,
    topic: "דקדוק: סביל ודיבור עקיף",
    subtopic: "Passive: Future",
    difficulty: "רמת בגרות",
    type: "open_guided",
    question: String.raw`Rewrite the sentence in the passive. Begin with the words given. Do not mention who does the action.

Active: They will announce the results next week.

Passive: The results ______`,
    correctAnswer: "The results will be announced next week.",
    acceptedAnswers: [
      "The results will be announced next week.",
      "The results will be announced next week",
      "the results will be announced next week",
      "will be announced next week.",
      "will be announced next week",
      "The results'll be announced next week.",
    ],
    hints: [
      String.raw`המושא של המשפט הפעיל, "the results", הופך לנושא. בדקו באיזה זמן המשפט המקורי: שימו לב ל-"will".`,
      String.raw`בסביל בעתיד "will" נשאר במקומו. אחריו באה צורת הבסיס של הפועל "be", ואחריה הצורה השלישית של הפועל הראשי.`,
    ],
    fullSolution: String.raw`המשפט הפעיל בזמן עתיד: "will announce". בסביל בעתיד המבנה הוא will be ואחריו הצורה השלישית של הפועל (V3). הצורה השלישית של "announce" היא "announced".

התשובה: "The results will be announced next week." הנושא במשפט הפעיל, "They", אינו מוסיף מידע, ולכן משמיטים אותו ולא כותבים "by them".

טעות נפוצה היא להשמיט את "be" ולכתוב "The results will announced". אחרי "will" חייב לבוא פועל בצורת הבסיס, ובסביל הפועל הזה הוא "be". טעות אחרת היא "will be announce", בלי ed: בסביל הפועל הראשי תמיד בצורה השלישית.`,
  },

  // ---------- 5 units: literature (HOTS) ----------
  {
    id: "eng-ex-033",
    subject: "אנגלית",
    grade: 'י"ב',
    units: 5,
    topic: "ספרות: מיומנויות חשיבה (HOTS)",
    subtopic: "Compare and Contrast",
    difficulty: "רמת בגרות",
    type: "multiple_choice",
    question: String.raw`A student wrote the following sentence in a literature answer:

"At the beginning of the story the narrator is selfish and cares only about himself, whereas at the end he is willing to give up his prize for his friend."

Which thinking skill is the student mainly using?`,
    options: [
      "Explaining cause and effect",
      "Comparing and contrasting",
      "Predicting",
      "Distinguishing different perspectives",
    ],
    correctAnswer: "Comparing and contrasting",
    hints: [
      String.raw`שימו לב למילת הקישור "whereas" ולביטויים "At the beginning" ו-"at the end". מה התלמיד עושה עם שני המצבים האלה?`,
      "התלמיד מציב את הדמות בתחילת הסיפור מול אותה דמות בסופו ומראה במה היא שונה. הוא אינו מסביר למה השינוי קרה, ואינו מציג נקודות מבט של דמויות שונות.",
    ],
    fullSolution: String.raw`התלמיד מציב שני מצבים זה מול זה: המספר בתחילת הסיפור (אנוכי) והמספר בסופו (מוכן לוותר למען חברו). המילה "whereas" (ואילו) היא מילת קישור אופיינית להשוואה ולניגוד. לכן המיומנות היא "Comparing and contrasting": מציאת הדומה והשונה בין שני דברים.

התשובה "Explaining cause and effect" מפתה, כי שינוי בדמות מעורר מיד את השאלה למה הוא קרה. אבל במשפט אין שום הסבר לסיבה. אילו התלמיד היה כותב שהמספר השתנה משום שחברו הציל אותו, זו הייתה סיבה ותוצאה.

"Distinguishing different perspectives" עוסקת בנקודות מבט של דמויות שונות על אותו אירוע, וכאן מדובר בדמות אחת בשתי נקודות זמן. "Predicting" היא ניבוי של מה שיקרה בהמשך, ואין במשפט ניבוי.`,
  },
];
