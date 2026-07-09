/**
 * TrendIL — каталог товаров (Израиль, 2026)
 * cost  = закупка у поставщика (₪, с доставкой CJ/AliExpress)
 * price = розничная цена (₪). Маржа считается на сервере и в админке.
 * supplier.cj / supplier.ali — ссылки на закупку у поставщика.
 * supplier.cjVid — variant ID из CJ Dropshipping для авто-фулфилмента
 *                  (заполняется после выбора конкретного листинга в CJ).
 */
const PRODUCTS = [
  {
    id: 'neck-fan',
    name: 'מאוורר צוואר נייד Pro',
    desc: 'מאוורר צוואר שקט ללא להבים עם 3 עוצמות ועד 16 שעות סוללה. הלהיט של הקיץ הישראלי — לחוף, לטיולים ולפקקים.',
    cat: 'summer', badge: 'רב מכר',
    price: 89, oldPrice: 139, cost: 22, stock: 14,
    rating: 4.8, reviews: 1243,
    grad: ['#0EA5E9', '#2563EB'], icon: 'fan',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 5.9, shipDays: '5-8', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=bladeless%20neck%20fan',
      ali: 'https://www.aliexpress.com/w/wholesale-neck-fan-bladeless.html'
    }
  },
  {
    id: 'led-mask',
    name: 'מסכת LED לטיפוח הפנים',
    desc: 'טיפול אור אדום ביתי — 7 צבעי טיפול לעור זוהר, נגד קמטים ואקנה. מוצר הביוטי-טק הנמכר ביותר של 2026.',
    cat: 'beauty', badge: 'חדש 2026',
    price: 249, oldPrice: 399, cost: 65, stock: 9,
    rating: 4.7, reviews: 862,
    grad: ['#E11D48', '#9F1239'], icon: 'sparkles',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 17.5, shipDays: '6-9', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=led%20face%20mask%20therapy',
      ali: 'https://www.aliexpress.com/w/wholesale-led-face-mask-red-light-therapy.html'
    }
  },
  {
    id: 'magsafe-bank',
    name: 'מטען מגנטי דק 10,000mAh',
    desc: 'נצמד מגנטית לאייפון, טעינה אלחוטית מהירה 15W ודק כמו הטלפון עצמו. נגמרה הסוללה — נגמרו התירוצים.',
    cat: 'gadgets', badge: 'רב מכר',
    price: 149, oldPrice: 219, cost: 38, stock: 21,
    rating: 4.9, reviews: 2107,
    grad: ['#7C3AED', '#4F46E5'], icon: 'battery',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 10.2, shipDays: '5-8', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=magnetic%20wireless%20power%20bank%2010000',
      ali: 'https://www.aliexpress.com/w/wholesale-magsafe-power-bank-10000mah-slim.html'
    }
  },
  {
    id: 'massage-gun',
    name: 'אקדח עיסוי מיני TurboRelax',
    desc: 'עוצמה של מכון עיסוי בכיס — 4 ראשים, 6 עוצמות, שקט במיוחד. מושלם אחרי אימון או יום ארוך במשרד.',
    cat: 'wellness', badge: '',
    price: 179, oldPrice: 259, cost: 45, stock: 17,
    rating: 4.8, reviews: 1534,
    grad: ['#0D9488', '#0F766E'], icon: 'zap',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 12.1, shipDays: '5-8', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=mini%20massage%20gun',
      ali: 'https://www.aliexpress.com/w/wholesale-mini-massage-gun-portable.html'
    }
  },
  {
    id: 'sunset-lamp',
    name: 'מנורת שקיעה Sunset Glow',
    desc: 'שקיעה מושלמת בסלון בלחיצת כפתור — 16 צבעים ושלט. הפריט שהופך כל חדר לסטורי מושלם.',
    cat: 'home', badge: 'מבצע',
    price: 79, oldPrice: 129, cost: 16, stock: 26,
    rating: 4.6, reviews: 3411,
    grad: ['#F59E0B', '#E11D48'], icon: 'sun',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 4.3, shipDays: '5-8', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=sunset%20projection%20lamp',
      ali: 'https://www.aliexpress.com/w/wholesale-sunset-lamp-projector.html'
    }
  },
  {
    id: 'beach-mat',
    name: 'מחצלת חוף ללא חול XL',
    desc: 'טכנולוגיה צבאית שמסננת את החול למטה — נשארים נקיים כל היום. 200x200 ס"מ, מתקפלת לגודל של ספר.',
    cat: 'summer', badge: '',
    price: 99, oldPrice: 149, cost: 24, stock: 18,
    rating: 4.7, reviews: 927,
    grad: ['#06B6D4', '#0EA5E9'], icon: 'waves',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 6.5, shipDays: '6-9', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=sand%20free%20beach%20mat',
      ali: 'https://www.aliexpress.com/w/wholesale-sand-free-beach-mat.html'
    }
  },
  {
    id: 'ice-roller',
    name: 'סט רולר קרח + גואה שה',
    desc: 'ריטואל בוקר של 2 דקות לעור מתוח וזוהר: רולר קרח להצרת נקבוביות + אבן גואה שה לניקוז לימפטי.',
    cat: 'beauty', badge: 'מבצע',
    price: 69, oldPrice: 109, cost: 12, stock: 31,
    rating: 4.6, reviews: 1876,
    grad: ['#FB7185', '#E11D48'], icon: 'droplet',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 3.2, shipDays: '5-8', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=ice%20roller%20gua%20sha%20set',
      ali: 'https://www.aliexpress.com/w/wholesale-ice-roller-gua-sha-set.html'
    }
  },
  {
    id: 'pet-remover',
    name: 'מסיר שיער חיות פלא',
    desc: 'מסיר 100% מהשערות מספות, מיטות ובגדים — בלי מדבקות ובלי חשמל. חובה בכל בית עם כלב או חתול.',
    cat: 'pets', badge: 'רב מכר',
    price: 69, oldPrice: 99, cost: 13, stock: 24,
    rating: 4.9, reviews: 4102,
    grad: ['#8B5CF6', '#7C3AED'], icon: 'paw',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 3.5, shipDays: '5-8', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=pet%20hair%20remover%20roller',
      ali: 'https://www.aliexpress.com/w/wholesale-pet-hair-remover-roller.html'
    }
  },
  {
    id: 'posture',
    name: 'מתקן יציבה חכם ProBack',
    desc: 'רוטט בעדינות כשמתכופפים — מתרגל את הגב לשבת ישר. 8 שעות מול המחשב בלי כאבי גב.',
    cat: 'wellness', badge: 'חדש 2026',
    price: 79, oldPrice: 119, cost: 15, stock: 22,
    rating: 4.5, reviews: 743,
    grad: ['#10B981', '#0D9488'], icon: 'activity',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 4.1, shipDays: '5-8', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=smart%20posture%20corrector',
      ali: 'https://www.aliexpress.com/w/wholesale-smart-posture-corrector-vibration.html'
    }
  },
  {
    id: 'blender',
    name: 'בלנדר נייד BlendGo',
    desc: 'שייק פרש בכל מקום — נטען USB-C, 6 להבים, כוס 450 מ"ל. מהחדר כושר ועד המשרד.',
    cat: 'home', badge: '',
    price: 129, oldPrice: 189, cost: 30, stock: 16,
    rating: 4.7, reviews: 1198,
    grad: ['#84CC16', '#10B981'], icon: 'blender',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 8.1, shipDays: '5-8', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=portable%20blender%20usb',
      ali: 'https://www.aliexpress.com/w/wholesale-portable-blender-usb-rechargeable.html'
    }
  },
  {
    id: 'airfryer-liners',
    name: 'תבניות סיליקון לאייר פרייר (סט 2)',
    desc: 'נגמר הקרצוף — תבנית סיליקון רב-פעמית שמתאימה לכל אייר פרייר. מוצר שחוזרים לקנות שוב ושוב.',
    cat: 'home', badge: 'מבצע',
    price: 49, oldPrice: 79, cost: 9, stock: 42,
    rating: 4.8, reviews: 5211,
    grad: ['#F97316', '#F59E0B'], icon: 'layers',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 2.4, shipDays: '5-8', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=silicone%20air%20fryer%20liner',
      ali: 'https://www.aliexpress.com/w/wholesale-silicone-air-fryer-liner-reusable.html'
    }
  },
  {
    id: 'anti-theft-bag',
    name: 'תיק צד אנטי-גניבה עם USB',
    desc: 'רוכסנים נסתרים, בד חסין חיתוך ויציאת טעינה מובנית. הבחירה של מטיילים ישראלים בכל העולם.',
    cat: 'travel', badge: '',
    price: 139, oldPrice: 199, cost: 32, stock: 13,
    rating: 4.7, reviews: 1655,
    grad: ['#475569', '#1E293B'], icon: 'shield',
    supplier: {
      name: 'CJ Dropshipping', costUsd: 8.6, shipDays: '6-9', cjVid: '',
      cj: 'https://cjdropshipping.com/search?keyword=anti%20theft%20crossbody%20bag%20usb',
      ali: 'https://www.aliexpress.com/w/wholesale-anti-theft-crossbody-bag-usb.html'
    }
  }
];

const CATEGORIES = [
  { id: 'all', label: 'הכל' },
  { id: 'summer', label: 'קיץ וים' },
  { id: 'beauty', label: 'ביוטי' },
  { id: 'wellness', label: 'וולנס' },
  { id: 'home', label: 'בית ומטבח' },
  { id: 'gadgets', label: 'גאדג\'טים' },
  { id: 'pets', label: 'חיות מחמד' },
  { id: 'travel', label: 'נסיעות' }
];

/* Lucide-style stroke icons (inner SVG markup, 24x24 viewBox) */
const ICONS = {
  fan: '<path d="M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0"/><path d="M12 10c0-4 1.5-6 4-6 2 0 3 1.5 3 3s-1.5 3-5 3"/><path d="M14 12c4 0 6 1.5 6 4 0 2-1.5 3-3 3s-3-1.5-3-5"/><path d="M12 14c0 4-1.5 6-4 6-2 0-3-1.5-3-3s1.5-3 5-3"/><path d="M10 12c-4 0-6-1.5-6-4 0-2 1.5-3 3-3s3 1.5 3 5"/>',
  sparkles: '<path d="M12 3l1.9 5.7a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/><path d="M5 3v4"/><path d="M3 5h4"/><path d="M19 17v4"/><path d="M17 19h4"/>',
  battery: '<rect x="2" y="7" width="16" height="10" rx="2"/><line x1="22" y1="11" x2="22" y2="13"/><polyline points="10 9 8 12 12 12 10 15"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
  waves: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  droplet: '<path d="M12 2.7c3.3 3.8 6 7 6 10.3a6 6 0 1 1-12 0c0-3.3 2.7-6.5 6-10.3z"/>',
  paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="4" cy="8" r="2"/><path d="M14.5 13a3.5 3.5 0 0 0-7 0c0 1.9-1.5 2.5-1.5 4a3 3 0 0 0 3 3c1.5 0 1.7-.5 2.5-.5s1 .5 2.5.5a3 3 0 0 0 3-3c0-1.5-1.5-2.1-1.5-4z"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  blender: '<path d="M8 3h8l-1.5 11h-5L8 3z"/><path d="M6 3h12"/><path d="M9 17h6l.5 2a2 2 0 0 1-2 2.5h-3a2 2 0 0 1-2-2.5l.5-2z"/><path d="M12 7v4"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>'
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PRODUCTS, CATEGORIES, ICONS };
}
